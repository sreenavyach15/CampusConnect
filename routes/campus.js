const express = require('express');
const { getDB } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, (req, res) => {
    try {
        const db = getDB();

        // Most needed skills across all open projects
        const openProjects = db.prepare("SELECT required_skills FROM projects WHERE status = 'ongoing'").all();
        const skillCount = {};
        openProjects.forEach(p => {
            const skills = JSON.parse(p.required_skills || '[]');
            skills.forEach(s => {
                const key = s.trim().toLowerCase();
                skillCount[key] = (skillCount[key] || 0) + 1;
            });
        });
        const mostNeededSkills = Object.entries(skillCount)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 12)
            .map(([skill, count]) => ({ skill, count }));

        // This week stats
        const totalProjects = db.prepare("SELECT COUNT(*) as c FROM projects WHERE status = 'ongoing'").get().c;
        const totalTeams = db.prepare("SELECT COUNT(DISTINCT project_id) as c FROM team_members").get().c;
        const totalUsers = db.prepare('SELECT COUNT(*) as c FROM users').get().c;

        // Upcoming deadlines
        const events = db.prepare(
            "SELECT * FROM campus_events WHERE deadline >= date('now') ORDER BY deadline ASC LIMIT 10"
        ).all();

        res.json({
            mostNeededSkills,
            stats: {
                activeProjects: totalProjects,
                teamsFormed: totalTeams,
                totalStudents: totalUsers
            },
            upcomingEvents: events
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error.' });
    }
});

// Add campus event
router.post('/events', authenticateToken, (req, res) => {
    try {
        const { title, deadline, type, description } = req.body;
        if (!title) return res.status(400).json({ error: 'Title required.' });
        const db = getDB();
        const result = db.prepare('INSERT INTO campus_events (title, deadline, type, description) VALUES (?, ?, ?, ?)').run(title, deadline, type || 'event', description || '');
        res.json({ id: result.lastInsertRowid, success: true });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
