const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDB } = require('./db/database');

const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const projectsRoutes = require('./routes/projects');
const teamsRoutes = require('./routes/teams');
const matchRoutes = require('./routes/match');
const campusRoutes = require('./routes/campus');

const app = express();
const PORT = process.env.PORT || 3000;

// Init DB
initDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/teams', teamsRoutes);
app.use('/api/match', matchRoutes);
app.use('/api/campus', campusRoutes);

// Serve frontend pages
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/:page', (req, res) => {
  const file = path.join(__dirname, 'public', `${req.params.page}.html`);
  res.sendFile(file, err => {
    if (err) res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });
});

app.listen(PORT, () => {
  console.log(`\n🚀 CampusConnect running at http://localhost:${PORT}\n`);
});
