(() => {
  const dialog = document.querySelector('#product-dialog');
  const panel = document.createElement('section');
  panel.className = 'arc-details';
  panel.innerHTML = '<h3>ARC Raiders Serenity Cheat</h3><iframe title="ARC Raiders product video" src="https://player.vimeo.com/video/1143359287?title=0&byline=0&portrait=0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px"></iframe><p><strong>Status:</strong> Testing</p><div class="arc-specs"><div><span>Operating system</span><strong>Windows 10 &amp; 11</strong></div><div><span>Processor</span><strong>Intel &amp; AMD</strong></div><div><span>Built-in spoofer</span><strong>No</strong></div><div><span>Game client</span><strong>Steam, Xbox</strong></div><div><span>USB required</span><strong>No</strong></div><div><span>Window mode</span><strong>Windowless and frameless</strong></div></div><fieldset class="arc-licenses"><legend>Choose a license</legend><label><input type="radio" name="arc-license" value="4.00" checked><span>1 day <strong>$4.00</strong></span></label><label><input type="radio" name="arc-license" value="20.00"><span>7 days <strong>$20.00</strong></span></label><label><input type="radio" name="arc-license" value="40.00"><span>30 days <strong>$40.00</strong></span></label></fieldset><p id="arc-selection" aria-live="polite">1 day selected · $4.00</p><p><strong>Features:</strong> Aim controls, player visuals, radar, world and loot overlays, and configuration profiles.</p><div style="display:flex;gap:8px;flex-wrap:wrap" id="arc-gallery"></div>';
  dialog.querySelector('#dialog-summary').after(panel);
  const gallery = panel.querySelector('#arc-gallery');
  const screenshotNumbers = [1, 2, 3, 4, 5, 6, 7, 11, 12, 13];
  for (const i of screenshotNumbers) {
    const button = document.createElement('button');
    button.type = 'button';
    button.style.cssText = 'width:80px;height:54px;padding:0;overflow:hidden;border:1px solid #694ba0;border-radius:6px;background:#17121f;cursor:pointer';
    const img = document.createElement('img');
    img.src = 'https://bucket.cheatvault.net/products/arc-raiders-serenity-cheat/' + i + '.png';
    img.alt = 'ARC Raiders screenshot ' + i;
    img.style.cssText = 'width:100%;height:100%;object-fit:cover';
    button.append(img);
    button.addEventListener('click', () => {
      const viewer = document.querySelector('#gallery-viewer');
      const image = document.querySelector('#gallery-image');
      let index = i;
      function show() { image.src = 'https://bucket.cheatvault.net/products/arc-raiders-serenity-cheat/' + index + '.png'; image.alt = 'ARC Raiders screenshot ' + index; document.querySelector('#gallery-count').textContent = index + ' / 13'; }
      // Use the site's gallery controller so its arrow and keyboard handlers remain consistent.
      if (typeof galleryItems !== 'undefined') {
        galleryItems = screenshotNumbers.map(number => ['https://bucket.cheatvault.net/products/arc-raiders-serenity-cheat/' + number + '.png', 'ARC Raiders screenshot ' + number]);
        galleryOpener = button;
        showGallery(screenshotNumbers.indexOf(i));
        viewer.hidden = false;
        viewer.querySelector('.gallery-close').focus();
      }
    });
    gallery.append(button);
  }
  document.querySelectorAll('[data-open-product]').forEach(button => button.addEventListener('click', () => {
    panel.hidden = button.closest('.product-card').dataset.game !== 'arc raiders';
  }));
  panel.addEventListener('change', event => {
    if (event.target.name !== 'arc-license') return;
    const duration = event.target.closest('label').innerText.trim().split(' $')[0];
    panel.querySelector('#arc-selection').textContent = duration + ' selected · $' + event.target.value;
  });
  panel.hidden = true;
})();
