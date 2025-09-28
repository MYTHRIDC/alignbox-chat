// filename: server.js
const express = require('express');
const http = require('http');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql2/promise');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// configure your MySQL connection here
const DB_CONFIG = {
  host: 'localhost',
  user: 'root',
  password: 'Kiran@2004', // set your password
  database: 'chat_app',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4'
};

let pool;
(async () => {
  pool = mysql.createPool(DB_CONFIG);
  // create table if not exists (defensive)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      name VARCHAR(100) NOT NULL,
      avatar VARCHAR(255) NULL,
      anonymous TINYINT(1) DEFAULT 0,
      content TEXT NOT NULL,
      ts DATETIME DEFAULT CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
  `);
})();

// REST API (fallback / simple)
app.get('/api/messages', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM messages ORDER BY ts ASC LIMIT 500');
  res.json(rows);
});

app.post('/api/messages', async (req, res) => {
  const { name = 'Anonymous', avatar = null, anonymous = 0, content } = req.body;
  if (!content || !content.toString().trim()) return res.status(400).json({ error: 'empty' });
  const [result] = await pool.query(
    'INSERT INTO messages (name, avatar, anonymous, content) VALUES (?,?,?,?)',
    [name, avatar, anonymous ? 1 : 0, content]
  );
  const [rows] = await pool.query('SELECT * FROM messages WHERE id = ?', [result.insertId]);
  const msg = rows[0];
  io.emit('newMessage', msg);
  res.json(msg);
});

// socket.io real-time
io.on('connection', async (socket) => {
  // send recent messages on connect
  const [rows] = await pool.query('SELECT * FROM messages ORDER BY ts ASC LIMIT 500');
  socket.emit('initMessages', rows);

  socket.on('sendMessage', async (payload) => {
    const { name = 'Anonymous', avatar = null, anonymous = 0, content } = payload || {};
    if (!content || !content.toString().trim()) return;
    const [result] = await pool.query(
      'INSERT INTO messages (name, avatar, anonymous, content) VALUES (?,?,?,?)',
      [anonymous ? 'Anonymous' : name, avatar, anonymous ? 1 : 0, content]
    );
    const [rows] = await pool.query('SELECT * FROM messages WHERE id = ?', [result.insertId]);
    const msg = rows[0];
    io.emit('newMessage', msg);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
