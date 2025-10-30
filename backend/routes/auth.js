const express = require('express');
const router = express.Router();
const db = require('../db/mssql');
const bcrypt = require('bcrypt');

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Missing username or password' });

    if (!db || !db.get) return res.status(500).json({ error: 'Database not initialized properly' });

    const user = await db.get('SELECT * FROM Users WHERE username = ?', [username]);
    if (!user || !user.password) return res.status(401).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    res.json({ message: 'Login successful', user: { id: user.id, username: user.username } });
  } catch (err) {
    console.error('Error in POST /api/login:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
