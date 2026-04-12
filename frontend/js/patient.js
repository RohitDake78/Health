// ============================================
// Patient Dashboard — All dashboard logic
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth('patient')) return;
  initSidebar();
  loadOverview();
  loadProfile();
  loadRecords();
  loadConsents();
  loadNotificationsTab();
  loadHealthSuggestions();
  loadAuditLog();
});

// ============================================
// Tab Switching
// ============================================

function switchTab(el) {
  // Deactivate all nav items and tabs
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));

  // Activate selected
  el.classList.add('active');
  const tabId = el.dataset.tab;
  document.getElementById(tabId)?.classList.add('active');

  // Close mobile sidebar
  document.getElementById('sidebar')?.classList.remove('open');
}

// ============================================
// Modal Helpers
// ============================================

function openUploadModal() {
  document.getElementById('upload-modal').classList.add('active');
}

function openConsentModal(prefill) {
  // Set min date to today for consent end date
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('consent-end-date').min = today;

  // Pre-fill from notification data if provided
  const emailInput = document.getElementById('consent-email');
  const hiddenIdInput = document.getElementById('consent-granted-to-id');

  if (prefill) {
    emailInput.value = prefill.email || '';
    emailInput.readOnly = true;
    emailInput.style.opacity = '0.7';
    hiddenIdInput.value = prefill.userId || '';

    // Pre-select purpose if available
    if (prefill.purpose) {
      document.getElementById('consent-purpose').value = prefill.purpose;
    }
  } else {
    emailInput.value = '';
    emailInput.readOnly = false;
    emailInput.style.opacity = '1';
    hiddenIdInput.value = '';
  }

  document.getElementById('consent-modal').classList.add('active');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
}

// Close modal on overlay click
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('active');
  }
});

// ============================================
// Overview Tab
// ============================================

async function loadOverview() {
  try {
    const [recordsData, consentsData, notifData] = await Promise.all([
      api.get('/patients/records'),
      api.get('/consent/my-consents'),
      api.get('/notifications')
    ]);

    document.getElementById('stat-records').textContent = recordsData.count || 0;
    document.getElementById('stat-consents').textContent =
      consentsData.consents?.filter(c => c.isValid).length || 0;
    document.getElementById('stat-notifications').textContent = notifData.unreadCount || 0;

    updateNotificationBadge(notifData.unreadCount);

    // Show recent activity from audit log
    const auditData = await api.get('/records/audit-log');
    const recentDiv = document.getElementById('recent-activity');

    if (auditData.auditLog?.length > 0) {
      recentDiv.innerHTML = auditData.auditLog.slice(0, 5).map(log => `
        <div class="notification-item">
          <div class="notification-dot"></div>
          <div class="notification-content">
            <div class="notification-text">
              <strong>${log.userId?.name || 'System'}</strong> — ${log.action.replace(/_/g, ' ')}
            </div>
            <div class="notification-time">${log.details || ''} • ${formatTimeAgo(log.timestamp)}</div>
          </div>
        </div>
      `).join('');
    } else {
      recentDiv.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📋</div><p class="empty-state-text">No recent activity yet</p></div>';
    }
  } catch (error) {
    console.error('Overview error:', error);
  }
}

// ============================================
// Profile Tab
// ============================================

async function loadProfile() {
  try {
    const profile = await api.get('/patients/profile');

    // Populate form fields
    if (profile.name?.[0]) {
      document.getElementById('profile-given-name').value = profile.name[0].given?.[0] || '';
      document.getElementById('profile-family-name').value = profile.name[0].family || '';
    }
    document.getElementById('profile-gender').value = profile.gender || '';
    document.getElementById('profile-dob').value = profile.birthDate ? new Date(profile.birthDate).toISOString().split('T')[0] : '';
    document.getElementById('profile-blood').value = profile.bloodGroup || '';

    if (profile.telecom?.[0]) {
      document.getElementById('profile-phone').value = profile.telecom[0].value || '';
    }
    if (profile.address?.[0]) {
      document.getElementById('profile-address').value = profile.address[0].line?.[0] || '';
    }

    // Display FHIR JSON
    document.getElementById('fhir-json-display').textContent = JSON.stringify(profile, null, 2);
  } catch (error) {
    console.error('Profile load error:', error);
  }
}

async function saveProfile() {
  try {
    const body = {
      name: [{
        use: 'official',
        given: [document.getElementById('profile-given-name').value],
        family: document.getElementById('profile-family-name').value
      }],
      gender: document.getElementById('profile-gender').value,
      birthDate: document.getElementById('profile-dob').value || undefined,
      bloodGroup: document.getElementById('profile-blood').value || undefined,
      telecom: document.getElementById('profile-phone').value ? [{
        system: 'phone',
        value: document.getElementById('profile-phone').value,
        use: 'mobile'
      }] : undefined,
      address: document.getElementById('profile-address').value ? [{
        use: 'home',
        line: [document.getElementById('profile-address').value]
      }] : undefined
    };

    await api.put('/patients/profile', body);
    showToast('Profile updated successfully!', 'success');
    loadProfile(); // Refresh FHIR display
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// ============================================
// Records Tab
// ============================================

async function loadRecords() {
  try {
    const data = await api.get('/patients/records');
    const container = document.getElementById('records-list');

    if (data.records?.length > 0) {
      container.innerHTML = `
        <div class="card-grid stagger">
          ${data.records.map(record => `
            <div class="card">
              <div class="flex items-center justify-between mb-md">
                <span class="badge badge-info">${record.type?.text || 'Document'}</span>
                <span class="text-muted text-sm">${new Date(record.date).toLocaleDateString()}</span>
              </div>
              <h4 style="margin-bottom:0.5rem;">${record.description}</h4>
              <p class="text-muted text-sm">📎 ${record.content?.[0]?.attachment?.title || 'document.pdf'}</p>
              <div class="fhir-json mt-md" style="max-height:150px;overflow:auto;font-size:0.7rem;">
${JSON.stringify(record, null, 2)}
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📁</div><p class="empty-state-text">No records uploaded yet</p><button class="btn btn-primary" onclick="openUploadModal()">Upload Your First Record</button></div>';
    }
  } catch (error) {
    console.error('Records load error:', error);
  }
}

async function submitUpload(e) {
  e.preventDefault();

  try {
    const body = {
      category: document.getElementById('upload-category').value,
      description: document.getElementById('upload-description').value,
      fileName: document.getElementById('upload-filename').value,
      fileSize: Math.floor(Math.random() * 5000000) // Mock file size
    };

    // Add observation if provided
    const obsType = document.getElementById('obs-type').value;
    const obsValue = document.getElementById('obs-value').value;
    if (obsType && obsValue) {
      const unit = document.getElementById('obs-unit').value;
      body.observations = [{
        code: { text: obsType },
        valueString: obsValue,
        ...(unit && { valueQuantity: { value: parseFloat(obsValue) || 0, unit } })
      }];
    }

    await api.post('/patients/records', body);
    showToast('Record uploaded successfully!', 'success');
    closeModal('upload-modal');
    document.getElementById('upload-form').reset();
    loadRecords();
    loadOverview();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// ============================================
// Consent Tab
// ============================================

async function loadConsents() {
  try {
    const data = await api.get('/consent/my-consents');
    const container = document.getElementById('consents-list');

    if (data.consents?.length > 0) {
      container.innerHTML = `
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th>Granted To</th>
                <th>Data Types</th>
                <th>Purpose</th>
                <th>Valid Until</th>
                <th>Status</th>
                <th>Chain Integrity</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody class="stagger">
              ${data.consents.map(c => `
                <tr>
                  <td>
                    <strong>${c.grantedTo?.name || 'Unknown'}</strong><br>
                    <span class="text-muted text-sm">${c.grantedTo?.email || ''} · ${c.grantedTo?.role || ''}</span>
                  </td>
                  <td>${c.dataTypes?.join(', ') || 'All'}</td>
                  <td><span class="badge badge-info">${c.purpose}</span></td>
                  <td>${new Date(c.endDate).toLocaleDateString()}</td>
                  <td>
                    <span class="badge badge-${c.status === 'active' ? 'active' : c.status === 'revoked' ? 'revoked' : 'expired'}">
                      ${c.status}
                    </span>
                  </td>
                  <td>
                    <span class="text-sm ${c.logIntegrity ? 'text-success' : 'text-error'}">
                      ${c.logIntegrity ? '✓ Verified' : '✕ Tampered'}
                    </span>
                    <br><span class="text-muted text-sm">${c.logEntries} log entries</span>
                  </td>
                  <td>
                    ${c.status === 'active'
                      ? `<button class="btn btn-danger btn-sm" onclick="revokeConsent('${c.id}')">Revoke</button>`
                      : '<span class="text-muted text-sm">—</span>'
                    }
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🔐</div><p class="empty-state-text">No consents granted yet</p><button class="btn btn-primary" onclick="openConsentModal()">Grant Your First Consent</button></div>';
    }
  } catch (error) {
    console.error('Consents load error:', error);
  }
}

async function submitConsent(e) {
  e.preventDefault();

  try {
    // Get checked data types
    const checkboxes = document.querySelectorAll('#consent-form input[type="checkbox"]:checked');
    const dataTypes = Array.from(checkboxes).map(cb => cb.value);

    const grantedToId = document.getElementById('consent-granted-to-id').value;

    const body = {
      dataTypes: dataTypes.length > 0 ? dataTypes : ['All'],
      purpose: document.getElementById('consent-purpose').value,
      endDate: document.getElementById('consent-end-date').value
    };

    // Use user ID if available (from notification), otherwise use email
    if (grantedToId) {
      body.grantedToId = grantedToId;
    } else {
      body.grantedToEmail = document.getElementById('consent-email').value;
    }

    await api.post('/consent/grant', body);
    showToast('Consent granted successfully!', 'success');
    closeModal('consent-modal');
    document.getElementById('consent-form').reset();
    // Reset email field state
    const emailInput = document.getElementById('consent-email');
    emailInput.readOnly = false;
    emailInput.style.opacity = '1';
    document.getElementById('consent-granted-to-id').value = '';
    loadConsents();
    loadNotificationsTab();
    loadOverview();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function revokeConsent(consentId) {
  if (!confirm('Are you sure you want to revoke this consent? The recipient will lose access to your data.')) return;

  try {
    await api.put(`/consent/revoke/${consentId}`);
    showToast('Consent revoked successfully!', 'success');
    loadConsents();
    loadOverview();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// ============================================
// Notifications Tab
// ============================================

async function loadNotificationsTab() {
  try {
    const data = await api.get('/notifications');
    const container = document.getElementById('notifications-list');

    updateNotificationBadge(data.unreadCount);

    if (data.notifications?.length > 0) {
      container.innerHTML = data.notifications.map(n => {
        // Show a "Grant Access" button for access request notifications
        const isAccessRequest = n.type === 'access_requested' && n.fromUser;
        const grantBtn = isAccessRequest
          ? `<button class="btn btn-success btn-sm" style="margin-top:8px;" onclick="event.stopPropagation(); openConsentFromNotification('${n.fromUser._id}', '${n.fromUser.email}', '${n.fromUser.name}', '${n.fromUser.role}', '${n._id}')">✓ Grant Access</button>`
          : '';

        return `
          <div class="notification-item ${n.read ? '' : 'unread'}" onclick="markNotifRead('${n._id}', this)">
            ${!n.read ? '<div class="notification-dot"></div>' : '<div style="width:8px;"></div>'}
            <div class="notification-content">
              <div class="notification-text">${n.message}</div>
              <div class="notification-time">
                ${n.fromUser ? `From: ${n.fromUser.name} (${n.fromUser.role})` : ''} • ${formatTimeAgo(n.createdAt)}
              </div>
              ${grantBtn}
            </div>
          </div>
        `;
      }).join('');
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
    loadOverview(); // Refresh counts
  } catch (error) {
    console.error('Mark read error:', error);
  }
}

async function markAllRead() {
  try {
    await api.put('/notifications/read-all');
    showToast('All notifications marked as read', 'success');
    loadNotificationsTab();
    loadOverview();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

/**
 * Open the consent modal pre-filled from a notification's access request.
 * This lets the patient grant access in one click without knowing the doctor's email.
 */
function openConsentFromNotification(userId, email, name, role, notifId) {
  // Mark the notification as read
  api.put(`/notifications/${notifId}/read`).catch(() => {});

  // Open consent modal pre-filled with the requester's info
  openConsentModal({
    userId: userId,
    email: email,
    purpose: role === 'insurance' ? 'insurance-claim' : 'treatment'
  });

  showToast(`Granting access to ${name} — select data types and expiry date.`, 'info');
}

// ============================================
// Health Suggestions Tab
// ============================================

async function loadHealthSuggestions() {
  try {
    const data = await api.get('/patients/health-suggestions');
    const container = document.getElementById('health-suggestions');

    if (data.suggestions?.length > 0) {
      const priorityColors = { high: 'red', medium: 'orange', low: 'blue' };
      const priorityIcons = { high: '🚨', medium: '⚠️', low: '💡' };

      container.innerHTML = data.suggestions.map(s => `
        <div class="card">
          <div class="flex items-center gap-md mb-md">
            <div class="stat-icon ${priorityColors[s.priority] || 'blue'}">${priorityIcons[s.priority] || '💡'}</div>
            <div>
              <h4>${s.title}</h4>
              <span class="badge badge-${s.priority === 'high' ? 'revoked' : s.priority === 'medium' ? 'expired' : 'info'}">${s.priority} priority</span>
            </div>
          </div>
          <p class="text-secondary">${s.message}</p>
        </div>
      `).join('');
    } else {
      container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">💡</div><p class="empty-state-text">Upload records and update your profile to get personalized health suggestions</p></div>';
    }
  } catch (error) {
    console.error('Health suggestions error:', error);
  }
}

// ============================================
// Audit Log Tab
// ============================================

async function loadAuditLog() {
  try {
    const data = await api.get('/records/audit-log');
    const tbody = document.getElementById('audit-log-body');

    if (data.auditLog?.length > 0) {
      tbody.innerHTML = data.auditLog.map(log => `
        <tr>
          <td>
            <strong>${log.userId?.name || 'System'}</strong><br>
            <span class="text-muted text-sm">${log.userId?.role || ''}</span>
          </td>
          <td><span class="badge badge-info">${log.action.replace(/_/g, ' ')}</span></td>
          <td class="text-sm">${log.details || '—'}</td>
          <td class="text-muted text-sm">${new Date(log.timestamp).toLocaleString()}</td>
        </tr>
      `).join('');
    } else {
      tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No audit logs yet</td></tr>';
    }
  } catch (error) {
    console.error('Audit log error:', error);
  }
}
