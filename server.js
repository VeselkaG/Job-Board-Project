const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

const jobRoutes = require('./backend/routes/jobRoutes');

// Зарежда .env файла
dotenv.config();

const app = express();

// ─────────────────────────────────────────────
// Middleware
// ─────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// Сервира статичните файлове от папката public/
app.use(express.static(path.join(__dirname, 'public')));

// ─────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────
app.use('/api/jobs', jobRoutes);

// 404 handler — за всички неизвестни пътища
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Маршрутът не е намерен' });
});

// ─────────────────────────────────────────────
// Свързване с MongoDB и стартиране на сървъра
// ─────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('✅ Свързан с MongoDB успешно');
    app.listen(PORT, () => {
      console.log(`🚀 Сървърът работи на http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ Грешка при свързване с MongoDB:', err.message);
    process.exit(1);
  });
