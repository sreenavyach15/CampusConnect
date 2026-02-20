const express = require('express');
const { getDB } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * AI-style skill matching:
 * GET /api/match/:projectId
 * Returns all users (excluding project owner) ranked by % overlap with project's required_skills
 */
router.get('/:projectId', authenticateToken, (req, res) => {
    try {
        const db = getDB();
        const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.projectId);
        if (!project) return res.status(404).json({ error: 'Project not found.' });

        const requiredSkills = JSON.parse(project.required_skills || '[]').map(s => s.toLowerCase().trim());

        // Get all users except owner
        const users = db.prepare(
            'SELECT id, name, year, branch, skills, github, linkedin, avatar_color, bio FROM users WHERE id != ?'
        ).all(project.owner_id);

        // Score each user
        const results = users.map(user => {
            const userSkills = JSON.parse(user.skills || '[]').map(s => s.toLowerCase().trim());
            const matched = requiredSkills.filter(s => userSkills.includes(s));
            const extraSkills = userSkills.filter(s => requiredSkills.includes(s));

            let matchPercent = 0;
            if (requiredSkills.length > 0) {
                matchPercent = Math.round((matched.length / requiredSkills.length) * 100);
                // Small bonus for extra matching skills
                const bonus = Math.min(extraSkills.length * 5, 15);
                matchPercent = Math.min(matchPercent + bonus, 100);
            } else {
                matchPercent = 60 + Math.floor(Math.random() * 30);
            }

            // Check if already invited
            const invite = db.prepare(
                'SELECT id FROM invites WHERE project_id=? AND to_user=?'
            ).get(project.id, user.id);

            return {
                ...user,
                skills: JSON.parse(user.skills || '[]'),
                matchPercent,
                matchedSkills: matched,
                alreadyInvited: !!invite
            };
        });

        // Sort by matchPercent descending
        results.sort((a, b) => b.matchPercent - a.matchPercent);

        res.json({ project: { id: project.id, title: project.title, required_skills: requiredSkills }, results });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error.' });
    }
});

module.exports = router;
