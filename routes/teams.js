const express = require('express');
const { getDB } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// ---- MESSAGES ----
router.get('/:teamId/messages', authenticateToken, (req, res) => {
    try {
        const db = getDB();
        const msgs = db.prepare(`
      SELECT m.*, u.name as sender_name, u.avatar_color
      FROM messages m JOIN users u ON m.sender_id = u.id
      WHERE m.team_id = ?
      ORDER BY m.created_at ASC
    `).all(req.params.teamId);
        res.json(msgs);
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

router.post('/:teamId/messages', authenticateToken, (req, res) => {
    try {
        const { content } = req.body;
        if (!content) return res.status(400).json({ error: 'Content required.' });
        const db = getDB();
        const result = db.prepare('INSERT INTO messages (team_id, sender_id, content) VALUES (?, ?, ?)').run(req.params.teamId, req.user.id, content);
        const msg = db.prepare(`
      SELECT m.*, u.name as sender_name, u.avatar_color
      FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.id = ?
    `).get(result.lastInsertRowid);
        res.json(msg);
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

// ---- TASKS ----
router.get('/:teamId/tasks', authenticateToken, (req, res) => {
    try {
        const db = getDB();
        const tasks = db.prepare('SELECT * FROM tasks WHERE team_id = ? ORDER BY created_at DESC').all(req.params.teamId);
        res.json(tasks);
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

router.post('/:teamId/tasks', authenticateToken, (req, res) => {
    try {
        const { title, assignee_name, due_date, status } = req.body;
        if (!title) return res.status(400).json({ error: 'Title required.' });
        const db = getDB();
        const result = db.prepare('INSERT INTO tasks (team_id, title, assignee_name, due_date, status) VALUES (?, ?, ?, ?, ?)').run(req.params.teamId, title, assignee_name || '', due_date || '', status || 'todo');
        res.json({ id: result.lastInsertRowid, success: true });
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

router.put('/:teamId/tasks/:taskId', authenticateToken, (req, res) => {
    try {
        const { status } = req.body;
        const db = getDB();
        db.prepare('UPDATE tasks SET status = ? WHERE id = ?').run(status, req.params.taskId);
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

// ---- MEETUPS ----
router.get('/:teamId/meetups', authenticateToken, (req, res) => {
    try {
        const db = getDB();
        const meetups = db.prepare('SELECT * FROM meetups WHERE team_id = ? ORDER BY scheduled_at ASC').all(req.params.teamId);
        res.json(meetups);
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

router.post('/:teamId/meetups', authenticateToken, (req, res) => {
    try {
        const { title, scheduled_at, location } = req.body;
        if (!title) return res.status(400).json({ error: 'Title required.' });
        const db = getDB();
        const result = db.prepare('INSERT INTO meetups (team_id, title, scheduled_at, location) VALUES (?, ?, ?, ?)').run(req.params.teamId, title, scheduled_at || '', location || '');
        res.json({ id: result.lastInsertRowid, success: true });
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

// ---- PINNED LINKS ----
router.get('/:teamId/links', authenticateToken, (req, res) => {
    try {
        const db = getDB();
        const links = db.prepare('SELECT * FROM pinned_links WHERE team_id = ? ORDER BY created_at DESC').all(req.params.teamId);
        res.json(links);
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

router.post('/:teamId/links', authenticateToken, (req, res) => {
    try {
        const { url, label } = req.body;
        if (!url) return res.status(400).json({ error: 'URL required.' });
        const db = getDB();
        const result = db.prepare('INSERT INTO pinned_links (team_id, url, label) VALUES (?, ?, ?)').run(req.params.teamId, url, label || url);
        res.json({ id: result.lastInsertRowid, success: true });
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

router.delete('/:teamId/links/:linkId', authenticateToken, (req, res) => {
    try {
        const db = getDB();
        db.prepare('DELETE FROM pinned_links WHERE id = ?').run(req.params.linkId);
        res.json({ success: true });
    } catch (err) { res.status(500).json({ error: 'Server error.' }); }
});

module.exports = router;
