/* Pulse Solutions — on-site checkout.
   Adds an email + payment-method panel to the product dialog and sends the order
   to /api/create-payment, which returns a hosted payment URL (NOWPayments for
   crypto, Stripe for card/PayPal). Keys are delivered by the webhook after payment. */
(() => {
  const dialog = document.querySelector('#product-dialog');
  if (!dialog) return;

  const DISCORD = 'https://discord.com/channels/1076746383421358140/1512689339942047834';

  // Maps a product card's data-name to its catalog prefix and the duration
  // radio group that belongs to it. Prefix + duration => product_id in the API.
  const PRODUCTS = {
    'ARC Raiders Serenity Cheat':   { prefix: 'arc',          radio: 'arc-license' },
    'Serenity Cheat':               { prefix: 'serenity',     radio: 'serenity-duration' },
    'Serenity Lite':                { prefix: 'serlite',      radio: 'lite-duration' },
    'Rainbow Six Siege Unlock All': { prefix: 'r6unlock',     radio: 'r6-duration' },
    'ROB RUN External':               { prefix: 'robrun',       radio: 'duration' },
    'Rust Internal':                { prefix: 'rustinternal', radio: 'rust-duration' },
    'Rust External':             { prefix: 'disconnect',   radio: 'external-duration' },
    'Fortnite External':    { prefix: 'fortnite',     radio: 'fortnite-duration' },
    'HWID Spoofer':                 { prefix: 'hwid',         radio: 'hwid-duration' },
    'Wardogs External':             { prefix: 'wardogs',      radio: 'wardogs-duration' },
    'Leonida Online VI':            { prefix: 'sixm',         radio: 'leonida-duration' },
  };

  // Turn a duration label ("1 day", "30 Days", "Lifetime", "1 year", "1 day $4.00")
  // into the catalog duration key. Multi-digit values are checked before single ones.
  function durationKey(text) {
    const t = String(text).toLowerCase();
    if (t.includes('lifetime')) return 'lifetime';
    if (t.includes('year')) return '1year';
    if (t.includes('90')) return '90day';
    if (t.includes('15')) return '15day';
    if (t.includes('30')) return '30day';
    if (t.includes('7')) return '7day';
    if (t.includes('3')) return '3day';
    return '1day';
  }

  const style = document.createElement('style');
  style.textContent = `
    .checkout-box{margin:22px 0 4px;padding:18px;border:1px solid rgba(169,154,255,.3);border-radius:12px;background:rgba(169,154,255,.06)}
    .checkout-box[hidden]{display:none}
    .checkout-box h3{margin:0 0 4px;font:600 15px var(--display,'Space Grotesk',sans-serif);color:#f7f5ff}
    .checkout-box .checkout-hint{margin:0 0 12px;color:#a3a0b4;font-size:11px}
    .checkout-box input{width:100%;box-sizing:border-box;padding:12px 13px;border:1px solid rgba(255,255,255,.14);border-radius:8px;background:#1b1a24;color:#f7f5ff;font:inherit;font-size:14px}
    .checkout-box input:focus{outline:2px solid #a99aff;outline-offset:1px}
    .checkout-msg{min-height:16px;margin:10px 0 0;font-size:12px;color:#ff9b9b}
    .checkout-msg.ok{color:#8ee6a8}
    .checkout-actions{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:12px}
    .checkout-actions .button{min-height:46px;padding:0 10px;font-size:12px;cursor:pointer}
    .checkout-actions .button[disabled]{opacity:.55;cursor:default;transform:none}
    .checkout-terms{margin:12px 0 0;color:#807c8e;font-size:10px}
    @media(max-width:460px){.checkout-actions{grid-template-columns:1fr}}
  `;
  document.head.append(style);

  const box = document.createElement('div');
  box.className = 'checkout-box';
  box.id = 'checkout-box';
  box.hidden = true;
  box.innerHTML = `
    <h3>Buy your key</h3>
    <p class="checkout-hint">Choose a duration above, enter your email, and pay. Your HWID-locked license is emailed instantly after payment clears.</p>
    <label for="checkout-email" style="display:block;color:#a3a0b4;font-size:11px;margin:0 0 6px">Email for delivery</label>
    <input id="checkout-email" type="email" inputmode="email" autocomplete="email" placeholder="you@email.com" aria-label="Email for delivery">
    <label for="checkout-coupon" style="display:block;color:#a3a0b4;font-size:11px;margin:12px 0 6px">Coupon code (optional)</label>
    <input id="checkout-coupon" type="text" autocomplete="off" placeholder="Enter code" aria-label="Coupon code" style="text-transform:uppercase">
    <div class="checkout-actions">
      <button type="button" class="button button-primary" data-pay="crypto">Pay with Crypto</button>
      <button type="button" class="button button-quiet" data-pay="card">Card</button>
      <button type="button" class="button button-quiet" data-pay="paypal">PayPal</button>
    </div>
    <p class="checkout-msg" id="checkout-msg" role="status" aria-live="polite"></p>
    <p class="checkout-terms">All sales are final. No refunds. By purchasing you agree your key is HWID-locked on first use.</p>`;

  const note = dialog.querySelector('.dialog-note');
  if (note) note.before(box); else dialog.querySelector('.dialog-inner').append(box);

  const email = box.querySelector('#checkout-email');
  const couponInput = box.querySelector('#checkout-coupon');
  const msg = box.querySelector('#checkout-msg');
  const buttons = [...box.querySelectorAll('[data-pay]')];
  let current = null;

  const show = (text, ok) => { msg.textContent = text; msg.classList.toggle('ok', !!ok); };
  const setBusy = (busy) => buttons.forEach(b => { b.disabled = busy; });

  // Track which product the dialog is showing, and whether it is purchasable.
  document.querySelectorAll('.product-card [data-open-product]').forEach(trigger => {
    trigger.addEventListener('click', () => {
      const card = trigger.closest('.product-card');
      const name = card && card.dataset.name;
      const price = card && card.dataset.price;
      current = PRODUCTS[name] || null;
      const purchasable = current && !/coming soon/i.test(price || '');
      box.hidden = !purchasable;
      show('');
      email.value = email.value || '';
    });
  });

  async function pay(method) {
    if (!current) return;
    const address = email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) { show('Enter a valid email so we can send your key.'); email.focus(); return; }
    const checked = document.querySelector(`input[name="${current.radio}"]:checked`);
    if (!checked) { show('Pick a duration first.'); return; }
    const labelText = (checked.closest('label').querySelector('span') || {}).textContent || '';
    if (/ticket/i.test(labelText)) { window.location.href = DISCORD; return; }
    const productId = `${current.prefix}-${durationKey(labelText)}`;

    setBusy(true);
    show('Starting secure checkout…', true);
    try {
      const resp = await fetch('/api/create-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId, email: address, payment_method: method, coupon: (couponInput.value || '').trim() || undefined }),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data.url) { window.location.href = data.url; return; }
      show(data.error || 'Could not start checkout. Please try again or contact support.');
    } catch (err) {
      show('Network error. Please check your connection and try again.');
    }
    setBusy(false);
  }

  buttons.forEach(b => b.addEventListener('click', () => pay(b.dataset.pay)));
})();
