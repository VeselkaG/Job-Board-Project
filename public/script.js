const API = 'http://localhost:3000/api/jobs';

// ── Pagination state ────────────────────────────
let currentPage = 1;
const LIMIT = 5;

// ── DOM references ──────────────────────────────
const jobsList      = document.getElementById('jobs-list');
const jobsCount     = document.getElementById('jobs-count');
const jobsLoading   = document.getElementById('jobs-loading');
const pagination    = document.getElementById('pagination');
const pageInfo      = document.getElementById('page-info');
const btnPrev       = document.getElementById('btn-prev');
const btnNext       = document.getElementById('btn-next');
const formMessage   = document.getElementById('form-message');
const modalOverlay  = document.getElementById('modal-overlay');
const editMessage   = document.getElementById('edit-message');

// ─────────────────────────────────────────────────
// ПОМОЩНИ ФУНКЦИИ
// ─────────────────────────────────────────────────

function showMessage(el, text, type) {
  el.textContent = text;
  el.className = type === 'success' ? 'msg-success' : 'msg-error';
  setTimeout(() => { el.textContent = ''; el.className = ''; }, 4000);
}

function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('bg-BG', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  });
}

function buildQueryString() {
  const params = new URLSearchParams();
  const search = document.getElementById('search').value.trim();
  const loc    = document.getElementById('filter-location').value.trim();
  const type   = document.getElementById('filter-type').value;
  const minSal = document.getElementById('filter-min-salary').value;
  const maxSal = document.getElementById('filter-max-salary').value;

  if (search) params.set('search', search);
  if (loc)    params.set('location', loc);
  if (type)   params.set('type', type);
  if (minSal) params.set('minSalary', minSal);
  if (maxSal) params.set('maxSalary', maxSal);

  params.set('page',  currentPage);
  params.set('limit', LIMIT);

  return params.toString();
}

// ─────────────────────────────────────────────────
// ЗАРЕЖДАНЕ НА ОБЯВИ
// ─────────────────────────────────────────────────

async function loadJobs() {
  jobsLoading.classList.remove('hidden');
  jobsList.innerHTML = '';
  pagination.classList.add('hidden');
  jobsCount.textContent = '';

  try {
    const res  = await fetch(`${API}?${buildQueryString()}`);
    const data = await res.json();

    jobsLoading.classList.add('hidden');

    if (!data.success) {
      jobsList.innerHTML = '<p class="empty-state">Грешка при зареждане на обявите.</p>';
      return;
    }

    jobsCount.textContent = `(${data.total} намерени)`;

    if (data.data.length === 0) {
      jobsList.innerHTML = '<p class="empty-state">Няма намерени обяви.</p>';
      return;
    }

    data.data.forEach(job => {
      jobsList.appendChild(createJobCard(job));
    });

    // Pagination
    if (data.pages > 1) {
      pagination.classList.remove('hidden');
      pageInfo.textContent = `Страница ${data.page} от ${data.pages}`;
      btnPrev.disabled = data.page <= 1;
      btnNext.disabled = data.page >= data.pages;
    }

  } catch (err) {
    jobsLoading.classList.add('hidden');
    jobsList.innerHTML = '<p class="empty-state">Не може да се свърже с API. Работи ли сървърът?</p>';
  }
}

// ─────────────────────────────────────────────────
// СЪЗДАВАНЕ НА JOB CARD
// ─────────────────────────────────────────────────

function createJobCard(job) {
  const card = document.createElement('div');
  card.className = 'job-card';

  const salary = job.salary && (job.salary.min || job.salary.max)
    ? `${job.salary.min ? job.salary.min + ' ' : ''}${job.salary.max ? '– ' + job.salary.max : ''} ${job.salary.currency || 'BGN'}`
    : null;

  const reqs = job.requirements && job.requirements.length > 0
    ? `<div class="job-requirements">${job.requirements.map(r => `<span class="tag">${r}</span>`).join('')}</div>`
    : '';

  const salaryHtml = salary
    ? `<div class="job-salary">💰 ${salary}</div>`
    : '';

  card.innerHTML = `
    <div class="job-card-header">
      <div class="job-title">${escapeHtml(job.title)}</div>
      <span class="job-type-badge ${job.type}">${job.type}</span>
    </div>
    <div class="job-meta">
      <span>🏢 ${escapeHtml(job.company)}</span>
      <span>📍 ${escapeHtml(job.location)}</span>
    </div>
    <p class="job-description">${escapeHtml(job.description)}</p>
    ${reqs}
    ${salaryHtml}
    <div class="job-footer">
      <div>
        <div class="job-email">✉️ ${escapeHtml(job.email)}</div>
        <div class="job-date">Добавена: ${formatDate(job.createdAt)}</div>
      </div>
      <div class="job-actions">
        <button class="btn btn-edit" onclick="openEditModal('${job._id}')">Редактирай</button>
        <button class="btn btn-danger" onclick="deleteJob('${job._id}')">Изтрий</button>
      </div>
    </div>
  `;

  return card;
}

// Предпазва от XSS — избягва HTML специални символи
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─────────────────────────────────────────────────
// ДОБАВЯНЕ НА ОБЯВА
// ─────────────────────────────────────────────────

document.getElementById('job-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const reqsRaw = document.getElementById('requirements').value;
  const requirements = reqsRaw
    ? reqsRaw.split(',').map(r => r.trim()).filter(Boolean)
    : [];

  const salaryMin = document.getElementById('salaryMin').value;
  const salaryMax = document.getElementById('salaryMax').value;

  const body = {
    title:       document.getElementById('title').value.trim(),
    company:     document.getElementById('company').value.trim(),
    location:    document.getElementById('location').value.trim(),
    type:        document.getElementById('type').value,
    description: document.getElementById('description').value.trim(),
    email:       document.getElementById('email').value.trim(),
    requirements,
  };

  if (salaryMin || salaryMax) {
    body.salary = {};
    if (salaryMin) body.salary.min = Number(salaryMin);
    if (salaryMax) body.salary.max = Number(salaryMax);
  }

  try {
    const res  = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();

    if (data.success) {
      showMessage(formMessage, '✅ Обявата е добавена успешно!', 'success');
      e.target.reset();
      currentPage = 1;
      loadJobs();
    } else {
      const msg = data.errors ? data.errors.join(', ') : (data.message || 'Грешка при добавяне');
      showMessage(formMessage, '❌ ' + msg, 'error');
    }
  } catch {
    showMessage(formMessage, '❌ Не може да се свърже с API.', 'error');
  }
});

// ─────────────────────────────────────────────────
// ИЗТРИВАНЕ НА ОБЯВА
// ─────────────────────────────────────────────────

async function deleteJob(id) {
  if (!confirm('Сигурен ли си, че искаш да изтриеш тази обява?')) return;

  try {
    const res  = await fetch(`${API}/${id}`, { method: 'DELETE' });
    const data = await res.json();

    if (data.success) {
      loadJobs();
    } else {
      alert('Грешка при изтриване: ' + (data.message || 'Неизвестна грешка'));
    }
  } catch {
    alert('Не може да се свърже с API.');
  }
}

// ─────────────────────────────────────────────────
// РЕДАКТИРАНЕ — ОТВАРЯНЕ НА МОДАЛА
// ─────────────────────────────────────────────────

async function openEditModal(id) {
  try {
    const res  = await fetch(`${API}/${id}`);
    const data = await res.json();

    if (!data.success) { alert('Обявата не е намерена.'); return; }

    const job = data.data;

    document.getElementById('edit-id').value          = job._id;
    document.getElementById('edit-title').value       = job.title;
    document.getElementById('edit-company').value     = job.company;
    document.getElementById('edit-location').value    = job.location;
    document.getElementById('edit-type').value        = job.type;
    document.getElementById('edit-description').value = job.description;
    document.getElementById('edit-email').value       = job.email;
    document.getElementById('edit-requirements').value =
      job.requirements ? job.requirements.join(', ') : '';
    document.getElementById('edit-salary-min').value  =
      job.salary && job.salary.min != null ? job.salary.min : '';
    document.getElementById('edit-salary-max').value  =
      job.salary && job.salary.max != null ? job.salary.max : '';

    editMessage.textContent = '';
    modalOverlay.classList.remove('hidden');

  } catch {
    alert('Не може да се зареди обявата.');
  }
}

// ─────────────────────────────────────────────────
// РЕДАКТИРАНЕ — ЗАПАЗВАНЕ
// ─────────────────────────────────────────────────

document.getElementById('edit-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const id = document.getElementById('edit-id').value;
  const reqsRaw = document.getElementById('edit-requirements').value;
  const requirements = reqsRaw
    ? reqsRaw.split(',').map(r => r.trim()).filter(Boolean)
    : [];

  const salaryMin = document.getElementById('edit-salary-min').value;
  const salaryMax = document.getElementById('edit-salary-max').value;

  const body = {
    title:       document.getElementById('edit-title').value.trim(),
    company:     document.getElementById('edit-company').value.trim(),
    location:    document.getElementById('edit-location').value.trim(),
    type:        document.getElementById('edit-type').value,
    description: document.getElementById('edit-description').value.trim(),
    email:       document.getElementById('edit-email').value.trim(),
    requirements,
    salary: {
      min:      salaryMin ? Number(salaryMin) : undefined,
      max:      salaryMax ? Number(salaryMax) : undefined,
      currency: 'BGN',
    },
  };

  try {
    const res  = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();

    if (data.success) {
      showMessage(editMessage, '✅ Обявата е обновена!', 'success');
      setTimeout(() => {
        modalOverlay.classList.add('hidden');
        loadJobs();
      }, 1000);
    } else {
      const msg = data.errors ? data.errors.join(', ') : (data.message || 'Грешка при обновяване');
      showMessage(editMessage, '❌ ' + msg, 'error');
    }
  } catch {
    showMessage(editMessage, '❌ Не може да се свърже с API.', 'error');
  }
});

// ─────────────────────────────────────────────────
// МОДАЛ — ЗАТВАРЯНЕ
// ─────────────────────────────────────────────────

document.getElementById('modal-close').addEventListener('click', () => {
  modalOverlay.classList.add('hidden');
});
document.getElementById('modal-cancel').addEventListener('click', () => {
  modalOverlay.classList.add('hidden');
});
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) modalOverlay.classList.add('hidden');
});

// ─────────────────────────────────────────────────
// ТЪРСЕНЕ И ФИЛТРИ
// ─────────────────────────────────────────────────

document.getElementById('btn-filter').addEventListener('click', () => {
  currentPage = 1;
  loadJobs();
});

document.getElementById('btn-reset').addEventListener('click', () => {
  document.getElementById('search').value = '';
  document.getElementById('filter-location').value = '';
  document.getElementById('filter-type').value = '';
  document.getElementById('filter-min-salary').value = '';
  document.getElementById('filter-max-salary').value = '';
  currentPage = 1;
  loadJobs();
});

// Enter в search полето прилага търсенето
document.getElementById('search').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    currentPage = 1;
    loadJobs();
  }
});

// ─────────────────────────────────────────────────
// PAGINATION
// ─────────────────────────────────────────────────

btnPrev.addEventListener('click', () => {
  if (currentPage > 1) { currentPage--; loadJobs(); }
});

btnNext.addEventListener('click', () => {
  currentPage++;
  loadJobs();
});

// ─────────────────────────────────────────────────
// НАЧАЛНО ЗАРЕЖДАНЕ
// ─────────────────────────────────────────────────

loadJobs();
