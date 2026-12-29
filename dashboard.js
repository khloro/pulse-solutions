(() => {
  const views = [...document.querySelectorAll('[data-view]')];
  const nav = [...document.querySelectorAll('[data-panel]')];
  function show(name) {
    if (!views.some(view => view.dataset.view === name)) name = 'overview';
    views.forEach(view => { view.hidden = view.dataset.view !== name; });
    nav.forEach(item => {
      const selected = item.dataset.panel === name;
      item.classList.toggle('active', selected);
      if (selected) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
    });
    document.querySelector('#breadcrumb').textContent = name.toUpperCase();
    history.replaceState(null, '', '#' + name);
  }
  nav.forEach(item => item.addEventListener('click', () => show(item.dataset.panel)));
  document.querySelectorAll('[data-go]').forEach(item => item.addEventListener('click', () => show(item.dataset.go)));
  document.querySelector('#year').textContent = new Date().getFullYear();
  show(location.hash.slice(1) || 'overview');
})();
