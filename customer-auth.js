(async () => {
  const config = window.PULSE_CUSTOMER_CONFIG;
  if (!config?.url || !config?.publishableKey || !window.supabase?.createClient) return;
  const client = window.supabase.createClient(config.url, config.publishableKey);
  const banner = document.querySelector('.preview-note');
  const content = document.querySelector('.content');
  const signIn = document.createElement('section');
  signIn.className = 'customer-signin';
  signIn.hidden = true;
  signIn.innerHTML = '<span class="eyebrow">YOUR PULSE ACCOUNT</span><h1>Sign in<span>.</span></h1><p>Enter your email and we’ll send you a sign-in code.</p><form class="signin-email"><label for="customer-email">Email address</label><input id="customer-email" type="email" autocomplete="email" required><button class="button primary" type="submit">Send code ↗</button><p class="customer-message" role="status" aria-live="polite"></p></form><form class="signin-code" hidden><label for="customer-code">Enter the code from your email</label><input id="customer-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" pattern="[0-9]*" required><button class="button primary" type="submit">Verify &amp; sign in ↗</button><button class="button customer-restart" type="button">Use a different email</button><p class="customer-message" role="status" aria-live="polite"></p></form>';
  content.prepend(signIn);
  const emailForm = signIn.querySelector('.signin-email');
  const codeForm = signIn.querySelector('.signin-code');
  let pendingEmail = '';
  emailForm.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = emailForm.querySelector('button');
    const message = emailForm.querySelector('.customer-message');
    const email = emailForm.querySelector('input').value.trim();
    submit.disabled = true;
    const { error } = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
    if (error) {
      message.textContent = 'Could not send the code. Please wait a minute and try again.';
      submit.disabled = false;
      return;
    }
    pendingEmail = email;
    emailForm.hidden = true;
    codeForm.hidden = false;
    codeForm.querySelector('.customer-message').textContent = `We sent a code to ${email}. It expires shortly.`;
    codeForm.querySelector('input').focus();
    submit.disabled = false;
  });
  codeForm.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = codeForm.querySelector('button[type="submit"]');
    const message = codeForm.querySelector('.customer-message');
    const token = codeForm.querySelector('input').value.replace(/\D/g, '');
    submit.disabled = true;
    const { error } = await client.auth.verifyOtp({ email: pendingEmail, token, type: 'email' });
    if (error) {
      message.textContent = 'That code didn’t work — check it and try again, or request a new one.';
      submit.disabled = false;
    }
  });
  signIn.querySelector('.customer-restart').addEventListener('click', () => {
    codeForm.hidden = true;
    emailForm.hidden = false;
    emailForm.querySelector('.customer-message').textContent = '';
    emailForm.querySelector('input').focus();
  });
  const logout = document.createElement('button');
  logout.className = 'customer-logout'; logout.type = 'button'; logout.textContent = 'Sign out'; logout.hidden = true;
  document.querySelector('.sidebar-bottom').append(logout);
  logout.addEventListener('click', () => client.auth.signOut());
  const views = [...document.querySelectorAll('[data-view]')];
  const nav = document.querySelector('.sidebar nav');
  const loadRows = async (table, columns) => {
    const { data, error } = await client.from(table).select(columns).order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  };
  const render = (view, rows, type) => {
    const empty = view.querySelector('.empty-state');
    if (!rows.length) { empty.replaceChildren(); const title = document.createElement('h3'); title.textContent = type === 'orders' ? 'No orders yet' : 'No keys yet'; const message = document.createElement('p'); message.textContent = type === 'orders' ? 'Your purchases will appear here.' : 'Your product keys will appear here.'; empty.append(title, message); return; }
    const list = document.createElement('div'); list.className = 'customer-list';
    rows.forEach(row => {
      const item = document.createElement('article'); item.className = 'customer-row';
      const title = document.createElement('strong'); title.textContent = row.product_name;
      const detail = document.createElement('span'); detail.textContent = type === 'orders' ? `${row.status} · ${(row.total_cents / 100).toFixed(2)} ${row.currency}` : row.license_key;
      item.append(title, detail); list.append(item);
    });
    empty.replaceChildren(list);
  };
  // How long a key has left, in words, plus a colour class for styling.
  const timeLeft = (expiresAt) => {
    if (!expiresAt) return { text: 'No expiry', cls: 'none' };
    const ms = new Date(expiresAt).getTime() - Date.now();
    if (!(ms > 0)) return { text: 'Expired', cls: 'expired' };
    const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000), m = Math.floor((ms % 3600000) / 60000);
    const s = (n) => (n === 1 ? '' : 's');
    const text = d > 0 ? `${d} day${s(d)} ${h} hour${s(h)} left`
      : h > 0 ? `${h} hour${s(h)} ${m} minute${s(m)} left`
      : `${m} minute${s(m)} left`;
    return { text, cls: ms < 3 * 86400000 ? 'soon' : 'ok' };
  };
  const tickKeys = () => {
    document.querySelectorAll('.key-countdown[data-expires]').forEach(el => {
      const r = timeLeft(el.dataset.expires || null);
      el.textContent = r.text; el.className = `key-countdown ${r.cls}`;
    });
  };
  let keyTimer = null;
  const renderKeys = (view, rows) => {
    const empty = view.querySelector('.empty-state');
    if (keyTimer) { clearInterval(keyTimer); keyTimer = null; }
    if (!rows.length) { empty.replaceChildren(); const title = document.createElement('h3'); title.textContent = 'No keys yet'; const message = document.createElement('p'); message.textContent = 'Your product keys will appear here after a purchase.'; empty.append(title, message); return; }
    const list = document.createElement('div'); list.className = 'customer-list';
    rows.forEach(row => {
      const item = document.createElement('article'); item.className = 'customer-row key-row';
      const head = document.createElement('div'); head.className = 'key-head';
      const title = document.createElement('strong'); title.textContent = row.product_name;
      const count = document.createElement('span'); count.className = 'key-countdown'; count.dataset.expires = row.expires_at || '';
      const r = timeLeft(row.expires_at || null); count.textContent = r.text; count.classList.add(r.cls);
      head.append(title, count);
      const code = document.createElement('span'); code.className = 'key-code'; code.textContent = row.license_key;
      item.append(head, code);
      // Leonida Online VI comes with an installer: say where it and its guide are.
      if (/leonida/i.test(row.product_name || '')) {
        const links = document.createElement('div'); links.className = 'key-links';
        for (const [text, href] of [['Download Pulse Setup', 'https://dl.pulsesolutions.fyi/Pulse-Setup.exe'], ['Install guide', 'install.html']]) {
          const a = document.createElement('a'); a.textContent = text; a.href = href; if (href === 'install.html') { a.target = '_blank'; a.rel = 'noopener'; } links.append(a);
        }
        item.append(links);
      }
      list.append(item);
    });
    empty.replaceChildren(list);
    keyTimer = setInterval(tickKeys, 30000);
  };
  let generation = 0;
  async function update(session) {
    const current = ++generation;
    const loggedIn = !!session?.user;
    signIn.hidden = loggedIn; banner.hidden = true; nav.hidden = !loggedIn; logout.hidden = !loggedIn;
    if (!loggedIn) { views.forEach(view => { view.hidden = true; }); for (const name of ['orders', 'keys']) document.querySelector(`[data-view="${name}"] .empty-state`).replaceChildren(); return; }
    const selected = location.hash.slice(1) || 'overview';
    views.forEach(view => { view.hidden = view.dataset.view !== selected; });
    document.querySelector('[data-view="account"] .empty-state h3').textContent = 'Signed in';
    document.querySelector('[data-view="account"] .empty-state p').textContent = session.user.email || 'Customer account';
    try {
      const [orders, keys] = await Promise.all([loadRows('customer_orders', 'product_name,status,total_cents,currency,created_at'), loadRows('customer_keys', 'product_name,license_key,expires_at,created_at')]);
      if (current !== generation) return;
      render(document.querySelector('[data-view="orders"]'), orders, 'orders');
      renderKeys(document.querySelector('[data-view="keys"]'), keys);
      const recent = document.querySelector('[data-view="overview"] .empty-state');
      recent.querySelector('h3').textContent = orders.length ? `${orders.length} order${orders.length === 1 ? '' : 's'}` : 'No orders yet';
      recent.querySelector('p').textContent = orders.length ? 'Open Orders to see your purchases.' : 'Your latest purchases will appear here.';
    } catch {
      if (current !== generation) return;
      for (const name of ['orders', 'keys']) { const box = document.querySelector(`[data-view="${name}"] .empty-state`); box.replaceChildren(); const title = document.createElement('h3'); title.textContent = 'Unable to load'; const message = document.createElement('p'); message.textContent = 'Please try again later or contact support.'; box.append(title, message); }
    }
  }
  const { data } = await client.auth.getSession();
  await update(data.session);
  client.auth.onAuthStateChange((_event, session) => { setTimeout(() => update(session), 0); });
})();
