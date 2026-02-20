// ===== SHARED UTILITIES =====

// Toast notification
function showToast(message, type = 'info', duration = 3500) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(30px)'; toast.style.transition = '0.3s'; setTimeout(() => toast.remove(), 300); }, duration);
}

// Get/set token
function getToken() { return localStorage.getItem('cc_token'); }
function getUserId() { return localStorage.getItem('cc_userId'); }
function setSession(data) {
    localStorage.setItem('cc_token', data.token);
    localStorage.setItem('cc_userId', data.userId);
    localStorage.setItem('cc_name', data.name);
    localStorage.setItem('cc_email', data.email);
}
function clearSession() {
    ['cc_token', 'cc_userId', 'cc_name', 'cc_email'].forEach(k => localStorage.removeItem(k));
}
function requireAuth() {
    if (!getToken()) { window.location.href = '/'; }
}

// API helper
async function apiRequest(method, path, body = null) {
    const opts = {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(getToken() ? { 'Authorization': 'Bearer ' + getToken() } : {})
        }
    };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch('/api' + path, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
}

// Toggle password visibility
function togglePass(inputId, btn) {
    const inp = document.getElementById(inputId);
    if (inp.type === 'password') { inp.type = 'text'; btn.textContent = '🙈'; }
    else { inp.type = 'password'; btn.textContent = '👁'; }
}

// ===== AUTH PAGE LOGIC =====
function switchTab(tab) {
    ['signin', 'signup'].forEach(t => {
        document.getElementById(`tab-${t}`).classList.toggle('active', t === tab);
        document.getElementById(`form-${t}`).classList.toggle('active', t === tab);
    });
    if (tab === 'signin') {
        document.querySelector('.auth-form-title').textContent = 'Welcome back 👋';
        document.querySelector('.auth-form-sub').textContent = 'Sign in to your account or create a new one.';
    } else {
        document.querySelector('.auth-form-title').textContent = 'Join CampusConnect 🚀';
        document.querySelector('.auth-form-sub').textContent = 'Create your account and start building.';
    }
}

async function handleSignin() {
    const email = document.getElementById('signin-email')?.value?.trim();
    const password = document.getElementById('signin-password')?.value;
    const errEl = document.getElementById('signin-error');
    const btn = document.getElementById('signin-btn');

    if (!email || !password) { showError(errEl, 'Please enter both email and password.'); return; }

    btn.disabled = true;
    document.getElementById('signin-btn-text').textContent = 'Signing in...';
    errEl.classList.remove('show');

    try {
        const data = await apiRequest('POST', '/auth/login', { email, password });
        setSession(data);
        showToast('Welcome back, ' + data.name + '!', 'success');
        setTimeout(() => { window.location.href = data.profileComplete ? '/home' : '/profile-setup'; }, 800);
    } catch (err) {
        showError(errEl, err.message);
        btn.disabled = false;
        document.getElementById('signin-btn-text').textContent = 'Sign In';
    }
}

async function handleSignup() {
    const name = document.getElementById('signup-name')?.value?.trim();
    const email = document.getElementById('signup-email')?.value?.trim();
    const password = document.getElementById('signup-password')?.value;
    const confirm = document.getElementById('signup-confirm')?.value;
    const errEl = document.getElementById('signup-error');
    const btn = document.getElementById('signup-btn');

    if (!name || !email || !password) { showError(errEl, 'Please fill all fields.'); return; }
    if (password.length < 8) { showError(errEl, 'Password must be at least 8 characters.'); return; }
    if (password !== confirm) { showError(errEl, 'Passwords do not match.'); return; }

    btn.disabled = true;
    document.getElementById('signup-btn-text').textContent = 'Creating account...';
    errEl.classList.remove('show');

    try {
        const data = await apiRequest('POST', '/auth/signup', { name, email, password });
        setSession(data);
        showToast('Account created! Let\'s set up your profile.', 'success');
        setTimeout(() => { window.location.href = '/profile-setup'; }, 800);
    } catch (err) {
        showError(errEl, err.message);
        btn.disabled = false;
        document.getElementById('signup-btn-text').textContent = 'Create Account';
    }
}

function showError(el, msg) {
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
}

// Redirect if already logged in
if (getToken() && window.location.pathname === '/') {
    window.location.href = '/home';
}
