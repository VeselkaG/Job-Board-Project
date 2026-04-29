const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Заглавието на обявата е задължително'],
      trim: true,
      minlength: [3, 'Заглавието трябва да е поне 3 символа'],
      maxlength: [100, 'Заглавието не може да е повече от 100 символа'],
    },

    company: {
      type: String,
      required: [true, 'Името на компанията е задължително'],
      trim: true,
      maxlength: [100, 'Името на компанията не може да е повече от 100 символа'],
    },

    location: {
      type: String,
      required: [true, 'Локацията е задължителна'],
      trim: true,
    },

    type: {
      type: String,
      required: [true, 'Типът на работата е задължителен'],
      enum: {
        values: ['Full-time', 'Part-time', 'Remote', 'Internship', 'Freelance'],
        message: '{VALUE} не е валиден тип на работа',
      },
      default: 'Full-time',
    },

    description: {
      type: String,
      required: [true, 'Описанието е задължително'],
      trim: true,
      minlength: [10, 'Описанието трябва да е поне 10 символа'],
    },

    requirements: {
      type: [String],
      default: [],
    },

    salary: {
      min: {
        type: Number,
        min: [0, 'Минималната заплата не може да е отрицателна'],
      },
      max: {
        type: Number,
        min: [0, 'Максималната заплата не може да е отрицателна'],
      },
      currency: {
        type: String,
        default: 'BGN',
        trim: true,
      },
    },

    email: {
      type: String,
      required: [true, 'Имейлът за контакт е задължителен'],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Моля въведи валиден имейл адрес'],
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true, // автоматично добавя createdAt и updatedAt
  }
);

// Text index за търсене по заглавие, описание и компания
jobSchema.index(
  {
    title: 'text',
    description: 'text',
    company: 'text',
  },
  {
    weights: {
      title: 3,       // заглавието е най-важно
      company: 2,     // компанията е второ по важност
      description: 1, // описанието е трето
    },
    name: 'job_text_index',
  }
);

const Job = mongoose.model('Job', jobSchema);

module.exports = Job;
