(() => {
  const card = document.querySelector('.product-card[data-game="rob run"]');
  const dialog = document.querySelector('#product-dialog');
  if (!card || !dialog) return;

  const section = document.createElement('section');
  section.className = 'info-box';
  section.hidden = true;
  section.innerHTML = '<h3>Product screenshots</h3><div class="siege-gallery"></div><h3>Compatibility</h3><p>Windows 10 and 11 · Intel and AMD · Steam · No built-in spoofer · No USB or BIOS setup required · All window modes · Streamproof</p>';
  dialog.querySelector('#rob-info').before(section);
  const gallery = section.querySelector('.siege-gallery');
  for (let index = 1; index <= 4; index++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gallery-thumb';
    button.setAttribute('aria-label', 'Enlarge Rob Run screenshot ' + index);
    const image = document.createElement('img');
    image.src = 'https://bucket.cheatvault.net/products/rob-run-disconnect-external-cheat/' + index + '.jpg';
    image.alt = 'Rob Run screenshot ' + index;
    image.loading = 'lazy';
    button.append(image);
    button.addEventListener('click', () => openSharedGallery(gallery, index - 1, button));
    gallery.append(button);
  }
  document.querySelectorAll('.product-card [data-open-product]').forEach(button => {
    button.addEventListener('click', () => {
      section.hidden = button.closest('.product-card') !== card;
    });
  });
})();
