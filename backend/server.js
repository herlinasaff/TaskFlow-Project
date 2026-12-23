// Setup Express & Middleware
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { pool, testConnection } = require('./config/db');
const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');
const metaRoutes = require('./routes/meta');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

// Pendaftaran Route API
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/meta', metaRoutes);

app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT DATABASE() AS db, NOW() AS server_time');
    res.json({
      status: 'ok',
      database: rows[0].db,
      server_time: rows[0].server_time,
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      message: 'Gagal terhubung ke database',
      error: err.message,
    });
  }
});

app.get('/', (req, res) => {
  res.json({ message: 'TaskFlow API berjalan.' });
});

// Startup Server
testConnection()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server berjalan di http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Gagal koneksi ke database saat startup:', err.message);
    process.exit(1);
  });