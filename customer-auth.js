(async () => {
  const config = window.PULSE_CUSTOMER_CONFIG;
  if (!config?.url || !config?.publishableKey || !window.supabase?.createClient) return;
  const client = window.supabase.createClient(config.url, config.publishableKey);
  const banner = document.querySelector('.preview-note');
  const content = document.querySelector('.content');
  const signIn = document.createElement('section');
  signIn.className = 'customer-signin';
  signIn.hidden = true;
  signIn.innerHTML = '<span class="eyebrow">YOUR PULSE ACCOUNT</span><h1>Sign in<span>.</span></h1><p>Enter your email and we’ll send you a sign-in link.</p><form><label for="customer-email">Email address</label><input id="customer-email" type="email" autocomplete="email" required><button class="button primary" type="submit">Send sign-in link ↗</button><p class="customer-message" role="status" aria-live="polite"></p></form>';
  content.prepend(signIn);
  const form = signIn.querySelector('form');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = form.querySelector('button');
    const message = form.querySelector('.customer-message');
    submit.disabled = true;
    const { error } = await client.auth.signInWithOtp({ email: form.querySelector('input').value.trim(), options: { emailRedirectTo: location.origin + location.pathname } });
    message.textContent = error ? 'Could not send the link. Please try again.' : 'Check your email for your sign-in link.';
    submit.disabled = false;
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
      const [orders, keys] = await Promise.all([loadRows('customer_orders', 'product_name,status,total_cents,currency,created_at'), loadRows('customer_keys', 'product_name,license_key,created_at')]);
      if (current !== generation) return;
      render(document.querySelector('[data-view="orders"]'), orders, 'orders');
      render(document.querySelector('[data-view="keys"]'), keys, 'keys');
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
