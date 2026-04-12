// ============================================
// Doctor Dashboard Logic
// ============================================

let searchTimeout;

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth('doctor')) return;
  initSidebar();
  loadDoctorOverview();
  loadReceivedConsents();
  loadNotificationsTab();
  loadAuditLog();
});

function switchTab(el) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  document.getElementById(el.dataset.tab)?.classList.add('active');
  document.getElementById('sidebar')?.classList.remove('open');
}

// ============================================
// Overview
// ============================================

async function loadDoctorOverview() {
  try {
    const [consentsData, notifData] = await Promise.all([
      api.get('/consent/received'),
      api.get('/notifications')
    ]);

    const activeConsents = consentsData.consents?.filter(c => c.isValid) || [];
    document.getElementById('stat-access').textContent = activeConsents.length;
    document.getElementById('stat-patients').textContent = activeConsents.length;
    document.getElementById('stat-notifications').textContent = notifData.unreadCount || 0;
    updateNotificationBadge(notifData.unreadCount);
  } catch (error) {
    console.error('Overview error:', error);
  }
}

// ============================================
// Patient Search
// ============================================

function debounceSearch(query) {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => searchPatients(query), 300);
}

async function searchPatients(query) {
  const container = document.getElementById('search-results');

  if (!query || query.length < 2) {
    container.innerHTML = '<p class="text-muted text-sm mt-md">Type at least 2 characters to search</p>';
    return;
  }

  try {
    const data = await api.get(`/records/search-patients?q=${encodeURIComponent(query)}`);

    if (data.patients?.length > 0) {
      container.innerHTML = `
        <div class="stagger mt-md">
          ${data.patients.map(p => `
            <div class="notification-item" style="cursor:pointer;" onclick="selectPatient('${p.name}', '${p.email}')">
              <div class="user-avatar" style="width:36px;height:36px;font-size:0.875rem;">${p.name.charAt(0)}</div>
              <div class="notification-content">
                <div class="notification-text">${p.name}</div>
                <div class="notification-time">${p.email}</div>
              </div>
              <button class="btn btn-primary btn-sm" onclick="event.stopPropagation();selectPatient('${p.name}', '${p.email}')">Request Access</button>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      container.innerHTML = '<p class="text-muted text-sm mt-md">No patients found</p>';
    }
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function selectPatient(name, email) {
  document.getElementById('request-patient-name').value = name;
  document.getElementById('request-patient-email').value = email;
  document.getElementById('request-access-card').classList.remove('hidden');
  document.getElementById('request-access-card').scrollIntoView({ behavior: 'smooth' });
}

async function submitAccessRequest(e) {
  e.preventDefault();

  try {
    const body = {
      patientEmail: document.getElementById('request-patient-email').value,
      purpose: document.getElementById('request-purpose').value,
      dataTypes: ['All']
    };

    await api.post('/records/request-access', body);
    showToast('Access request sent to patient!', 'success');
    document.getElementById('request-access-card').classList.add('hidden');
    document.getElementById('request-form').reset();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// ============================================
// Received Consents
// ============================================

async function loadReceivedConsents() {
  try {
    const data = await api.get('/consent/received');
    const container = document.getElementById('received-consents');
    const select = document.getElementById('view-patient-select');

    // Reset select
    select.innerHTML = '<option value="">Select patient...</option>';

    if (data.consents?.length > 0) {
      container.innerHTML = `
        <div class="table-container">
          <table>
            <thead>
              <tr><th>Patient</th><th>Data Types</th><th>Purpose</th><th>Valid Until</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody class="stagger">
              ${data.consents.map(c => {
                // Add valid patients to the view dropdown
                if (c.isValid && c.patient?._id) {
                  const optExists = select.querySelector(`option[value="${c.patient._id}"]`);
                  if (!optExists) {
                    const opt = document.createElement('option');
                    opt.value = c.patient._id;
                    opt.textContent = `${c.patient.name} (${c.patient.email})`;
                    select.appendChild(opt);
                  }
                }

                return `
                  <tr>
                    <td><strong>${c.patient?.name || 'Unknown'}</strong><br><span class="text-muted text-sm">${c.patient?.email || ''}</span></td>
                    <td>${c.dataTypes?.join(', ') || 'All'}</td>
                    <td><span class="badge badge-info">${c.purpose}</span></td>
                    <td>${new Date(c.endDate).toLocaleDateString()}</td>
                    <td><span class="badge badge-${c.status === 'active' ? 'active' : 'revoked'}">${c.status}</span></td>
                    <td>
                      ${c.isValid
                        ? `<button class="btn btn-primary btn-sm" onclick="viewPatientFromConsent('${c.patient?._id}')">View Data</button>`
                        : '<span class="text-muted text-sm">No access</span>'
                      }
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔐</div><p class="empty-state-text">No patients have granted you access yet. Search for patients and request access.</p></div>';
    }
  } catch (error) {
    console.error('Consents error:', error);
  }
}

function viewPatientFromConsent(patientId) {
  // Switch to Patient Records tab and load data
  const tabEl = document.querySelector('[data-tab="tab-patient-data"]');
  switchTab(tabEl);
  document.getElementById('view-patient-select').value = patientId;
  viewPatientRecords(patientId);
}

// ============================================
// View Patient Records (Consent-Gated)
// ============================================

async function viewPatientRecords(patientId) {
  const container = document.getElementById('patient-records-view');

  if (!patientId) {
    container.innerHTML = '';
    return;
  }

  container.innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';

  try {
    const data = await api.get(`/records/patient/${patientId}`);

    container.innerHTML = `
      <!-- Patient Profile Card -->
      <div class="card mb-lg">
        <div class="card-header">
          <h3 class="card-title">Patient Profile</h3>
          <span class="badge badge-info">Consent: ${data.consent?.purpose}</span>
        </div>
        <div class="form-row">
          <div>
            <p class="text-muted text-sm">Name</p>
            <p><strong>${data.patient?.name || 'N/A'}</strong></p>
          </div>
          <div>
            <p class="text-muted text-sm">Blood Group</p>
            <p><strong>${data.patient?.bloodGroup || 'N/A'}</strong></p>
          </div>
        </div>
        ${data.patient?.medicalHistory?.length > 0 ? `
          <div class="mt-lg">
            <p class="text-muted text-sm mb-md">Medical History</p>
            ${data.patient.medicalHistory.map(h => `
              <div class="flex items-center gap-md mb-md">
                <span class="badge badge-${h.status === 'active' ? 'active' : 'expired'}">${h.status}</span>
                <span>${h.condition}</span>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>

      <!-- Records -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Medical Records (${data.records?.length || 0})</h3>
          <span class="text-muted text-sm">Consent expires: ${new Date(data.consent?.expiresAt).toLocaleDateString()}</span>
        </div>
        ${data.records?.length > 0 ? `
          <div class="card-grid stagger">
            ${data.records.map(r => `
              <div class="card" style="border:1px solid var(--glass-border);">
                <div class="flex items-center justify-between mb-md">
                  <span class="badge badge-info">${r.type?.text || 'Document'}</span>
                  <span class="text-muted text-sm">${new Date(r.date).toLocaleDateString()}</span>
                </div>
                <h4>${r.description}</h4>
                <pre class="fhir-json mt-md" style="max-height:200px;overflow:auto;font-size:0.7rem;">${JSON.stringify(r, null, 2)}</pre>
              </div>
            `).join('')}
          </div>
        ` : '<p class="text-muted">No records available</p>'}
      </div>
    `;
  } catch (error) {
    container.innerHTML = `
      <div class="card" style="border-color:rgba(255,82,82,0.3);">
        <div class="empty-state">
          <div class="empty-state-icon">🚫</div>
          <p class="empty-state-text text-error">${error.message}</p>
        </div>
      </div>
    `;
  }
}

// ============================================
// Notifications
// ============================================

async function loadNotificationsTab() {
  try {
    const data = await api.get('/notifications');
    const container = document.getElementById('notifications-list');
    updateNotificationBadge(data.unreadCount);

    if (data.notifications?.length > 0) {
      container.innerHTML = data.notifications.map(n => `
        <div class="notification-item ${n.read ? '' : 'unread'}" onclick="markNotifRead('${n._id}', this)">
          ${!n.read ? '<div class="notification-dot"></div>' : '<div style="width:8px;"></div>'}
          <div class="notification-content">
            <div class="notification-text">${n.message}</div>
            <div class="notification-time">${n.fromUser ? `From: ${n.fromUser.name}` : ''} • ${formatTimeAgo(n.createdAt)}</div>
          </div>
        </div>
      `).join('');
    } else {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔔</div><p class="empty-state-text">No notifications</p></div>';
    }
  } catch (error) {
    console.error('Notifications error:', error);
  }
}

async function markNotifRead(id, el) {
  try {
    await api.put(`/notifications/${id}/read`);
    el.classList.remove('unread');
    const dot = el.querySelector('.notification-dot');
    if (dot) dot.remove();
  } catch (e) { /* silent */ }
}

async function markAllRead() {
  try {
    await api.put('/notifications/read-all');
    showToast('All notifications marked as read', 'success');
    loadNotificationsTab();
    loadDoctorOverview();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// ============================================
// Audit Log
// ============================================

async function loadAuditLog() {
  try {
    const data = await api.get('/records/audit-log');
    const tbody = document.getElementById('audit-log-body');

    if (data.auditLog?.length > 0) {
      tbody.innerHTML = data.auditLog.map(log => `
        <tr>
          <td><span class="badge badge-info">${log.action.replace(/_/g, ' ')}</span></td>
          <td>${log.targetPatientId?.name || '—'}</td>
          <td class="text-sm">${log.details || '—'}</td>
          <td class="text-muted text-sm">${new Date(log.timestamp).toLocaleString()}</td>
        </tr>
      `).join('');
    } else {
      tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No audit logs</td></tr>';
    }
  } catch (error) {
    console.error('Audit error:', error);
  }
}
