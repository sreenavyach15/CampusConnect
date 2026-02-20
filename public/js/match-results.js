// Match Results page logic
let allMatchResults = [];
let currentProjectId = null;

async function loadProjects() {
    try {
        const projects = await apiRequest('GET', '/projects');
        const select = document.getElementById('matchProjectSelect');
        projects.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = p.title;
            select.appendChild(opt);
        });
        // Auto-select from URL
        const params = new URLSearchParams(window.location.search);
        const pid = params.get('projectId');
        if (pid) { select.value = pid; loadMatchResults(); }
    } catch (e) { showToast('Failed to load projects.', 'error'); }
}

async function loadMatchResults() {
    const select = document.getElementById('matchProjectSelect');
    const projectId = select?.value;
    if (!projectId) return;
    currentProjectId = projectId;
    const grid = document.getElementById('matchGrid');
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:50px;color:var(--text-muted)"><div class="spinner" style="margin:0 auto 12px;width:32px;height:32px;border-width:3px"></div><p>AI is analyzing skill compatibility...</p></div>`;
    document.getElementById('filterBar').style.display = 'none';
    try {
        const data = await apiRequest('GET', `/match/${projectId}`);
        allMatchResults = data.results || [];
        document.getElementById('resultCount').textContent = `${allMatchResults.length} candidates found`;
        document.getElementById('filterBar').style.display = 'flex';
        renderMatchCards(allMatchResults);
    } catch (e) {
        grid.innerHTML = `<div class="empty-match"><div style="font-size:48px">⚠️</div><h3 style="color:var(--text-muted)">Failed to load match results</h3></div>`;
    }
}

function renderMatchCards(results) {
    const grid = document.getElementById('matchGrid');
    if (!results.length) {
        grid.innerHTML = `<div class="empty-match"><div style="font-size:48px">😔</div><h3 style="color:var(--text-secondary)">No candidates found</h3><p style="color:var(--text-muted)">No other registered users to match yet</p></div>`;
        return;
    }
    grid.innerHTML = results.map((u, i) => {
        const pct = u.matchPercent;
        const ringColor = pct >= 80 ? '#10b981' : pct >= 50 ? '#1e90ff' : '#f59e0b';
        const circumference = 2 * Math.PI * 28;
        const offset = circumference - (pct / 100) * circumference;
        const matchedSkills = u.matchedSkills || [];
        const otherSkills = (u.skills || []).filter(s => !matchedSkills.map(x => x.toLowerCase()).includes(s.toLowerCase())).slice(0, 3);

        const rankLabels = ['🥇', '🥈', '🥉'];
        const rankLabel = i < 3 ? rankLabels[i] : '';

        return `
      <div class="match-card">
        <div class="match-card-top">
          <div class="match-user-info">
            <div class="match-avatar-wrap">
              <div class="avatar avatar-lg" style="background:${u.avatar_color || '#1e90ff'}">${u.name[0]}</div>
              ${rankLabel ? `<div class="match-rank">${rankLabel}</div>` : ''}
            </div>
            <div>
              <div class="match-name">${u.name}</div>
              <div class="match-sub">${u.year || '—'} · ${u.branch || '—'}</div>
              <div class="match-links" style="margin-top:5px">
                ${u.github ? `<a class="social-btn" href="${u.github}" target="_blank" title="GitHub">🐙</a>` : ''}
                ${u.linkedin ? `<a class="social-btn" href="${u.linkedin}" target="_blank" title="LinkedIn">💼</a>` : ''}
              </div>
            </div>
          </div>
          <!-- Match % ring -->
          <div class="match-ring">
            <svg width="68" height="68" viewBox="0 0 68 68">
              <circle class="ring-bg" cx="34" cy="34" r="28" />
              <circle class="ring-fill" cx="34" cy="34" r="28"
                stroke="${ringColor}"
                stroke-dasharray="${circumference}"
                stroke-dashoffset="${offset}" />
            </svg>
            <div class="ring-text">
              <div class="ring-pct" style="color:${ringColor}">${pct}%</div>
              <div class="ring-label">match</div>
            </div>
          </div>
        </div>

        ${matchedSkills.length ? `<div class="match-skills">${matchedSkills.map(s => `<span class="match-skill-matched">✓ ${s}</span>`).join('')}${otherSkills.map(s => `<span class="match-skill-other">${s}</span>`).join('')}</div>` : ''}
        ${u.bio ? `<p style="font-size:12px;color:var(--text-muted);line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${u.bio}</p>` : ''}

        <div class="match-actions">
          <button class="btn btn-primary" style="flex:1" ${u.alreadyInvited ? 'disabled' : ''} onclick="sendInvite(${u.id}, this)">
            ${u.alreadyInvited ? '✅ Invited' : '📨 Invite'}
          </button>
          <button class="btn btn-ghost" style="flex:1" onclick="viewProfile(${u.id}, '${u.name.replace(/'/g, "\\'")}')">👤 Profile</button>
        </div>
      </div>`;
    }).join('');
}

function filterMatch(range, btn) {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    let filtered = allMatchResults;
    if (range === 'high') filtered = allMatchResults.filter(u => u.matchPercent >= 80);
    else if (range === 'mid') filtered = allMatchResults.filter(u => u.matchPercent >= 50 && u.matchPercent < 80);
    else if (range === 'low') filtered = allMatchResults.filter(u => u.matchPercent < 50);
    renderMatchCards(filtered);
}

async function sendInvite(userId, btn) {
    if (!currentProjectId) return;
    btn.disabled = true;
    btn.textContent = 'Sending...';
    try {
        await apiRequest('POST', `/projects/${currentProjectId}/invite`, { to_user: userId });
        btn.textContent = '✅ Invited';
        showToast('Invite sent! 🎉', 'success');
    } catch (e) {
        showToast(e.message, 'error');
        btn.disabled = false;
        btn.textContent = '📨 Invite';
    }
}

async function viewProfile(userId, name) {
    showToast(`Viewing profile: ${name}`, 'info');
    // Open profile modal or navigate
    try {
        const user = await apiRequest('GET', `/profile/${userId}`);
        // Simple alert-style display for now
        const skills = user.skills?.join(', ') || 'No skills listed';
        alert(`👤 ${user.name}\n📚 ${user.year} • ${user.branch}\n🛠 Skills: ${skills}\n🐙 GitHub: ${user.github || 'N/A'}\n💼 LinkedIn: ${user.linkedin || 'N/A'}\n\n${user.bio || ''}`);
    } catch (e) { showToast('Failed to load profile.', 'error'); }
}

document.addEventListener('DOMContentLoaded', loadProjects);
