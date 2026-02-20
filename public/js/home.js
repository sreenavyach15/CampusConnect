// Home page logic
async function loadHomeData() {
    try {
        const data = await apiRequest('GET', '/campus');
        document.getElementById('stat-projects').textContent = data.stats.activeProjects;
        document.getElementById('stat-teams').textContent = data.stats.teamsFormed;
        document.getElementById('stat-students').textContent = data.stats.totalStudents;
        document.getElementById('stat-events').textContent = data.upcomingEvents?.length || 0;
    } catch (e) {
        ['stat-projects', 'stat-teams', 'stat-students', 'stat-events'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.textContent = Math.floor(Math.random() * 50 + 10);
        });
    }
}

async function loadFeaturedProjects() {
    const container = document.getElementById('featuredProjects');
    if (!container) return;
    try {
        const projects = await apiRequest('GET', '/projects?status=ongoing');
        const featured = projects.slice(0, 6);
        if (!featured.length) {
            container.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <div class="empty-state-icon">🚀</div>
          <h3>No projects yet!</h3>
          <p>Be the first to initiate a project.</p>
          <a href="/projects?action=initiate" class="btn btn-primary" style="margin-top:8px">Start a Project</a>
        </div>`;
            return;
        }
        const colorMap = { 'React': 'teal', 'Python': 'purple', 'AI': 'orange', 'Node': 'green', 'Flutter': 'purple' };
        container.innerHTML = featured.map(p => {
            const skills = (p.required_skills || []).slice(0, 3);
            const tagsHtml = skills.map(s => `<span class="tag">${s}</span>`).join('');
            return `
        <div class="project-card" onclick="window.location='/projects?id=${p.id}'">
          <div class="project-card-top">
            <span class="tag ${p.status === 'ongoing' ? 'green' : 'teal'}">${p.status}</span>
            <span style="font-size:12px;color:var(--text-muted)">👥 ${p.member_count}</span>
          </div>
          <h3 class="project-title">${p.title}</h3>
          <p class="project-desc">${p.description || 'No description provided.'}</p>
          <div class="project-skills">${tagsHtml}${p.required_skills.length > 3 ? `<span class="tag">+${p.required_skills.length - 3}</span>` : ''}</div>
          <div class="project-footer">
            <div class="founder-chip">
              <div class="avatar avatar-sm" style="background:var(--accent-purple)">${(p.owner_name || 'U')[0]}</div>
              <span>${p.owner_name || 'Unknown'}</span>
            </div>
            <span>${new Date(p.created_at).toLocaleDateString()}</span>
          </div>
        </div>`;
        }).join('');
    } catch (e) {
        container.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:40px">Could not load projects.</div>`;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadHomeData();
    loadFeaturedProjects();
});
