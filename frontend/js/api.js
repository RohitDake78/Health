// ============================================
// API Utility — Fetch wrapper with JWT injection
// ============================================

const API_BASE = 'https://your-backend-app-name.onrender.com/api';

/**
 * Get the stored JWT token
 */
function getToken() {
  return localStorage.getItem('token');
}

/**
 * Get the stored user object
 */
function getUser() {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
}

/**
 * Save auth data to localStorage
 */
function saveAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

/**
 * Clear auth data and redirect to login
 */
function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/index.html';
}

/**
 * Check if user is authenticated, redirect if not
 */
function requireAuth(expectedRole) {
  const token = getToken();
  const user = getUser();

  if (!token || !user) {
    logout();
    return false;
  }

  if (expectedRole && user.role !== expectedRole) {
    // Redirect to correct dashboard
    redirectToDashboard(user.role);
    return false;
  }

  return true;
}

/**
 * Redirect user to their role-specific dashboard
 */
function redirectToDashboard(role) {
  switch (role) {
    case 'patient':
      window.location.href = '/patient-dashboard.html';
      break;
    case 'doctor':
      window.location.href = '/doctor-dashboard.html';
      break;
    case 'insurance':
      window.location.href = '/insurance-dashboard.html';
      break;
    default:
      window.location.href = '/index.html';
  }
}

/**
 * Make an authenticated API request
 * @param {string} endpoint — API endpoint (e.g., '/auth/login')
 * @param {object} options — Fetch options
 * @returns {Promise<object>} — JSON response
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const token = getToken();

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...options.headers
  };

  try {
    const response = await fetch(url, {
      ...options,
      headers
    });

    const data = await response.json();

    if (!response.ok) {
      // Handle 401 — token expired
      if (response.status === 401) {
        logout();
        throw new Error('Session expired. Please login again.');
      }
      throw new Error(data.message || 'API request failed');
    }

    return data;
  } catch (error) {
    if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
      throw new Error('Server is not responding. Please check your connection.');
    }
    throw error;
  }
}

// Convenience methods
const api = {
  get: (endpoint) => apiRequest(endpoint, { method: 'GET' }),
  post: (endpoint, body) => apiRequest(endpoint, { method: 'POST', body: JSON.stringify(body) }),
  put: (endpoint, body) => apiRequest(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (endpoint) => apiRequest(endpoint, { method: 'DELETE' })
};

// ============================================
// Toast Notification System
// ============================================

function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-message">${message}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
  `;

  container.appendChild(toast);

  // Auto-remove after 4 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ============================================
// Notification Bell Component
// ============================================

async function loadNotifications() {
  try {
    const data = await api.get('/notifications');
    return data;
  } catch (error) {
    console.error('Failed to load notifications:', error);
    return { unreadCount: 0, notifications: [] };
  }
}

function updateNotificationBadge(count) {
  const badge = document.getElementById('notification-badge');
  if (badge) {
    if (count > 0) {
      badge.textContent = count > 9 ? '9+' : count;
      badge.style.display = 'flex';
    } else {
      badge.style.display = 'none';
    }
  }
}

function formatTimeAgo(dateString) {
  const now = new Date();
  const date = new Date(dateString);
  const seconds = Math.floor((now - date) / 1000);

  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

// ============================================
// Sidebar User Info
// ============================================

function initSidebar() {
  const user = getUser();
  if (!user) return;

  const avatarEl = document.getElementById('user-avatar');
  const nameEl = document.getElementById('user-name');
  const roleEl = document.getElementById('user-role');

  if (avatarEl) avatarEl.textContent = user.name.charAt(0).toUpperCase();
  if (nameEl) nameEl.textContent = user.name;
  if (roleEl) roleEl.textContent = user.role;

  // Mobile menu toggle
  const menuBtn = document.getElementById('mobile-menu-btn');
  const sidebar = document.getElementById('sidebar');
  if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
  }
}

// ============================================
// Tab System
// ============================================

function initTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.dataset.tab;

      // Deactivate all tabs
      tabBtns.forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

      // Activate selected tab
      btn.classList.add('active');
      document.getElementById(tabId)?.classList.add('active');
    });
  });
}

// ============================================
// Theme Toggle System (Light / Dark mode)
// ============================================

/**
 * Apply theme immediately on page load (before DOMContentLoaded)
 * to prevent flash of wrong theme.
 */
(function applyStoredTheme() {
  const stored = localStorage.getItem('theme');
  if (stored === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
})();

/**
 * Get the current theme
 */
function getCurrentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

/**
 * Toggle between light and dark themes
 */
function toggleTheme() {
  const isDark = getCurrentTheme() === 'dark';

  if (isDark) {
    document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('theme', 'light');
  } else {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.setItem('theme', 'dark');
  }

  // Update all toggle switch visuals on the page
  updateToggleIcons();
}

/**
 * Update the toggle icon/label to reflect current theme
 */
function updateToggleIcons() {
  const isDark = getCurrentTheme() === 'dark';
  document.querySelectorAll('.theme-toggle-icon').forEach(el => {
    el.textContent = isDark ? '🌙' : '☀️';
  });
  document.querySelectorAll('.theme-toggle-label').forEach(el => {
    el.textContent = isDark ? 'Dark Mode' : 'Light Mode';
  });
}

/**
 * Initialize theme toggles on the page.
 * Call this after DOM is ready.
 */
function initThemeToggle() {
  // Set initial icon state
  updateToggleIcons();

  // Bind click handlers to all toggle switches
  document.querySelectorAll('.theme-toggle').forEach(toggle => {
    toggle.addEventListener('click', toggleTheme);
  });
}

// Auto-init theme toggle when DOM is ready
document.addEventListener('DOMContentLoaded', initThemeToggle);

