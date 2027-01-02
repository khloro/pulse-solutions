(() => {
  const dialog = document.querySelector('#product-dialog');
  if (!dialog) return;
  const panel = document.createElement('section');
  panel.className = 'info-box leonida-info';
  panel.hidden = true;
  panel.innerHTML = `
    <h3>Leonida Online VI</h3>
    <fieldset class="duration-list"><legend class="duration-title">Choose a duration</legend>
      <label class="duration-option"><input type="radio" name="leonida-duration" value="5.00" checked><span>7 days</span><b>$5.00</b></label>
      <label class="duration-option"><input type="radio" name="leonida-duration" value="15.00"><span>30 days</span><b>$15.00</b></label>
      <div class="duration-selection" aria-live="polite">7 days selected &middot; $5.00</div>
    </fieldset>
    <h3>Requirements</h3><p>Windows 10 or 11 &middot; Intel or AMD &middot; Your own copy of Grand Theft Auto VI on the PC (not included) &middot; Download and run Pulse Setup after purchase</p>
    <p><a href="install.html" target="_blank" rel="noopener" style="color:#c3adff">Read the install guide &#8599;</a></p>
    <h3>Features</h3>
    <details><summary>In-game overlay</summary><p>Player and world overlays with configurable options.</p></details>
    <details><summary>Configuration</summary><p>Adjustable settings and saved profiles.</p></details>
    <p>Your license is HWID-locked on first use. Contact Pulse support if you need a hand.</p>`;
  dialog.querySelector('.dialog-note').before(panel);
  panel.addEventListener('change', event => {
    if (event.target.name !== 'leonida-duration') return;
    const duration = event.target.closest('label').querySelector('span').textContent;
    panel.querySelector('.duration-selection').textContent = duration + ' selected \u00b7 $' + event.target.value;
  });
  document.querySelectorAll('.product-card [data-open-product]').forEach(button => {
    button.addEventListener('click', () => {
      panel.hidden = button.closest('.product-card').dataset.game !== '6m';
    });
  });
})();
