// Team Room page logic
let currentTeamId = null;
let currentRTab = 'tasks';
let addModalType = '';

async function loadTeams() {
    try {
        const projects = await apiRequest('GET', '/projects?status=ongoing');
        const select = document.getElementById('teamSelect');
        if (!select) return;
        projects.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = p.title;
            select.appendChild(opt);
        });
        // Auto-select from URL param
        const params = new URLSearchParams(window.location.search);
        const teamId = params.get('teamId');
        if (teamId) { select.value = teamId; loadTeam(); }
    } catch (e) { showToast('Failed to load teams.', 'error'); }
}

async function loadTeam() {
    const select = document.getElementById('teamSelect');
    const id = select?.value;
    if (!id) return;
    currentTeamId = id;

    const option = select.options[select.selectedIndex];
    document.getElementById('chatTeamName').textContent = option.textContent;
    document.getElementById('chatTeamSub').textContent = 'Team chat & collaboration';

    loadMessages();
    loadTasks();
    loadMeetups();
    loadLinks();
}

// ---- CHAT ----
async function loadMessages() {
    if (!currentTeamId) return;
    const container = document.getElementById('chatMessages');
    container.innerHTML = '<div class="spinner" style="margin:20px auto"></div>';
    try {
        const msgs = await apiRequest('GET', `/teams/${currentTeamId}/messages`);
        const myId = parseInt(getUserId());
        if (!msgs.length) {
            container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">💬</div><h3>No messages yet</h3><p>Start the conversation!</p></div>`;
            return;
        }
        container.innerHTML = msgs.map(m => {
            const isMine = m.sender_id === myId;
            const initials = (m.sender_name || 'U')[0].toUpperCase();
            const time = new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            return `
        <div class="chat-msg ${isMine ? 'mine' : ''}">
          ${!isMine ? `<div class="avatar avatar-sm" style="background:${m.avatar_color || '#1e90ff'}">${initials}</div>` : ''}
          <div>
            ${!isMine ? `<div style="font-size:12px;color:var(--text-muted);margin-bottom:3px">${m.sender_name}</div>` : ''}
            <div class="chat-bubble ${isMine ? 'mine' : 'other'}">${escapeHtml(m.content)}</div>
            <div class="chat-meta">${time}</div>
          </div>
        </div>`;
        }).join('');
        container.scrollTop = container.scrollHeight;
    } catch (e) { container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>Failed to load messages</h3></div>`; }
}

async function sendMessage() {
    if (!currentTeamId) { showToast('Select a team first.', 'error'); return; }
    const input = document.getElementById('chatInput');
    const content = input?.value?.trim();
    if (!content) return;
    input.value = '';
    try {
        await apiRequest('POST', `/teams/${currentTeamId}/messages`, { content });
        loadMessages();
    } catch (e) { showToast('Failed to send message.', 'error'); }
}

function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ---- RIGHT PANEL TABS ----
function switchRTab(tab) {
    currentRTab = tab;
    ['tasks', 'meetups', 'links'].forEach(t => {
        document.getElementById(`rtab-${t}`)?.classList.toggle('active', t === tab);
        const panel = document.getElementById(`panel-${t}`);
        if (panel) panel.style.display = t === tab ? 'flex' : 'none';
    });
}

// ---- TASKS ----
async function loadTasks() {
    if (!currentTeamId) return;
    const list = document.getElementById('taskList');
    list.innerHTML = '<div class="spinner" style="margin:16px auto"></div>';
    try {
        const tasks = await apiRequest('GET', `/teams/${currentTeamId}/tasks`);
        if (!tasks.length) { list.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:20px">No tasks yet</p>'; return; }
        list.innerHTML = tasks.map(t => `
      <div class="task-item">
        <div class="task-check ${t.status === 'done' ? 'done' : ''}" onclick="toggleTask(${t.id},'${t.status}')"></div>
        <div class="task-info">
          <div class="task-title ${t.status === 'done' ? 'done-text' : ''}">${t.title}</div>
          <div class="task-meta">${t.assignee_name ? '👤 ' + t.assignee_name : ''}${t.due_date ? ' · 📅 ' + t.due_date : ''}</div>
        </div>
      </div>
    `).join('');
    } catch (e) { list.innerHTML = '<p style="color:var(--text-muted);text-align:center">Failed to load tasks</p>'; }
}

async function toggleTask(taskId, currentStatus) {
    const newStatus = currentStatus === 'done' ? 'todo' : 'done';
    try { await apiRequest('PUT', `/teams/${currentTeamId}/tasks/${taskId}`, { status: newStatus }); loadTasks(); }
    catch (e) { showToast('Failed to update task.', 'error'); }
}

// ---- MEETUPS ----
async function loadMeetups() {
    if (!currentTeamId) return;
    const list = document.getElementById('meetupList');
    list.innerHTML = '<div class="spinner" style="margin:16px auto"></div>';
    try {
        const meetups = await apiRequest('GET', `/teams/${currentTeamId}/meetups`);
        if (!meetups.length) { list.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:20px">No meetups scheduled</p>'; return; }
        list.innerHTML = meetups.map(m => `
      <div class="meetup-item">
        <div class="meetup-title">📅 ${m.title}</div>
        <div class="meetup-meta">${m.scheduled_at || ''}${m.location ? ' · 📍 ' + m.location : ''}</div>
      </div>
    `).join('');
    } catch (e) { list.innerHTML = '<p style="color:var(--text-muted);text-align:center">Failed to load meetups</p>'; }
}

// ---- PINNED LINKS ----
async function loadLinks() {
    if (!currentTeamId) return;
    const list = document.getElementById('linkList');
    list.innerHTML = '<div class="spinner" style="margin:16px auto"></div>';
    try {
        const links = await apiRequest('GET', `/teams/${currentTeamId}/links`);
        if (!links.length) { list.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:20px">No pinned links yet</p>'; return; }
        list.innerHTML = links.map(l => `
      <div class="link-item">
        <span class="link-icon">🔗</span>
        <span class="link-label" onclick="window.open('${l.url}','_blank')">${l.label || l.url}</span>
        <button class="btn btn-danger btn-sm" onclick="deleteLink(${l.id})">×</button>
      </div>
    `).join('');
    } catch (e) { list.innerHTML = '<p style="color:var(--text-muted);text-align:center">Failed to load links</p>'; }
}

async function deleteLink(linkId) {
    if (!confirm('Remove this pinned link?')) return;
    try { await apiRequest('DELETE', `/teams/${currentTeamId}/links/${linkId}`); loadLinks(); }
    catch (e) { showToast('Failed to remove link.', 'error'); }
}

// ---- ADD MODAL ----
function openAddModal(type) {
    if (!currentTeamId) { showToast('Select a team first.', 'error'); return; }
    addModalType = type;
    const titles = { task: '✅ Add Task', meetup: '📅 Schedule Meetup', link: '📌 Pin a Link' };
    const bodies = {
        task: `
      <div class="form-group"><label class="form-label">Task Title *</label><input type="text" class="form-control" id="add-title" placeholder="e.g. Design login page" /></div>
      <div class="form-group"><label class="form-label">Assignee</label><input type="text" class="form-control" id="add-assignee" placeholder="Team member name" /></div>
      <div class="form-group"><label class="form-label">Due Date</label><input type="date" class="form-control" id="add-due" /></div>`,
        meetup: `
      <div class="form-group"><label class="form-label">Title *</label><input type="text" class="form-control" id="add-title" placeholder="e.g. Sprint Planning" /></div>
      <div class="form-group"><label class="form-label">Date & Time</label><input type="datetime-local" class="form-control" id="add-datetime" /></div>
      <div class="form-group"><label class="form-label">Location / Link</label><input type="text" class="form-control" id="add-location" placeholder="Google Meet link or room no." /></div>`,
        link: `
      <div class="form-group"><label class="form-label">URL *</label><input type="url" class="form-control" id="add-url" placeholder="https://..." /></div>
      <div class="form-group"><label class="form-label">Label</label><input type="text" class="form-control" id="add-label" placeholder="Friendly name" /></div>`
    };
    document.getElementById('addModalTitle').textContent = titles[type];
    document.getElementById('addModalBody').innerHTML = bodies[type];
    document.getElementById('addModal').classList.add('active');
}

async function saveModalItem() {
    try {
        if (addModalType === 'task') {
            const title = document.getElementById('add-title')?.value?.trim();
            if (!title) { showToast('Title required.', 'error'); return; }
            await apiRequest('POST', `/teams/${currentTeamId}/tasks`, {
                title,
                assignee_name: document.getElementById('add-assignee')?.value?.trim(),
                due_date: document.getElementById('add-due')?.value
            });
            loadTasks();
        } else if (addModalType === 'meetup') {
            const title = document.getElementById('add-title')?.value?.trim();
            if (!title) { showToast('Title required.', 'error'); return; }
            await apiRequest('POST', `/teams/${currentTeamId}/meetups`, {
                title,
                scheduled_at: document.getElementById('add-datetime')?.value,
                location: document.getElementById('add-location')?.value?.trim()
            });
            loadMeetups();
        } else if (addModalType === 'link') {
            const url = document.getElementById('add-url')?.value?.trim();
            if (!url) { showToast('URL required.', 'error'); return; }
            await apiRequest('POST', `/teams/${currentTeamId}/links`, {
                url,
                label: document.getElementById('add-label')?.value?.trim()
            });
            loadLinks();
        }
        document.getElementById('addModal').classList.remove('active');
        showToast('Added successfully! 🎉', 'success');
    } catch (e) { showToast(e.message, 'error'); }
}

document.addEventListener('DOMContentLoaded', () => {
    loadTeams();
    // Handle tab from URL
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    if (tab && ['tasks', 'meetups', 'links'].includes(tab)) switchRTab(tab);
});
