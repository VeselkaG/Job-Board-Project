const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Job = require('../models/Job');

// ─────────────────────────────────────────────
// POST /api/jobs — Добавяне на нова обява
// ─────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const job = new Job(req.body);
    const saved = await job.save();
    res.status(201).json({ success: true, data: saved });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, errors: messages });
    }
    res.status(500).json({ success: false, message: 'Грешка при запазване на обявата' });
  }
});

// ─────────────────────────────────────────────
// GET /api/jobs — Вземане на всички обяви
// Поддържа: text search, filters, pagination
// ─────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const {
      search,
      location,
      type,
      minSalary,
      maxSalary,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = { isActive: true };

    // Text search
    if (search) {
      filter.$text = { $search: search };
    }

    // Filters 
    if (location) {
      filter.location = { $regex: location, $options: 'i' };
    }

    
    if (type) {
      filter.type = type;
    }

     
    if (minSalary) {
      filter['salary.min'] = { $gte: Number(minSalary) };
    }
    if (maxSalary) {
      filter['salary.max'] = { $lte: Number(maxSalary) };
    }
// Paggination logic
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const total = await Job.countDocuments(filter);
    const jobs = await Job.find(filter)
      .sort(search ? { score: { $meta: 'textScore' } } : { createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      data: jobs,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Грешка при зареждане на обявите' });
  }
});

// ─────────────────────────────────────────────
// GET /api/jobs/:id — Вземане на една обява
// ─────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Невалиден ID формат' });
    }

    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ success: false, message: 'Обявата не е намерена' });
    }

    res.json({ success: true, data: job });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Грешка при зареждане на обявата' });
  }
});

// ─────────────────────────────────────────────
// PUT /api/jobs/:id — Редактиране на обява
// ─────────────────────────────────────────────
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Невалиден ID формат' });
    }

    const updated = await Job.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,           // връща актуализирания документ
        runValidators: true, // изпълнява валидациите от Schema-та
      }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Обявата не е намерена' });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, errors: messages });
    }
    res.status(500).json({ success: false, message: 'Грешка при редактиране на обявата' });
  }
});

// ─────────────────────────────────────────────
// DELETE /api/jobs/:id — Изтриване на обява
// ─────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Невалиден ID формат' });
    }

    const deleted = await Job.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Обявата не е намерена' });
    }

    res.json({ success: true, message: 'Обявата е изтрита успешно' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Грешка при изтриване на обявата' });
  }
});

module.exports = router;
