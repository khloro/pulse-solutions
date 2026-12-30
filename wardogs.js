(() => {
  const dialog = document.querySelector('#product-dialog');
  const panel = document.createElement('section');
  panel.className = 'info-box wardogs-info';
  panel.hidden = true;
  panel.innerHTML = `
    <h3>Wardogs External</h3>
    <div class="siege-gallery" aria-label="Wardogs screenshots"></div>
    <fieldset class="duration-list"><legend class="duration-title">Choose a duration</legend>
      <label class="duration-option"><input type="radio" name="wardogs-duration" value="4.99" checked><span>1 day</span><b>$4.99</b></label>
      <label class="duration-option"><input type="radio" name="wardogs-duration" value="9.99"><span>3 days</span><b>$9.99</b></label>
      <label class="duration-option"><input type="radio" name="wardogs-duration" value="17.99"><span>7 days</span><b>$17.99</b></label>
      <label class="duration-option"><input type="radio" name="wardogs-duration" value="34.99"><span>30 days</span><b>$34.99</b></label>
      <label class="duration-option"><input type="radio" name="wardogs-duration" value="129.99"><span>Lifetime</span><b>$129.99</b></label>
      <div class="duration-selection" aria-live="polite">1 day selected · $4.99</div>
    </fieldset>
    <h3>Requirements</h3><p>Windows 10 or 11 · Intel or AMD · No USB or BIOS setup required · Streamproof</p>
    <h3>Features</h3>
    <details><summary>Aim and targeting</summary><p>Normal and silent aim, prediction, visibility checks, target lock, selectable hitboxes, smoothing, FOV, and distance controls.</p></details>
    <details><summary>Player visuals</summary><p>Player names, boxes, skeletons, distance, and health bars with configurable styles.</p></details>
    <details><summary>Weapon and camera controls</summary><p>Recoil adjustment, zoom, and a configurable free camera.</p></details>
    <p>Contact Pulse support for purchase availability.</p>`;
  dialog.querySelector('.dialog-note').before(panel);
  const gallery = panel.querySelector('.siege-gallery');
  const images = [
    'https://disconnectcheats.com/uploads/monthly_2026_10/Wardogs4.jpg.4731f872ba5a9c8608498be9fb3b1267.jpg',
    'https://disconnectcheats.com/uploads/monthly_2026_10/Wardogs3.jpg.3f5c1e62eeb6ab1f4690fc2f55fb9857.jpg',
    'https://disconnectcheats.com/uploads/monthly_2026_10/Wardogs2.jpg.2cb6636395760c3603acd6a121208a4f.jpg'
  ];
  images.forEach((src, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gallery-thumb';
    button.setAttribute('aria-label', 'Enlarge Wardogs screenshot ' + (index + 1));
    const image = document.createElement('img');
    image.src = src;
    image.alt = 'Wardogs screenshot ' + (index + 1);
    image.loading = 'lazy';
    button.append(image);
    button.addEventListener('click', () => openSharedGallery(gallery, index, button));
    gallery.append(button);
  });
  panel.addEventListener('change', event => {
    if (event.target.name !== 'wardogs-duration') return;
    const duration = event.target.closest('label').querySelector('span').textContent;
    panel.querySelector('.duration-selection').textContent = duration + ' selected · $' + event.target.value;
  });
  document.querySelectorAll('.product-card [data-open-product]').forEach(button => {
    button.addEventListener('click', () => {
      panel.hidden = button.closest('.product-card').dataset.game !== 'wardogs';
    });
  });
})();
