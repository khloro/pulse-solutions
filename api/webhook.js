const crypto = require('crypto');
const https = require('https');

function keyauthRequest(params) {
  return new Promise((resolve, reject) => {
    const query = new URLSearchParams(params).toString();
    const options = {
      hostname: 'keyauth.win',
      path: `/api/seller/?${query}`,
      method: 'GET',
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { resolve({ success: false, message: data }); }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

const PRODUCT_MAP = {
  // Map your Sellix product IDs to KeyAuth expiry (in days) and level
  // Update these with your actual Sellix product IDs after creating them
  'fivem-1day':    { expiry: 1,   level: 1, name: 'FiveM External' },
  'fivem-7day':    { expiry: 7,   level: 1, name: 'FiveM External' },
  'fivem-30day':   { expiry: 30,  level: 1, name: 'FiveM External' },
  'fivem-lifetime':{ expiry: 365, level: 1, name: 'FiveM External' },
  'rust-1day':     { expiry: 1,   level: 2, name: 'Rust External' },
  'rust-7day':     { expiry: 7,   level: 2, name: 'Rust External' },
  'rust-30day':    { expiry: 30,  level: 2, name: 'Rust External' },
  'rust-lifetime': { expiry: 365, level: 2, name: 'Rust External' },
  'fortnite-1day':    { expiry: 1,   level: 3, name: 'Fortnite External' },
  'fortnite-7day':    { expiry: 7,   level: 3, name: 'Fortnite External' },
  'fortnite-30day':   { expiry: 30,  level: 3, name: 'Fortnite External' },
  'fortnite-lifetime':{ expiry: 365, level: 3, name: 'Fortnite External' },
  'gtav-1day':     { expiry: 1,   level: 4, name: 'GTA V Internal' },
  'gtav-7day':     { expiry: 7,   level: 4, name: 'GTA V Internal' },
  'gtav-30day':    { expiry: 30,  level: 4, name: 'GTA V Internal' },
  'gtav-lifetime': { expiry: 365, level: 4, name: 'GTA V Internal' },
};

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const webhookSecret = process.env.SELLIX_WEBHOOK_SECRET;
    const sellerKey = process.env.KEYAUTH_SELLER_KEY;

    if (!webhookSecret || !sellerKey) {
      console.error('Missing environment variables');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    // Verify Sellix webhook signature
    const payload = JSON.stringify(req.body);
    const headerSignature = req.headers['x-sellix-unescaped-signature'] ||
                            req.headers['x-sellix-signature'];

    if (typeof headerSignature !== 'string' || !/^[a-f0-9]{128}$/i.test(headerSignature)) {
      return res.status(401).json({ error: 'Invalid signature' });
    }
    const computedSignature = crypto
      .createHmac('sha512', webhookSecret)
      .update(payload)
      .digest();
    const suppliedSignature = Buffer.from(headerSignature, 'hex');
    if (suppliedSignature.length !== computedSignature.length || !crypto.timingSafeEqual(computedSignature, suppliedSignature)) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const { event, data } = req.body;

    // Only process completed orders
    if (event !== 'order:paid' && event !== 'order:paid:product') {
      return res.status(200).json({ message: 'Event ignored' });
    }

    const order = data;
    const productId = order.product_id || order.uniqid;
    const quantity = order.quantity || 1;
    const customerEmail = order.customer_email;

    // Look up product config
    const productConfig = PRODUCT_MAP[productId];
    if (!productConfig) {
      console.error(`Unknown product ID: ${productId}`);
      return res.status(200).json({ message: 'Product not mapped' });
    }

    // Generate license key(s) via KeyAuth Seller API
    const result = await keyauthRequest({
      type: 'add',
      format: 'json',
      sellerkey: sellerKey,
      expiry: String(productConfig.expiry),
      mask: 'PULSE-XXXXX-XXXXX-XXXXX',
      level: String(productConfig.level),
      amount: String(quantity),
    });

    if (result.success) {
      console.log('License generated for paid order');
      return res.status(200).json({
        success: true,
        product: productConfig.name,
        keys: result.key || result.keys,
      });
    } else {
      console.error('KeyAuth error:', result.message);
      return res.status(500).json({ error: 'Failed to generate license' });
    }
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
