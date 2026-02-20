// Projects page logic
let currentTab = 'all';
let allProjects = [];
let modalSkills = [];
let currentProjectId = null;

async function loadProjects(status = 'all') {
    const grid = document.getElementById('projectGrid');
    if (!grid) return;
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted)"><div class="spinner" style="margin:0 auto 12px"></div>Loading...</div>`;
    try {
        const url = status === 'all' || status === 'explore' ? '/projects' : `/projects?status=${status}`;
        allProjects = await apiRequest('GET', url);
        renderProjects(allProjects);
    } catch (e) {
        grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:40px">Failed to load projects.</div>`;
    }
}

function renderProjects(projects) {
    const grid = document.getElementById('projectGrid');
    if (!grid) return;
    if (!projects.length) {
        grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-state-icon">📁</div>
        <h3>No projects here yet</h3>
        <p>Be the first to initiate one!</p>
        <button class="btn btn-primary" style="margin-top:10px" onclick="openInitiateModal()">✨ Initiate a Project</button>
      </div>`;
        return;
    }
    grid.innerHTML = projects.map(p => {
        const skills = (p.required_skills || []).slice(0, 4);
        const tagsHtml = skills.map(s => `<span class="tag">${s}</span>`).join('') + (p.required_skills.length > 4 ? `<span class="tag">+${p.required_skills.length - 4}</span>` : '');
        return `
      <div class="project-card">
        <div class="proj-status">
          <span class="tag ${p.status === 'ongoing' ? 'green' : 'teal'}">${p.status === 'ongoing' ? '⚡ Ongoing' : '📦 Past'}</span>
          <span style="font-size:12px;color:var(--text-muted)">👥 ${p.member_count} member${p.member_count !== 1 ? 's' : ''}</span>
        </div>
        <h3 class="proj-title">${p.title}</h3>
        <p class="proj-desc">${p.description || 'No description provided.'}</p>
        <div class="proj-skills">${tagsHtml}</div>
        <div class="proj-footer">
          <div class="proj-owner">
            <div class="avatar avatar-sm" style="background:var(--accent-purple)">${(p.owner_name || 'U')[0]}</div>
            <span>${p.owner_name || 'Unknown'}</span>
          </div>
          <div class="proj-actions">
            <button class="btn btn-ghost btn-sm" onclick="viewMembers(${p.id}, '${p.title.replace(/'/g, "\\'")}')">👥 Team</button>
            <button class="btn btn-primary btn-sm" onclick="goToMatchForProject(${p.id})">🎯 Match</button>
          </div>
        </div>
      </div>`;
    }).join('');
}

function filterProjects() {
    const q = document.getElementById('searchInput')?.value?.toLowerCase() || '';
    const filtered = allProjects.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.required_skills.some(s => s.toLowerCase().includes(q))
    );
    renderProjects(filtered);
}

function switchTab(tab) {
    currentTab = tab;
    ['ongoing', 'past', 'explore'].forEach(t => document.getElementById(`tab-${t}`)?.classList.toggle('active', t === tab));
    const statusMap = { ongoing: 'ongoing', past: 'past', explore: 'all' };
    loadProjects(statusMap[tab] || 'all');
}

// ---- Initiate Modal ----
function openInitiateModal() {
    modalSkills = [];
    document.getElementById('proj-title').value = '';
    document.getElementById('proj-desc').value = '';
    renderModalSkills();
    document.getElementById('initiateModal').classList.add('active');
}

function closeModal(id) { document.getElementById(id)?.classList.remove('active'); }

// Modal skill input
document.addEventListener('DOMContentLoaded', () => {
    const inp = document.getElementById('modal-skill-inp');
    if (inp) {
        inp.addEventListener('keydown', e => {
            if ((e.key === 'Enter' || e.key === ',') && inp.value.trim()) {
                e.preventDefault();
                const s = inp.value.trim().replace(',', '');
                if (!modalSkills.map(x => x.toLowerCase()).includes(s.toLowerCase())) modalSkills.push(s);
                inp.value = '';
                renderModalSkills();
            }
        });
    }

    // Read tab from URL
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab') || 'ongoing';
    switchTab(tab);
    if (params.get('action') === 'initiate') openInitiateModal();
});

function renderModalSkills() {
    const container = document.getElementById('modal-tags');
    const inp = document.getElementById('modal-skill-inp');
    if (!container) return;
    container.querySelectorAll('.m-skill-tag').forEach(el => el.remove());
    modalSkills.forEach(skill => {
        const tag = document.createElement('div');
        tag.className = 'm-skill-tag';
        tag.innerHTML = `<span>${skill}</span><button onclick="removeModalSkill('${skill}')">×</button>`;
        container.insertBefore(tag, inp);
    });
}
function removeModalSkill(s) { modalSkills = modalSkills.filter(x => x !== s); renderModalSkills(); }

async function createProject() {
    const title = document.getElementById('proj-title')?.value?.trim();
    const description = document.getElementById('proj-desc')?.value?.trim();
    const status = document.getElementById('proj-status')?.value || 'ongoing';
    if (!title) { showToast('Project title is required.', 'error'); return; }
    const btn = document.getElementById('createBtn');
    btn.disabled = true; btn.textContent = 'Creating...';
    try {
        const result = await apiRequest('POST', '/projects', { title, description, required_skills: modalSkills, status });
        showToast('Project created! 🚀', 'success');
        closeModal('initiateModal');
        setTimeout(() => { switchTab('ongoing'); }, 500);
    } catch (e) {
        showToast(e.message, 'error');
    } finally {
        btn.disabled = false; btn.textContent = '🚀 Create Project';
    }
}

// ---- Members Modal ----
async function viewMembers(projectId, projectTitle) {
    currentProjectId = projectId;
    document.getElementById('memberModalTitle').textContent = `👥 ${projectTitle}`;
    document.getElementById('membersModal').classList.add('active');
    const list = document.getElementById('memberList');
    list.innerHTML = '<div class="spinner" style="margin:20px auto"></div>';
    try {
        const members = await apiRequest('GET', `/projects/${projectId}/members`);
        if (!members.length) { list.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:20px">No members yet.</p>'; return; }
        list.innerHTML = members.map(m => `
      <div class="member-item">
        <div class="avatar" style="background:${m.avatar_color || '#1e90ff'}">${m.name[0]}</div>
        <div class="member-info">
          <div class="member-name">${m.name} <span class="tag" style="margin-left:6px;font-size:10px">${m.role}</span></div>
          <div class="member-sub">${m.year || ''} • ${m.branch || ''}</div>
          <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">${(m.skills || []).map(s => `<span class="tag" style="font-size:10px">${s}</span>`).join('')}</div>
        </div>
      </div>
    `).join('');
    } catch (e) {
        list.innerHTML = '<p style="color:var(--text-muted);text-align:center">Failed to load members.</p>';
    }
}

function goToMatchForProject(projectId) { window.location = `/match-results?projectId=${projectId}`; }
function goToMatch() { if (currentProjectId) window.location = `/match-results?projectId=${currentProjectId}`; }
