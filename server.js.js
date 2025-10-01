const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

// CORS
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// Download: 50 МБ
app.get('/api/download', (req, res) => {
  const size = 50 * 1024 * 1024; // 50 МБ
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Length', size);
  res.send(Buffer.alloc(size, 0));
});

// Upload: принимаем любые данные
app.post('/api/upload', (req, res) => {
  let total = 0;
  req.on('data', chunk => total += chunk.length);
  req.on('end', () => res.json({ received: total }));
});

app.listen(PORT, () => {
  console.log(`✅ Сервер запущен: http://localhost:${PORT}`);
});