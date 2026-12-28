const crypto = require('crypto');
const { PRODUCTS, redis, addStock, overview } = require('./_lib');

const MAX_FAILED_LOGINS = 10;

function passwordMatches(given) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || typeof given !== 'string') return false;
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    if (!process.env.ADMIN_PASSWORD) {
      return res.status(503).json({ error: 'Admin password is not set up yet' });
    }

    const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
    const failKey = `adminfail:${ip}`;
    if (Number(await redis('GET', failKey)) >= MAX_FAILED_LOGINS) {
      return res.status(429).json({ error: 'Too many wrong passwords. Try again in 15 minutes.' });
    }

    const { password, action, product_id, keys } = req.body || {};
    if (!passwordMatches(password)) {
      await redis('INCR', failKey);
      await redis('EXPIRE', failKey, '900');
      return res.status(401).json({ error: 'Wrong password' });
    }

    if (action === 'add') {
      if (!PRODUCTS[product_id]) return res.status(400).json({ error: 'Unknown product' });
      const list = String(keys || '').split(/[\r\n,]+/);
      const result = await addStock(product_id, list);
      return res.status(200).json({ ...result, ...(await overview()) });
    }

    if (action === 'clear') {
      if (!PRODUCTS[product_id]) return res.status(400).json({ error: 'Unknown product' });
      await redis('DEL', `stock:${product_id}`);
      return res.status(200).json(await overview());
    }

    return res.status(200).json(await overview());
  } catch (err) {
    console.error('Admin error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
};
