// Campus Pulse page logic
async function loadCampusPulse() {
    try {
        const data = await apiRequest('GET', '/campus');
        renderSkillCloud(data.mostNeededSkills || []);
        renderStats(data.stats || {});
        renderEvents(data.upcomingEvents || []);
        renderSkillBars(data.mostNeededSkills || []);
    } catch (e) {
        showToast('Failed to load campus data.', 'error');
        // Show placeholder
        renderSkillCloud([{ skill: 'React', count: 8 }, { skill: 'Python', count: 7 }, { skill: 'ML', count: 6 }, { skill: 'Node.js', count: 5 }, { skill: 'Flutter', count: 4 }]);
        renderStats({ activeProjects: 12, teamsFormed: 8, totalStudents: 156 });
        renderEvents([]);
        renderSkillBars([{ skill: 'React', count: 8 }, { skill: 'Python', count: 7 }, { skill: 'ML', count: 6 }]);
    }
}

function renderSkillCloud(skills) {
    const el = document.getElementById('skillCloud');
    if (!el) return;
    if (!skills.length) { el.innerHTML = '<p style="color:var(--text-muted)">No project skills data yet. Create some projects!</p>'; return; }
    const maxCount = Math.max(...skills.map(s => s.count), 1);
    const colors = ['', 'purple', 'teal', 'green', 'orange'];
    el.innerHTML = skills.map((s, i) => {
        const size = 12 + Math.round((s.count / maxCount) * 8);
        const color = colors[i % colors.length];
        return `<div class="skill-bubble tag ${color}" style="font-size:${size}px">
      ${s.skill} <span class="count">${s.count}</span>
    </div>`;
    }).join('');
}

function renderStats(stats) {
    const el = document.getElementById('bigStats');
    if (!el) return;
    el.innerHTML = `
    <div class="big-stat">
      <div class="big-stat-icon">🚀</div>
      <div><div class="big-stat-val gradient-text">${stats.activeProjects || 0}</div><div class="big-stat-label">Active Projects</div></div>
    </div>
    <div class="big-stat">
      <div class="big-stat-icon">👥</div>
      <div><div class="big-stat-val gradient-text">${stats.teamsFormed || 0}</div><div class="big-stat-label">Teams Formed</div></div>
    </div>
    <div class="big-stat">
      <div class="big-stat-icon">🎓</div>
      <div><div class="big-stat-val gradient-text">${stats.totalStudents || 0}</div><div class="big-stat-label">Students Connected</div></div>
    </div>`;
}

function renderEvents(events) {
    const el = document.getElementById('eventsList');
    if (!el) return;
    if (!events.length) {
        el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📅</div><h3>No upcoming events</h3><p>Add campus events to track deadlines</p></div>`;
        return;
    }
    el.innerHTML = events.map(ev => {
        const date = ev.deadline ? new Date(ev.deadline) : null;
        const month = date ? date.toLocaleString('default', { month: 'short' }).toUpperCase() : '—';
        const day = date ? date.getDate() : '—';
        const daysLeft = date ? Math.ceil((date - new Date()) / (1000 * 60 * 60 * 24)) : null;
        const urgency = daysLeft !== null ? (daysLeft <= 3 ? 'orange' : daysLeft <= 7 ? 'teal' : '') : '';
        const typeColors = { hackathon: 'orange', workshop: 'teal', bootcamp: 'purple', seminar: 'green', event: '' };
        return `
      <div class="event-item">
        <div class="event-date">
          <div class="month">${month}</div>
          <div class="day">${day}</div>
        </div>
        <div class="event-info">
          <div class="event-title">${ev.title}</div>
          <div class="event-desc">${ev.description || ''}</div>
          <div class="event-type-badge"><span class="tag ${typeColors[ev.type] || ''}">${ev.type || 'event'}</span></div>
        </div>
        ${daysLeft !== null ? `<div class="days-left tag ${urgency}">${daysLeft > 0 ? daysLeft + 'd left' : 'Today!'}</div>` : ''}
      </div>`;
    }).join('');
}

function renderSkillBars(skills) {
    const el = document.getElementById('skillBars');
    if (!el) return;
    if (!skills.length) { el.innerHTML = '<p style="color:var(--text-muted);text-align:center">No data yet</p>'; return; }
    const maxCount = Math.max(...skills.map(s => s.count), 1);
    el.innerHTML = skills.slice(0, 8).map(s => `
    <div>
      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px">
        <span>${s.skill}</span>
        <span style="color:var(--text-muted)">${s.count} projects</span>
      </div>
      <div style="background:var(--bg-input);border-radius:10px;height:8px;overflow:hidden">
        <div style="background:linear-gradient(90deg,var(--accent-blue),var(--accent-glow));height:100%;width:${Math.round(s.count / maxCount * 100)}%;border-radius:10px;transition:width 1s ease"></div>
      </div>
    </div>
  `).join('');
}

async function addEvent() {
    const title = document.getElementById('ev-title')?.value?.trim();
    const deadline = document.getElementById('ev-date')?.value;
    const type = document.getElementById('ev-type')?.value;
    const description = document.getElementById('ev-desc')?.value?.trim();
    if (!title) { showToast('Title required.', 'error'); return; }
    try {
        await apiRequest('POST', '/campus/events', { title, deadline, type, description });
        showToast('Event added! 🎉', 'success');
        document.getElementById('addEventModal').classList.remove('active');
        loadCampusPulse();
    } catch (e) { showToast(e.message, 'error'); }
}

document.addEventListener('DOMContentLoaded', loadCampusPulse);
