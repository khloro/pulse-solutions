const https = require('https');

const DURATIONS = {
  '1day':     { label: '1 Day',    days: 1 },
  '3day':     { label: '3 Days',   days: 3 },
  '7day':     { label: '7 Days',   days: 7 },
  '15day':    { label: '15 Days',  days: 15 },
  '30day':    { label: '30 Days',  days: 30 },
  '90day':    { label: '90 Days',  days: 90 },
  '1year':    { label: '1 Year',   days: 365 },
  'lifetime': { label: 'Lifetime', days: 365 },
};

// level = KeyAuth subscription level (each product must have its own so keys only
// work on that product). Levels 2-7 already exist in KeyAuth; 8-11 (ARC + the
// three Rainbow Six products) and 12 (Wardogs) must be created in the KeyAuth
// dashboard before those products can auto-deliver keys.
// issuer: 'pulse' = the key comes from the Pulse key server (see issuePulseKey), not KeyAuth.
const CATALOG = {
  arc:          { level: 8,  title: 'ARC Raiders Serenity Cheat', keyPrefix: 'ARC',    prices: { '1day': 4.00, '7day': 20.00, '30day': 40.00 } },
  serenity:     { level: 10, title: 'Serenity Cheat (R6)',        keyPrefix: 'SER',    prices: { '1day': 3.99, '7day': 19.99, '30day': 39.99 } },
  serlite:      { level: 9,  title: 'Serenity Lite (R6)',         keyPrefix: 'SERL',   prices: { '1day': 2.99, '7day': 14.99, '30day': 29.99 } },
  r6unlock:     { level: 11, title: 'Rainbow Six Unlock All',     keyPrefix: 'R6U',    prices: { '3day': 6.99, '7day': 14.99, '30day': 29.99 } },
  robrun:       { level: 2,  title: 'ROB RUN External',             keyPrefix: 'ROB',    prices: { '1day': 4.99, '3day': 9.99, '7day': 17.99, '30day': 34.99, 'lifetime': 119.99 } },
  rustinternal: { level: 4,  title: 'Rust Internal',              keyPrefix: 'RUST',   prices: { '1day': 8.99, '3day': 17.99, '7day': 34.99, '30day': 64.99, '90day': 119.99 } },
  disconnect:   { level: 3,  title: 'Rust External',           keyPrefix: 'DISC',   prices: { '1day': 7.99, '3day': 15.99, '7day': 29.99, '30day': 59.99, 'lifetime': 299.99 } },
  fortnite:     { level: 6,  title: 'Fortnite External',  keyPrefix: 'FORT',   prices: { '1day': 7.99, '3day': 15.99, '7day': 29.99, '30day': 59.99, 'lifetime': 299.99 } },
  hwid:         { level: 5,  title: 'HWID Spoofer',               keyPrefix: 'HWID',   prices: { '1day': 2.99, '3day': 7.99, '7day': 14.99, '15day': 24.99, '30day': 44.99, '90day': 99.99, '1year': 199.99 } },
  sixm:         { level: 7,  title: 'Leonida Online VI',          keyPrefix: 'PulsIV', issuer: 'pulse', download: 'https://dl.pulsesolutions.fyi/Pulse-Setup.exe', prices: { '7day': 5.00, '30day': 15.00 } },
  wardogs:      { level: 12, title: 'Wardogs External',          keyPrefix: 'WAR',    prices: { '1day': 4.99, '3day': 9.99, '7day': 17.99, '30day': 34.99, 'lifetime': 129.99 } },
};

const PRODUCTS = {};
for (const [prefix, item] of Object.entries(CATALOG)) {
  for (const [durationKey, price] of Object.entries(item.prices)) {
    const d = DURATIONS[durationKey];
    PRODUCTS[`${prefix}-${durationKey}`] = {
      price,
      title: item.title,
      duration: d.label,
      days: d.days,
      level: item.level,
      licenseDays: durationKey === 'lifetime' ? 3650 : d.days,
      download: item.download || null,
      issuer: item.issuer || null,
      keyPrefix: item.keyPrefix || 'PULSE',
      mask: `${item.keyPrefix || 'PULSE'}-******-******-******-******`,
      name: `${item.title} - ${d.label}`,
    };
  }
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function sendEmail(to, subject, html) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !to) return Promise.resolve(false);
  const body = JSON.stringify({
    from: 'Pulse Solutions <orders@pulsesolutions.fyi>',
    to: [to],
    subject,
    html,
  });
  return new Promise((resolve) => {
    const req = https.request({
      hostname: 'api.resend.com',
      path: '/emails',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        console.log('[Email]', res.statusCode, data);
        resolve(res.statusCode >= 200 && res.statusCode < 300);
      });
    });
    req.on('error', (e) => { console.error('[Email] Error:', e.message); resolve(false); });
    req.write(body);
    req.end();
  });
}

function shell(heading, inner) {
  return `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:30px;background:#13121b;color:#f7f5ff;border-radius:12px">
      <h2 style="color:#a99aff;margin:0 0 20px">${heading}</h2>
      ${inner}
      <p style="color:#807c8e;font-size:11px;margin:8px 0 0">— Pulse Solutions</p>
    </div>`;
}

function keyEmailHtml(productName, key, duration, downloadUrl) {
  const download = downloadUrl ? `
      <div style="text-align:center;margin:0 0 8px">
        <a href="${esc(downloadUrl)}" style="display:inline-block;background:#7c3aed;color:#fff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 28px;border-radius:8px">Download Pulse Setup</a>
      </div>
      <p style="color:#807c8e;font-size:11px;margin:0 0 16px;word-break:break-all">Or paste this link into your browser: ${esc(downloadUrl)}</p>
      <p style="color:#b8b5c5;font-size:13px;margin:0 0 16px;text-align:center">Your time started when you bought this key, and the key works on one PC.</p>
      <p style="color:#b8b5c5;font-size:13px;margin:0 0 16px;text-align:center">New here? <a href="https://www.pulsesolutions.fyi/install.html" style="color:#c3adff">Follow the step-by-step install guide</a>. You need your own copy of the game on the PC.</p>` : '';
  return shell('Your License Key', `
      <p style="color:#b8b5c5;margin:0 0 16px">Thank you for your purchase from Pulse Solutions.</p>
      <div style="background:#1c1b27;border:1px solid rgba(255,255,255,.12);border-radius:8px;padding:16px;margin:0 0 16px">
        <p style="color:#a3a0b4;font-size:12px;margin:0 0 6px">Product</p>
        <p style="color:#f7f5ff;font-size:16px;font-weight:700;margin:0 0 12px">${esc(productName)}</p>
        <p style="color:#a3a0b4;font-size:12px;margin:0 0 6px">License Key</p>
        <p style="color:#4ade80;font-size:18px;font-weight:700;letter-spacing:.05em;margin:0 0 12px">${esc(key)}</p>
        <p style="color:#a3a0b4;font-size:12px;margin:0 0 6px">Duration</p>
        <p style="color:#f7f5ff;margin:0">${esc(duration)}</p>
      </div>
      ${download}
      <p style="color:#807c8e;font-size:11px;margin:16px 0 0">Your key is HWID-locked on first activation. Keep it safe and do not share it. All sales are final.</p>`);
}

function pendingEmailHtml(productName) {
  return shell('Order Received', `
      <p style="color:#b8b5c5;margin:0 0 16px">Thank you for your purchase from Pulse Solutions. Your payment for <strong style="color:#f7f5ff">${esc(productName)}</strong> was received.</p>
      <p style="color:#b8b5c5;margin:0 0 16px">Your license key is being prepared and will arrive in a separate email shortly. You do not need to do anything.</p>`);
}

function redisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

async function redis(...command) {
  const cfg = redisConfig();
  if (!cfg) throw new Error('Stock database is not configured');
  const resp = await fetch(cfg.url, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  const data = await resp.json();
  if (!resp.ok || data.error) throw new Error(`Redis ${command[0]} failed: ${data.error || resp.status}`);
  return data.result;
}

const stockKey = (productId) => `stock:${productId}`;

function stockCount(productId) {
  return redis('LLEN', stockKey(productId));
}

async function alertOwner(subject, text) {
  const owner = process.env.OWNER_EMAIL;
  if (!owner) return;
  await sendEmail(owner, subject, shell('Store Alert', `<p style="color:#b8b5c5;margin:0 0 16px">${esc(text)}</p>`));
}

// Record a delivered order + key to the customer dashboard database (Supabase),
// keyed by the buyer's email. Fully inert until SUPABASE_URL and
// SUPABASE_SERVICE_ROLE_KEY are set, so it never affects key delivery or email.
// Any failure here is logged and swallowed — it must never block fulfillment.
async function recordToDashboard(orderId, product, email, key) {
  const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !serviceKey || !email || !key) return;
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };
  try {
    const orderResp = await fetch(`${base}/rest/v1/customer_orders`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=representation' },
      body: JSON.stringify({
        email,
        order_ref: orderId,
        product_name: product.name,
        status: 'delivered',
        total_cents: Math.round(product.price * 100),
        currency: 'USD',
      }),
    });
    let dbOrderId = null;
    if (orderResp.ok) {
      const rows = await orderResp.json();
      dbOrderId = Array.isArray(rows) && rows[0] ? rows[0].id : null;
    } else if (orderResp.status !== 409) {
      console.error('[Dashboard] order insert failed:', orderResp.status, await orderResp.text());
    }
    // Expiry shown on the customer dashboard. Measured from delivery (purchase) time.
    // NOTE: KeyAuth keys actually start counting at first in-game activation, so for an
    // unused purchased key this can read slightly early; refine later by reading KeyAuth's
    // own expiry if exact-to-the-minute accuracy is needed.
    const expiresAt = product.licenseDays ? new Date(Date.now() + product.licenseDays * 86400000).toISOString() : null;
    const keyResp = await fetch(`${base}/rest/v1/customer_keys`, {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=minimal' },
      body: JSON.stringify({
        email,
        order_id: dbOrderId,
        product_name: product.name,
        license_key: key,
        expires_at: expiresAt,
      }),
    });
    if (!keyResp.ok && keyResp.status !== 409) {
      console.error('[Dashboard] key insert failed:', keyResp.status, await keyResp.text());
    }
  } catch (err) {
    console.error('[Dashboard] record failed:', err.message);
  }
}

async function deliver(orderId, productId, email, method, key) {
  const product = PRODUCTS[productId];
  const record = { order: orderId, product: productId, email: email || null, method, key, date: new Date().toISOString() };
  await redis('SET', `order:${orderId}`, JSON.stringify(record));
  await redis('LPUSH', 'sold', JSON.stringify(record));
  if (email) {
    await sendEmail(email, `Your Pulse Solutions License Key — ${product.title}`, keyEmailHtml(product.name, key, product.duration, product.download));
    await recordToDashboard(orderId, product, email, key);
  }
  if (autoKeysEnabled(productId)) return record;
  const left = await stockCount(productId);
  if (left <= 2) {
    await alertOwner(`Low stock: ${product.name}`, `${product.name} has ${left} key(s) left in stock.`);
  }
  return record;
}

// One paid order gets at most one key, however many times the payment provider repeats its webhook.
// With a KeyAuth Seller API key set, every order gets a freshly generated license and stock is only a fallback.
function sellerKey() {
  const key = (process.env.KEYAUTH_SELLER_KEY || '').trim();
  // Accept any real-looking seller token (format-agnostic); reject empty and the
  // old OwnerID placeholder. KeyAuth itself is the final judge in generateKey().
  if (key.length < 16) return null;
  if (key === 'VHKIcJvchn') return null;
  return key;
}

// Leonida keys are made by the Pulse key server, the same server the launcher asks whether a key is
// good, so a key it hands out is known to it at once: it ends after the days bought, counted from the
// purchase, and locks to the first PC that uses it. Needs PULSE_ISSUE_TOKEN (from `pulse-issue-token
// show` on the server). The same order always gets the same key, so a repeated request is harmless.
function pulseToken() {
  const token = (process.env.PULSE_ISSUE_TOKEN || '').trim();
  return token.length >= 32 ? token : null;
}

async function issuePulseKey(product, orderId, email) {
  const token = pulseToken();
  if (!token || !orderId) return null;
  try {
    const resp = await fetch(process.env.PULSE_ISSUE_URL || 'https://dl.pulsesolutions.fyi/issue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Pulse-Issue-Token': token },
      body: JSON.stringify({ order: orderId, days: product.licenseDays, who: email || '' }),
      signal: AbortSignal.timeout(8000),
    });
    const data = resp.ok ? await resp.json() : {};
    const key = typeof data.key === 'string' ? data.key.trim() : '';
    if (data.ok && key.startsWith(`${product.keyPrefix}-`)) return key;
    console.error('[Pulse] Key server refused:', resp.status);
  } catch (err) {
    console.error('[Pulse] Key server did not answer:', err.message);
  }
  return null;
}

// Whether orders for this product get a freshly made key (no stock needed).
function autoKeysEnabled(productId) {
  const product = productId ? PRODUCTS[productId] : null;
  if (product && product.issuer === 'pulse') return Boolean(pulseToken());
  return Boolean(sellerKey());
}

async function generateKey(productId, orderId, email) {
  const product = PRODUCTS[productId];
  if (product.issuer === 'pulse') return issuePulseKey(product, orderId, email);
  const seller = sellerKey();
  if (!seller) return null;
  const query = new URLSearchParams({
    sellerkey: seller,
    type: 'add',
    format: 'json',
    expiry: String(product.licenseDays),
    mask: product.mask,
    level: String(product.level),
    amount: '1',
    note: product.name,
  });
  try {
    const base = process.env.KEYAUTH_SELLER_URL || 'https://keyauth.win/api/seller/';
    const resp = await fetch(`${base}?${query}`, { signal: AbortSignal.timeout(8000) });
    const data = await resp.json();
    const key = typeof data.key === 'string' ? data.key.trim() : '';
    if (data.success && key) return key;
    console.error('[KeyAuth] Key generation refused:', data.message || resp.status);
  } catch (err) {
    console.error('[KeyAuth] Key generation failed:', err.message);
  }
  return null;
}

async function fulfillOrder(orderId, productId, email, method) {
  const product = PRODUCTS[productId];
  const claimed = await redis('SET', `order:${orderId}`, 'claiming', 'NX', 'EX', '120');
  if (!claimed) {
    console.log(`[Stock] Order ${orderId} already handled`);
    return { status: 'duplicate' };
  }

  const key = email ? (await generateKey(productId, orderId, email)) || (await redis('LPOP', stockKey(productId))) : null;
  if (key) {
    await deliver(orderId, productId, email, method, key);
    console.log(`[Stock] Delivered ${product.name} for order ${orderId}`);
    return { status: 'delivered' };
  }

  const reason = !email ? 'no customer email' : product.issuer === 'pulse' ? 'the Pulse key server gave no key' : 'out of stock';
  const backorder = { order: orderId, product: productId, email: email || null, method, reason, date: new Date().toISOString() };
  await redis('SET', `order:${orderId}`, JSON.stringify(backorder));
  await redis('HSET', 'backorders', orderId, JSON.stringify(backorder));
  if (email) {
    await sendEmail(email, `Order received — ${product.title}`, pendingEmailHtml(product.name));
  }
  await alertOwner(`Paid order waiting for a key: ${product.name}`, `Order ${orderId} (${method}) for ${product.name} was paid but no key was sent: ${reason}. Customer: ${email || 'unknown'}.`);
  console.error(`[Stock] Order ${orderId} paid but not delivered: ${reason}`);
  return { status: 'backordered', reason };
}

async function addStock(productId, keys) {
  const existing = new Set(await redis('LRANGE', stockKey(productId), '0', '-1'));
  const fresh = [...new Set(keys.map((k) => k.trim()).filter(Boolean))].filter((k) => !existing.has(k));
  if (fresh.length) await redis('RPUSH', stockKey(productId), ...fresh);

  let fulfilled = 0;
  const flat = (await redis('HGETALL', 'backorders')) || [];
  for (let i = 0; i < flat.length; i += 2) {
    const waiting = JSON.parse(flat[i + 1]);
    if (waiting.product !== productId || !waiting.email) continue;
    const key = await redis('LPOP', stockKey(productId));
    if (!key) break;
    await deliver(waiting.order, productId, waiting.email, waiting.method, key);
    await redis('HDEL', 'backorders', waiting.order);
    fulfilled++;
  }
  return { added: fresh.length, skipped: keys.length - fresh.length, fulfilled };
}

async function overview() {
  const ids = Object.keys(PRODUCTS);
  const counts = await Promise.all(ids.map(stockCount));
  const stock = {};
  ids.forEach((id, i) => { stock[id] = { name: PRODUCTS[id].name, count: counts[i] }; });
  const flat = (await redis('HGETALL', 'backorders')) || [];
  const backorders = [];
  for (let i = 0; i < flat.length; i += 2) backorders.push(JSON.parse(flat[i + 1]));
  const sold = ((await redis('LRANGE', 'sold', '0', '24')) || []).map((s) => JSON.parse(s));
  return { stock, backorders, sold };
}

module.exports = {
  autoKeysEnabled, generateKey,
  PRODUCTS, sendEmail, keyEmailHtml, redis, redisConfig, stockCount, fulfillOrder, addStock, overview,
};
