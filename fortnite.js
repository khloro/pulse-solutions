(() => {
  const card = document.querySelector('.product-card[data-game="fortnite"]');
  const dialog = document.querySelector('#product-dialog');
  if (!card || !dialog) return;
  card.dataset.name = 'Fortnite Disconnect Cheat';
  card.dataset.price = '$7.99';
  card.dataset.summary = 'Configurable aim, player visuals, radar and item overlays for Fortnite.';
  card.querySelector('h3').textContent = 'Fortnite Disconnect Cheat';
  card.querySelector('.price b').textContent = '$7.99';

  const panel = document.createElement('section');
  panel.className = 'fortnite-details';
  panel.hidden = true;
  panel.innerHTML = `
    <div class="product-video"><iframe title="Fortnite Disconnect product video" data-src="https://player.vimeo.com/video/1231801395?title=0&amp;byline=0&amp;portrait=0&amp;loop=1" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>
    <div class="fortnite-gallery" aria-label="Fortnite product screenshots">
      <button type="button" aria-label="Show screenshot 1"><img src="https://bucket.cheatvault.net/products/fortnite-disconnect-cheat/1r.png" alt="Fortnite product screenshot 1" loading="lazy"></button>
      <button type="button" aria-label="Show screenshot 2"><img src="https://bucket.cheatvault.net/products/fortnite-disconnect-cheat/2r.png" alt="Fortnite product screenshot 2" loading="lazy"></button>
      <button type="button" aria-label="Show screenshot 3"><img src="https://bucket.cheatvault.net/products/fortnite-disconnect-cheat/3rr.jpg" alt="Fortnite product screenshot 3" loading="lazy"></button>
      <button type="button" aria-label="Show screenshot 4"><img src="https://bucket.cheatvault.net/products/fortnite-disconnect-cheat/4r.png" alt="Fortnite product screenshot 4" loading="lazy"></button>
    </div>
    <fieldset class="duration-list"><legend class="duration-title">Choose a duration</legend>
      <label class="duration-option"><input type="radio" name="fortnite-duration" value="7.99" checked><span>1 day</span><b>$7.99</b></label>
      <label class="duration-option"><input type="radio" name="fortnite-duration" value="15.99"><span>3 days</span><b>$15.99</b></label>
      <label class="duration-option"><input type="radio" name="fortnite-duration" value="29.99"><span>7 days</span><b>$29.99</b></label>
      <label class="duration-option"><input type="radio" name="fortnite-duration" value="59.99"><span>30 days</span><b>$59.99</b></label>
      <label class="duration-option"><input type="radio" name="fortnite-duration" value="299.00"><span>Lifetime · open a ticket</span><b>$299.00</b></label>
      <div class="duration-selection">1 day selected · $7.99</div>
    </fieldset>
    <div class="info-box"><h3>Requirements</h3><div class="requirements-grid">
      <div class="requirement"><span>Operating system</span>Windows 10 &amp; 11</div><div class="requirement"><span>Processor</span>Intel &amp; AMD</div><div class="requirement"><span>Game client</span>Epic Games</div><div class="requirement"><span>USB required</span>No</div><div class="requirement"><span>Window mode</span>All</div><div class="requirement"><span>Built-in spoofer</span>No</div>
    </div></div>
    <div class="info-box"><h3>Features</h3>
      <details><summary>Aim and targeting</summary><p>Weapon profiles, selectable target points, aim and trigger keys, prediction, smoothing, distance and FOV controls, visibility checks, and team and wounded-player filters.</p></details>
      <details><summary>Player visuals and radar</summary><p>Boxes, skeletons, snaplines, team IDs, kills, NPCs, held weapons, distance, customizable colors, and configurable radar.</p></details>
      <details><summary>Item ESP</summary><p>Item names, amounts, distance, rarity and color, with filters for materials and item rarity.</p></details>
      <details><summary>Other options</summary><p>Battle mode, saved configurations and VSync controls.</p></details>
    </div>`;
  dialog.querySelector('.dialog-price').after(panel);
  card.querySelector('[data-open-product]').addEventListener('click', () => {
    panel.hidden = false;
    panel.querySelector('iframe').src = panel.querySelector('iframe').dataset.src;
  });
  document.querySelectorAll('.product-card:not([data-game="fortnite"]) [data-open-product]').forEach(button => button.addEventListener('click', () => { panel.hidden = true; panel.querySelector('iframe').removeAttribute('src'); }));
  dialog.addEventListener('close', () => { panel.querySelector('iframe').removeAttribute('src'); panel.hidden = true; });
  panel.addEventListener('change', event => {
    if (event.target.name !== 'fortnite-duration') return;
    const label = event.target.closest('label').querySelector('span').textContent;
    panel.querySelector('.duration-selection').textContent = `${label} selected · $${event.target.value}`;
  });
  panel.querySelectorAll('.fortnite-gallery button').forEach(button => button.addEventListener('click', () => {
    const gallery = button.closest('.fortnite-gallery');
    openSharedGallery(gallery, [...gallery.querySelectorAll('button')].indexOf(button), button);
  }));
})();
