(() => {
  'use strict';
  const PAGE_SIZE = 12;
  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const state = { all: [], filtered: [], page: 1, query: '', category: '', letter: '' };
  const el = {
    searchForm: document.querySelector('#search-form'),
    search: document.querySelector('#search-input'),
    category: document.querySelector('#category-select'),
    reset: document.querySelector('#reset-button'),
    alphabet: document.querySelector('#alphabet-filter'),
    summary: document.querySelector('#results-summary'),
    context: document.querySelector('#results-context'),
    grid: document.querySelector('#terms-grid'),
    pagination: document.querySelector('#pagination'),
    loading: document.querySelector('#loading-state'),
    error: document.querySelector('#error-state'),
    empty: document.querySelector('#empty-state'),
    termCount: document.querySelector('#term-count'),
    categoryCount: document.querySelector('#category-count')
  };

  function normalize(value) {
    return String(value ?? '')
      .normalize('NFKC')
      .toLocaleLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }

  function makeButton(label, className, onClick, options = {}) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = label;
    if (options.label) button.setAttribute('aria-label', options.label);
    if (options.current) button.setAttribute('aria-current', 'page');
    if (options.disabled) button.disabled = true;
    button.addEventListener('click', onClick);
    return button;
  }

  function buildFilters(data) {
    const categories = data.dataset?.categories ?? [];
    const counts = new Map();
    data.terms.forEach(term => counts.set(term.category?.id, (counts.get(term.category?.id) ?? 0) + 1));
    categories
      .filter(category => counts.has(category.id))
      .sort((a, b) => a.label_ar.localeCompare(b.label_ar, 'ar'))
      .forEach(category => {
        const option = document.createElement('option');
        option.value = category.id;
        option.textContent = `${category.label_ar} (${counts.get(category.id)})`;
        el.category.append(option);
      });
    el.alphabet.append(makeButton('الكل', 'letter-button is-active', () => setLetter(''), { label: 'إظهار كل الحروف' }));
    ALPHABET.forEach(letter => el.alphabet.append(makeButton(letter, 'letter-button', () => setLetter(letter), { label: `مصطلحات تبدأ بحرف ${letter}` })));
    el.termCount.textContent = String(data.terms.length);
    el.categoryCount.textContent = String(counts.size);
  }

  function searchableText(term) {
    return normalize([
      term.term_ar, term.term_en, term.definition_ar,
      term.category?.label_ar, ...(term.tags ?? [])
    ].join(' '));
  }

  function applyFilters() {
    const query = normalize(state.query);
    state.filtered = state.all.filter(term => {
      const matchesQuery = !query || searchableText(term).includes(query);
      const matchesCategory = !state.category || term.category?.id === state.category;
      const firstLetter = String(term.term_en ?? '').trim().charAt(0).toLocaleUpperCase();
      const matchesLetter = !state.letter || firstLetter === state.letter;
      return matchesQuery && matchesCategory && matchesLetter;
    });
    const lastPage = Math.max(1, Math.ceil(state.filtered.length / PAGE_SIZE));
    state.page = Math.min(state.page, lastPage);
    render();
  }

  function setLetter(letter) {
    state.letter = letter;
    state.page = 1;
    el.alphabet.querySelectorAll('.letter-button').forEach(button => {
      const active = (letter ? button.textContent === letter : button.textContent === 'الكل');
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-pressed', 'true');
      else button.removeAttribute('aria-pressed');
    });
    applyFilters();
  }

  function createCard(term) {
    const article = document.createElement('article');
    article.className = 'term-card';
    const top = document.createElement('div');
    top.className = 'term-card-top';
    const headingWrap = document.createElement('div');
    const heading = document.createElement('h3');
    heading.className = 'term-title';
    heading.textContent = term.term_ar;
    const english = document.createElement('span');
    english.className = 'term-english';
    english.dir = 'ltr';
    english.lang = 'en';
    english.textContent = term.term_en;
    headingWrap.append(heading, english);
    const badge = document.createElement('span');
    badge.className = 'category-badge';
    badge.textContent = term.category?.label_ar ?? 'غير مصنف';
    top.append(headingWrap, badge);
    const definition = document.createElement('p');
    definition.className = 'term-definition';
    definition.textContent = term.definition_ar;
    article.append(top, definition);

    const meta = document.createElement('div');
    meta.className = 'term-meta';
    if (term.review?.english_name?.status === 'machine_suggested_review_required') {
      const chip = document.createElement('span');
      chip.className = 'meta-chip review';
      chip.textContent = 'المقابل الإنجليزي قيد المراجعة';
      meta.append(chip);
    }
    if (term.review?.duplicate === 'possible_duplicate_review_required') {
      const chip = document.createElement('span');
      chip.className = 'meta-chip';
      chip.textContent = 'تكرار محتمل من المصدر القديم';
      meta.append(chip);
    }
    if (meta.childElementCount) article.append(meta);
    return article;
  }

  function renderPagination() {
    el.pagination.replaceChildren();
    const pages = Math.ceil(state.filtered.length / PAGE_SIZE);
    if (pages <= 1) return;
    el.pagination.append(makeButton('السابق', 'page-button', () => changePage(state.page - 1), { disabled: state.page <= 1, label: 'الصفحة السابقة' }));
    const start = Math.max(1, Math.min(state.page - 2, pages - 4));
    const end = Math.min(pages, start + 4);
    for (let page = start; page <= end; page++) {
      el.pagination.append(makeButton(String(page), `page-button${page === state.page ? ' is-current' : ''}`, () => changePage(page), { current: page === state.page, label: `الصفحة ${page}` }));
    }
    el.pagination.append(makeButton('التالي', 'page-button', () => changePage(state.page + 1), { disabled: state.page >= pages, label: 'الصفحة التالية' }));
  }

  function changePage(page) {
    const pages = Math.ceil(state.filtered.length / PAGE_SIZE);
    if (page < 1 || page > pages) return;
    state.page = page;
    render();
    document.querySelector('#dictionary-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function render() {
    const total = state.filtered.length;
    const pages = Math.ceil(total / PAGE_SIZE);
    const from = total ? (state.page - 1) * PAGE_SIZE : 0;
    const shown = state.filtered.slice(from, from + PAGE_SIZE);
    el.grid.replaceChildren(...shown.map(createCard));
    el.empty.hidden = total !== 0;
    el.summary.textContent = total
      ? `عرض ${from + 1}–${Math.min(from + PAGE_SIZE, total)} من ${total} مصطلحاً`
      : 'لا توجد نتائج';
    const active = [];
    if (state.category) active.push(el.category.options[el.category.selectedIndex]?.textContent ?? 'تصنيف محدد');
    if (state.letter) active.push(`الحرف ${state.letter}`);
    if (state.query.trim()) active.push(`بحث: «${state.query.trim()}»`);
    el.context.textContent = active.join(' · ');
    renderPagination();
  }

  function resetFilters() {
    state.query = '';
    state.category = '';
    state.letter = '';
    state.page = 1;
    el.search.value = '';
    el.category.value = '';
    setLetter('');
  }

  async function start() {
    try {
      const response = await fetch('./data/terms.json', { cache: 'no-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data.terms) || !data.dataset) throw new Error('Invalid glossary data');
      state.all = data.terms;
      state.filtered = data.terms;
      buildFilters(data);
      el.loading.hidden = true;
      applyFilters();
    } catch (error) {
      console.error('Glossary data load failed:', error);
      el.loading.hidden = true;
      el.error.hidden = false;
      el.summary.textContent = 'لم يتم تحميل المصطلحات';
    }
  }

  el.searchForm.addEventListener('submit', event => event.preventDefault());
  el.search.addEventListener('input', () => { state.query = el.search.value; state.page = 1; applyFilters(); });
  el.category.addEventListener('change', () => { state.category = el.category.value; state.page = 1; applyFilters(); });
  el.reset.addEventListener('click', resetFilters);
  start();
})();
