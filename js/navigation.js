/* ============================================================
   NAVIGATION.JS — Theme Toggle + Navigation Helpers
   ============================================================ */

// --- Theme ---
function toggleTheme() {
  const root = document.documentElement;
  const currentTheme = root.getAttribute('data-theme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);

  const themeIcon = document.getElementById('theme-icon');
  if (themeIcon) {
    themeIcon.setAttribute('data-lucide', newTheme === 'dark' ? 'sun' : 'moon');
    lucide.createIcons();
  }
}

function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  const themeIcon = document.getElementById('theme-icon');
  if (themeIcon) {
    themeIcon.setAttribute('data-lucide', savedTheme === 'dark' ? 'sun' : 'moon');
  }
}

// --- Nav Active State ---
function setActiveNav(page) {
  document.querySelectorAll('.nav-link').forEach(el => {
    el.classList.remove('active');
  });
  const activeEl = document.getElementById('nav-' + page);
  if (activeEl) activeEl.classList.add('active');
}

// --- Page Navigation Helper ---
function navigateTo(page) {
  const pageMap = {
    'browse': 'index.html',
    'admin': 'admin.html',
    'analytics': 'analytics.html',
    'practice': 'practice.html',
    'solution': 'solution.html'
  };
  window.location.href = pageMap[page] || 'index.html';
}
