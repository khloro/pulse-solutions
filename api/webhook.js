const crypto = require('crypto');
const { PRODUCTS, fulfillOrder } = require('./_lib');

function verifyNowPayments(body, ipnSecret) {
  const sorted = Object.keys(body).sort().reduce((acc, key) => {
    acc[key] = body[key];
    return acc;
  }, {});
  const hmac = crypto.createHmac('sha512', ipnSecret).update(JSON.stringify(sorted)).digest('hex');
  return hmac;
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const sig = req.headers['x-nowpayments-sig'];
    const stripeSig = req.headers['stripe-signature'];

    // --- NOWPayments IPN ---
    if (sig) {
      const ipnSecret = process.env.NOWPAYMENTS_IPN_SECRET;
      if (!ipnSecret) {
        console.error('Missing NOWPAYMENTS_IPN_SECRET');
        return res.status(500).json({ error: 'Server configuration error' });
      }

      const computed = verifyNowPayments(req.body, ipnSecret);
      if (computed !== sig) {
        return res.status(401).json({ error: 'Invalid NOWPayments signature' });
      }

      const { payment_status, payment_id, order_id, order_description } = req.body;

      if (payment_status !== 'finished') {
        return res.status(200).json({ message: 'Payment not finished yet' });
      }

      let productId = order_id;
      let customerEmail = null;
      if (order_description && order_description.includes('||')) {
        const parts = order_description.split('||');
        customerEmail = parts[1];
      }
      if (!productId) productId = order_description ? order_description.split('||')[0] : null;
      if (!PRODUCTS[productId]) {
        console.error(`Unknown product: ${productId}`);
        return res.status(200).json({ message: 'Product not mapped' });
      }

      const result = await fulfillOrder(`np-${payment_id}`, productId, customerEmail, 'crypto');
      return res.status(200).json({ success: true, status: result.status });
    }

    // --- Stripe Webhook ---
    if (stripeSig) {
      // Accept either the live or the test endpoint's signing secret, so both
      // Stripe environments can deliver to this one URL. Set STRIPE_WEBHOOK_SECRET
      // (live) and/or STRIPE_WEBHOOK_SECRET_TEST (sandbox) in the environment.
      const stripeSecrets = [
        process.env.STRIPE_WEBHOOK_SECRET,
        process.env.STRIPE_WEBHOOK_SECRET_TEST,
      ].filter(Boolean);
      if (!stripeSecrets.length) {
        console.error('Missing STRIPE_WEBHOOK_SECRET');
        return res.status(500).json({ error: 'Server configuration error' });
      }

      const payload = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      const elements = stripeSig.split(',');
      const timestamp = elements.find(e => e.startsWith('t=')).substring(2);
      const receivedSig = elements.find(e => e.startsWith('v1=')).substring(3);
      const signedPayload = `${timestamp}.${payload}`;
      const signatureOk = stripeSecrets.some(secret =>
        crypto.createHmac('sha256', secret).update(signedPayload).digest('hex') === receivedSig
      );

      if (!signatureOk) {
        return res.status(401).json({ error: 'Invalid Stripe signature' });
      }

      const event = JSON.parse(payload);

      if (event.type !== 'checkout.session.completed') {
        return res.status(200).json({ message: 'Event ignored' });
      }

      const session = event.data.object;
      const productId = session.metadata && session.metadata.product_id;
      const customerEmail = session.customer_email || (session.customer_details && session.customer_details.email);

      if (!PRODUCTS[productId]) {
        console.error(`[Stripe] Unknown product: ${productId}`);
        return res.status(200).json({ message: 'Product not mapped' });
      }

      const result = await fulfillOrder(`st-${session.id}`, productId, customerEmail, 'card');
      return res.status(200).json({ success: true, status: result.status });
    }

    return res.status(400).json({ error: 'Unknown webhook source' });
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
};
