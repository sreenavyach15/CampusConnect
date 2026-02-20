// ===== SIDEBAR LOGIC (Shared) =====
requireAuth();

// Toggle sub-nav
function toggleSub(subId, parentId) {
    const sub = document.getElementById(subId);
    const parent = document.getElementById(parentId);
    if (!sub) return;
    const isOpen = sub.classList.contains('open');
    // Close all
    document.querySelectorAll('.nav-sub').forEach(el => el.classList.remove('open'));
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('expanded'));
    if (!isOpen) {
        sub.classList.add('open');
        parent?.classList.add('expanded');
    }
}

// Load sidebar profile
async function loadSidebarProfile() {
    const nameEl = document.getElementById('sidebarName');
    const roleEl = document.getElementById('sidebarRole');
    const avatarEl = document.getElementById('sidebarAvatar');

    const name = localStorage.getItem('cc_name') || 'User';
    if (nameEl) nameEl.textContent = name;
    if (avatarEl) {
        avatarEl.textContent = name[0].toUpperCase();
    }

    try {
        const userId = getUserId();
        if (!userId) return;
        const user = await apiRequest('GET', `/profile/${userId}`);
        if (nameEl) nameEl.textContent = user.name;
        if (roleEl) roleEl.textContent = `${user.year || ''} • ${user.branch || 'Student'}`.trim().replace(/^• |• $/, '');
        if (avatarEl) {
            avatarEl.textContent = user.name[0].toUpperCase();
            if (user.avatar_color) avatarEl.style.background = user.avatar_color;
        }
        localStorage.setItem('cc_name', user.name);
    } catch (e) { /* ignore */ }
}

// Logout
function handleLogout() {
    if (confirm('Are you sure you want to log out?')) {
        clearSession();
        window.location.href = '/';
    }
}

// Mark active nav item by URL
function markActiveNav() {
    const path = window.location.pathname;
    document.querySelectorAll('.nav-item, .nav-sub-item').forEach(el => {
        const href = el.getAttribute('href');
        if (href && href !== '#' && path.includes(href.split('?')[0]) && href.split('?')[0].length > 1) {
            el.classList.add('active');
            // Open parent sub-nav if sub-item is active
            const sub = el.closest('.nav-sub');
            if (sub) {
                sub.classList.add('open');
                const parentId = sub.id.replace('sub-', 'nav-');
                document.getElementById(parentId)?.classList.add('expanded');
            }
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    loadSidebarProfile();
    markActiveNav();
});
