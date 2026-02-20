const express = require('express');
const { getDB } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Get profile
router.get('/:id', authenticateToken, (req, res) => {
    try {
        const db = getDB();
        const user = db.prepare(
            'SELECT id, name, email, year, branch, skills, github, linkedin, avatar_color, bio, created_at FROM users WHERE id = ?'
        ).get(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found.' });
        user.skills = JSON.parse(user.skills || '[]');
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Update profile
router.put('/', authenticateToken, (req, res) => {
    try {
        const { name, year, branch, skills, github, linkedin, bio } = req.body;
        const db = getDB();
        db.prepare(`
      UPDATE users SET name=?, year=?, branch=?, skills=?, github=?, linkedin=?, bio=?
      WHERE id=?
    `).run(name, year, branch, JSON.stringify(skills || []), github, linkedin, bio, req.user.id);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// Get all users (for matching preview, admin, etc.)
router.get('/', authenticateToken, (req, res) => {
    try {
        const db = getDB();
        const users = db.prepare(
            'SELECT id, name, year, branch, skills, github, linkedin, avatar_color, bio FROM users'
        ).all();
        users.forEach(u => u.skills = JSON.parse(u.skills || '[]'));
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
