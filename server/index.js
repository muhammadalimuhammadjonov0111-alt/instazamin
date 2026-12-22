const express = require('express');
const path = require('node:path');
const fs = require('node:fs');

const { eventsHandler } = require('./sse');
const { uploadsDir } = require('./helpers');
const { seedDemo, ensureAdmin } = require('./seed');

const app = express();
const PORT = process.env.PORT || 3000;
const rootDir = path.join(__dirname, '..');

seedDemo();
ensureAdmin();

app.use(express.json({ limit: '30mb' }));
app.use('/uploads', express.static(uploadsDir));

// API
app.get('/api/events', eventsHandler);
app.use('/api', require('./routes/auth'));
app.use('/api', require('./routes/users'));
app.use('/api', require('./routes/posts'));
app.use('/api', require('./routes/comments'));
app.use('/api', require('./routes/stories'));
app.use('/api', require('./routes/chat'));
app.use('/api', require('./routes/notes'));
app.use('/api', require('./routes/notifications'));
app.use('/api', require('./routes/admin'));
app.use('/api', require('./routes/support'));

// Frontend (Vite build natijasi)
const distDir = path.join(rootDir, 'dist');
app.use(express.static(distDir));
app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Topilmadi' });
  const indexFile = path.join(distDir, 'index.html');
  if (fs.existsSync(indexFile)) return res.sendFile(indexFile);
  res.status(503).send("Frontend hali qurilmagan. `npm run build` ni ishga tushiring.");
});

app.listen(PORT, () => {
  console.log(`InstaZamin ishga tushdi: http://localhost:${PORT}`);
});
