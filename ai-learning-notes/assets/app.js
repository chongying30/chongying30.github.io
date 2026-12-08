/* 《人工智能应用》学习笔记 · 交互脚本 */
(function () {
  const root = document.documentElement;
  try {
    const saved = localStorage.getItem('theme');
    if (saved) root.dataset.theme = saved;
  } catch (e) {}

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      if (next === 'dark') root.dataset.theme = 'dark';
      else delete root.dataset.theme;
      try { localStorage.setItem('theme', next); } catch (e) {}
      btn.textContent = next === 'dark' ? '☾ 深色' : '☀ 浅色';
    });
  });

  // 阅读进度
  const bar = document.querySelector('[data-progress]');
  if (bar) {
    const update = () => {
      const h = document.documentElement;
      const total = h.scrollHeight - h.clientHeight;
      bar.style.width = (total > 0 ? (h.scrollTop / total) * 100 : 0) + '%';
    };
    addEventListener('scroll', update, { passive: true });
    update();
  }

  // 目录高亮
  const tocLinks = [...document.querySelectorAll('.toc a')];
  if (tocLinks.length) {
    const headings = tocLinks
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);
    if ('IntersectionObserver' in window && headings.length) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            tocLinks.forEach((l) =>
              l.classList.toggle('active', l.getAttribute('href') === '#' + entry.target.id)
            );
          });
        },
        { rootMargin: '-15% 0px -70% 0px' }
      );
      headings.forEach((h) => io.observe(h));
    }
  }

  // 全文检索
  const input = document.querySelector('[data-search]');
  if (!input) return;

  const grid = document.querySelector('[data-grid]');
  const results = document.querySelector('[data-results]');
  const meta = document.querySelector('[data-search-meta]');
  const empty = document.querySelector('[data-empty]');
  let index = [];

  const renderDefault = () => {
    results.innerHTML = '';
    results.hidden = true;
    grid.hidden = false;
    empty.hidden = true;
    meta.textContent = '7 个章节 · 支持标题、关键词与正文检索';
  };

  const snippet = (text, q) => {
    const pos = text.toLowerCase().indexOf(q);
    if (pos < 0) return text.slice(0, 80) + '…';
    const start = Math.max(0, pos - 46);
    const end = Math.min(text.length, pos + q.length + 70);
    const raw = (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
    return raw.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
      .replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), (m) => '<mark>' + m + '</mark>');
  };

  const search = (q) => {
    const query = q.trim().toLowerCase();
    if (!query) return renderDefault();
    const hits = index.filter((item) => {
      const hay = (item.title + ' ' + item.keywords + ' ' + item.text).toLowerCase();
      return hay.includes(query);
    });
    grid.hidden = true;
    results.hidden = false;
    empty.hidden = hits.length > 0;
    meta.textContent = '找到 ' + hits.length + ' 个章节';
    results.innerHTML = hits
      .map(
        (item) =>
          '<a class="result" href="' + item.url + '"><h3>' + item.title + '</h3><p>' +
          snippet(item.text, query) + '</p></a>'
      )
      .join('');
  };

  fetch('assets/search-index.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('no index'))))
    .then((data) => { index = data; })
    .catch(() => { index = window.__AI_NOTES_INDEX__ || []; })
    .finally(() => {
      renderDefault();
      const params = new URLSearchParams(location.search);
      if (params.get('q')) {
        input.value = params.get('q');
        search(input.value);
      }
    });

  input.addEventListener('input', () => search(input.value));
})();
