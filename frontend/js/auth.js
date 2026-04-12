// ============================================
// Auth Page — Login & Signup Logic
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  // If already logged in, redirect to dashboard
  const token = getToken();
  const user = getUser();
  if (token && user) {
    redirectToDashboard(user.role);
    return;
  }

  initAuthTabs();
  initLoginForm();
  initSignupForm();
});

/**
 * Toggle between Login and Signup forms
 */
function initAuthTabs() {
  const loginTab = document.getElementById('login-tab');
  const signupTab = document.getElementById('signup-tab');
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');

  loginTab.addEventListener('click', () => {
    loginTab.classList.add('active');
    signupTab.classList.remove('active');
    loginForm.classList.add('active');
    signupForm.classList.remove('active');
  });

  signupTab.addEventListener('click', () => {
    signupTab.classList.add('active');
    loginTab.classList.remove('active');
    signupForm.classList.add('active');
    loginForm.classList.remove('active');
  });
}

/**
 * Login form handler
 */
function initLoginForm() {
  const form = document.getElementById('login-form');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner spinner-sm"></div> Signing in...';

    try {
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;

      const data = await api.post('/auth/login', { email, password });

      // Save auth data
      saveAuth(data.token, data.user);

      showToast('Login successful! Redirecting...', 'success');

      // Redirect to role-specific dashboard
      setTimeout(() => redirectToDashboard(data.user.role), 500);
    } catch (error) {
      showToast(error.message, 'error');
      btn.disabled = false;
      btn.innerHTML = 'Sign In';
    }
  });
}

/**
 * Signup form handler
 */
function initSignupForm() {
  const form = document.getElementById('signup-form');
  const roleSelect = document.getElementById('signup-role');
  const doctorFields = document.getElementById('doctor-fields');
  const insuranceFields = document.getElementById('insurance-fields');

  // Show/hide role-specific fields
  roleSelect.addEventListener('change', () => {
    doctorFields.classList.add('hidden');
    insuranceFields.classList.add('hidden');

    if (roleSelect.value === 'doctor') {
      doctorFields.classList.remove('hidden');
    } else if (roleSelect.value === 'insurance') {
      insuranceFields.classList.remove('hidden');
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerHTML = '<div class="spinner spinner-sm"></div> Creating account...';

    try {
      const body = {
        name: document.getElementById('signup-name').value,
        email: document.getElementById('signup-email').value,
        password: document.getElementById('signup-password').value,
        role: roleSelect.value
      };

      // Add role-specific fields
      if (body.role === 'doctor') {
        body.specialization = document.getElementById('signup-specialization')?.value;
        body.licenseNumber = document.getElementById('signup-license')?.value;
      } else if (body.role === 'insurance') {
        body.organizationName = document.getElementById('signup-org')?.value;
        body.licenseNumber = document.getElementById('signup-insurance-license')?.value;
      }

      const data = await api.post('/auth/signup', body);

      // Save auth data
      saveAuth(data.token, data.user);

      showToast('Account created successfully! Redirecting...', 'success');

      // Redirect to role-specific dashboard
      setTimeout(() => redirectToDashboard(data.user.role), 500);
    } catch (error) {
      showToast(error.message, 'error');
      btn.disabled = false;
      btn.innerHTML = 'Create Account';
    }
  });
}
