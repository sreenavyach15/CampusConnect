requireAuth();

// ===== PROFILE SETUP =====
let currentStep = 1;
let skills = [];
let selectedColor = '#1e90ff';

const SKILL_SUGGESTIONS = ['React', 'Node.js', 'Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'Flutter', 'UI/UX', 'Machine Learning', 'AWS', 'Docker', 'SQL', 'MongoDB', 'Figma', 'Android', 'iOS', 'Vue.js', 'Django', 'Flutter', 'Kotlin', 'Rust', 'Go'];
const AVATAR_COLORS = ['#1e90ff', '#00d4ff', '#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#14b8a6'];

function initProfileSetup() {
    const userName = localStorage.getItem('cc_name') || 'U';
    const avatarPreview = document.getElementById('avatarPreview');
    if (avatarPreview) {
        avatarPreview.textContent = userName[0].toUpperCase();
        document.getElementById('name').value = localStorage.getItem('cc_name') || '';
    }

    // Skills input
    const skillInput = document.getElementById('skill-input');
    if (skillInput) {
        skillInput.addEventListener('keydown', (e) => {
            if ((e.key === 'Enter' || e.key === ',') && skillInput.value.trim()) {
                e.preventDefault();
                addSkill(skillInput.value.trim().replace(',', ''));
                skillInput.value = '';
            }
            if (e.key === 'Backspace' && !skillInput.value && skills.length) {
                removeSkill(skills[skills.length - 1]);
            }
        });
    }

    // Suggested skills
    const suggestedEl = document.getElementById('suggestedSkills');
    if (suggestedEl) {
        SKILL_SUGGESTIONS.forEach(s => {
            const chip = document.createElement('span');
            chip.className = 'suggest-chip';
            chip.textContent = '+ ' + s;
            chip.onclick = () => addSkill(s);
            suggestedEl.appendChild(chip);
        });
    }

    // Color picker
    const colorContainer = document.getElementById('colorOptions');
    if (colorContainer) {
        AVATAR_COLORS.forEach(color => {
            const opt = document.createElement('div');
            opt.className = 'color-opt' + (color === selectedColor ? ' selected' : '');
            opt.style.background = color;
            opt.onclick = () => {
                selectedColor = color;
                if (avatarPreview) avatarPreview.style.background = color;
                document.querySelectorAll('.color-opt').forEach(el => el.classList.remove('selected'));
                opt.classList.add('selected');
            };
            colorContainer.appendChild(opt);
        });
    }
}

function addSkill(skill) {
    const s = skill.trim();
    if (!s || skills.map(x => x.toLowerCase()).includes(s.toLowerCase())) return;
    skills.push(s);
    renderSkills();
}

function removeSkill(skill) {
    skills = skills.filter(s => s !== skill);
    renderSkills();
}

function renderSkills() {
    const container = document.getElementById('tags-container');
    const input = document.getElementById('skill-input');
    if (!container) return;
    container.querySelectorAll('.skill-tag').forEach(el => el.remove());
    skills.forEach(skill => {
        const tag = document.createElement('div');
        tag.className = 'skill-tag';
        tag.innerHTML = `<span>${skill}</span><button onclick="removeSkill('${skill}')">×</button>`;
        container.insertBefore(tag, input);
    });
}

function goStep(n) {
    // Validation
    if (n > 1 && currentStep === 1) {
        if (!document.getElementById('name').value.trim()) { showToast('Please enter your name.', 'error'); return; }
        if (!document.getElementById('year').value) { showToast('Please select your year.', 'error'); return; }
        if (!document.getElementById('branch').value) { showToast('Please select your branch.', 'error'); return; }
    }

    document.getElementById(`step-${currentStep}`).classList.remove('active');
    document.getElementById(`sc-${currentStep}`).classList.remove('active');
    document.getElementById(`sc-${currentStep}`).classList.add('done');
    if (currentStep < 3) document.getElementById(`sl-${currentStep}`).classList.add('done');

    currentStep = n;
    document.getElementById(`step-${currentStep}`).classList.add('active');
    document.getElementById(`sc-${currentStep}`).classList.remove('done');
    document.getElementById(`sc-${currentStep}`).classList.add('active');
}

async function saveProfile() {
    const btn = document.getElementById('save-btn');
    const text = document.getElementById('save-text');
    btn.disabled = true;
    text.textContent = 'Saving...';

    try {
        await apiRequest('PUT', '/profile', {
            name: document.getElementById('name').value.trim(),
            year: document.getElementById('year').value,
            branch: document.getElementById('branch').value,
            bio: document.getElementById('bio').value.trim(),
            skills,
            github: document.getElementById('github').value.trim(),
            linkedin: document.getElementById('linkedin').value.trim()
        });
        showToast('Profile saved! Redirecting...', 'success');
        setTimeout(() => { window.location.href = '/home'; }, 1000);
    } catch (err) {
        showToast(err.message, 'error');
        btn.disabled = false;
        text.textContent = 'Complete Setup 🚀';
    }
}

// Init on page load
document.addEventListener('DOMContentLoaded', initProfileSetup);
