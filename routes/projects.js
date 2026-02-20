const express = require('express');
const { getDB } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get all projects (with filter)
router.get('/', authenticateToken, (req, res) => {
    try {
        const db = getDB();
        const { status } = req.query;
        let query = 'SELECT p.*, u.name as owner_name FROM projects p LEFT JOIN users u ON p.owner_id = u.id';
        const params = [];
        if (status && status !== 'all') {
            query += ' WHERE p.status = ?';
            params.push(status);
        }
        query += ' ORDER BY p.created_at DESC';
        const projects = db.prepare(query).all(...params);
        projects.forEach(p => {
            p.required_skills = JSON.parse(p.required_skills || '[]');
            // count members
            p.member_count = db.prepare('SELECT COUNT(*) as c FROM team_members WHERE project_id = ?').get(p.id).c;
        });
        res.json(projects);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// Get single project
router.get('/:id', authenticateToken, (req, res) => {
    try {
        const db = getDB();
        const project = db.prepare('SELECT p.*, u.name as owner_name FROM projects p LEFT JOIN users u ON p.owner_id = u.id WHERE p.id = ?').get(req.params.id);
        if (!project) return res.status(404).json({ error: 'Project not found.' });
        project.required_skills = JSON.parse(project.required_skills || '[]');
        project.member_count = db.prepare('SELECT COUNT(*) as c FROM team_members WHERE project_id = ?').get(project.id).c;
        res.json(project);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Create project
router.post('/', authenticateToken, (req, res) => {
    try {
        const { title, description, required_skills, status } = req.body;
        if (!title) return res.status(400).json({ error: 'Title is required.' });
        const db = getDB();
        const result = db.prepare(
            'INSERT INTO projects (title, description, required_skills, status, owner_id) VALUES (?, ?, ?, ?, ?)'
        ).run(title, description || '', JSON.stringify(required_skills || []), status || 'ongoing', req.user.id);

        // Add owner as team member
        db.prepare('INSERT INTO team_members (project_id, user_id, role) VALUES (?, ?, ?)').run(result.lastInsertRowid, req.user.id, 'owner');

        res.json({ id: result.lastInsertRowid, title, success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// Update project
router.put('/:id', authenticateToken, (req, res) => {
    try {
        const { title, description, required_skills, status } = req.body;
        const db = getDB();
        db.prepare(
            'UPDATE projects SET title=?, description=?, required_skills=?, status=? WHERE id=? AND owner_id=?'
        ).run(title, description, JSON.stringify(required_skills || []), status, req.params.id, req.user.id);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Get team members of a project
router.get('/:id/members', authenticateToken, (req, res) => {
    try {
        const db = getDB();
        const members = db.prepare(`
      SELECT u.id, u.name, u.year, u.branch, u.skills, u.avatar_color, tm.role
      FROM team_members tm JOIN users u ON tm.user_id = u.id
      WHERE tm.project_id = ?
    `).all(req.params.id);
        members.forEach(m => m.skills = JSON.parse(m.skills || '[]'));
        res.json(members);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Send/Accept invite
router.post('/:id/invite', authenticateToken, (req, res) => {
    try {
        const { to_user } = req.body;
        const db = getDB();
        const existing = db.prepare('SELECT id FROM invites WHERE project_id=? AND to_user=? AND status="pending"').get(req.params.id, to_user);
        if (existing) return res.json({ success: true, message: 'Invite already sent.' });
        db.prepare('INSERT INTO invites (project_id, from_user, to_user) VALUES (?, ?, ?)').run(req.params.id, req.user.id, to_user);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Get my invites
router.get('/invites/mine', authenticateToken, (req, res) => {
    try {
        const db = getDB();
        const invites = db.prepare(`
      SELECT i.*, p.title as project_title, u.name as from_name
      FROM invites i
      JOIN projects p ON i.project_id = p.id
      JOIN users u ON i.from_user = u.id
      WHERE i.to_user = ? AND i.status = 'pending'
    `).all(req.user.id);
        res.json(invites);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
