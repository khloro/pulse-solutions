const products = [
  { name: 'ARC Raiders Serenity Cheat', category: 'ARC Raiders', image: 'images/arc-raiders-pulse-v2.png', status: 'Testing' },
  { name: 'Serenity Lite', category: 'Rainbow Six Siege', image: 'images/rainbow-six-pulse.png' },
  { name: 'Serenity Cheat', category: 'Rainbow Six Siege', image: 'images/rainbow-six-pulse.png' },
  { name: 'Unlock All', category: 'Rainbow Six Siege', image: 'images/rainbow-six-pulse.png' },
  { name: 'Leonida Online VI', category: 'Coming soon', image: 'images/6m-pulse.png', status: 'Coming soon' },
  { name: 'HWID Spoofer', category: 'HWID', image: 'images/hwid-pulse.png' },
  { name: 'Rob Run Cheats', category: 'Rob Run', image: 'images/rob-run-pulse.png' },
  { name: 'Rust Internal', category: 'Rust', image: 'images/rust-pulse.png' },
  { name: 'Disconnect Cheat', category: 'Rust External', image: 'images/rust-pulse.png' },
  { name: 'Fortnite External', category: 'Fortnite', image: 'images/fortnite-pulse-matched.png' }
];
document.querySelector('#product-count').textContent = products.length + ' products';
const rows = document.querySelector('#product-rows');
for (const product of products) {
  const row = document.createElement('article');
  row.className = 'product-row';
  const identity = document.createElement('div'); identity.className = 'product';
  const img = document.createElement('img'); img.src = product.image; img.alt = ''; img.loading = 'lazy';
  const label = document.createElement('div'); const title = document.createElement('h3'); title.textContent = product.name;
  const category = document.createElement('p'); category.textContent = product.category; label.append(title, category); identity.append(img, label);
  const status = document.createElement('span'); status.className = product.status ? 'status' : 'status status-undetected'; status.textContent = product.status || 'Undetected';
  const link = document.createElement('a'); link.className = 'details'; link.href = 'index.html#catalog'; link.textContent = 'View catalog ↗';
  row.append(identity, status, link); rows.append(row);
}
const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(tab) { for (const item of tabs) { const selected = item === tab; item.setAttribute('aria-selected', String(selected)); item.tabIndex = selected ? 0 : -1; document.getElementById(item.getAttribute('aria-controls')).hidden = !selected; } }
for (const tab of tabs) { tab.addEventListener('click', () => selectTab(tab)); tab.addEventListener('keydown', event => { if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); const next = tabs[(tabs.indexOf(tab) + 1) % tabs.length]; selectTab(next); next.focus(); } }); }
