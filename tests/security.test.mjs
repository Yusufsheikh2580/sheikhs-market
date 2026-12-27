import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

function loadTsModule(relPath) {
  const fullPath = path.resolve(process.cwd(), relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', 'process', 'Buffer', transpiled.outputText);
  fn(
    (spec) => {
      if (spec === 'crypto') return crypto;
      if (spec === 'razorpay') return class RazorpayMock {};
      return {};
    },
    mod,
    mod.exports,
    process,
    Buffer
  );
  return mod.exports;
}

const security = loadTsModule('lib/security.ts');
const razorpay = loadTsModule('lib/razorpay.ts');

test('sanitizeHtml strips scripts, nested scripts, iframes, and event handlers', () => {
  const input =
    '<p onclick="alert(1)">Hello <strong>world</strong></p>' +
    '<script>alert(1)</script>' +
    '<scr<script>ipt>alert(2)</scr</script>ipt>' +
    '<iframe src="https://evil.com">evil</iframe>' +
    '<img src="x" onerror="alert(3)">';
  const out = security.sanitizeHtml(input);
  assert.ok(out.includes('<p>Hello <strong>world</strong></p>'));
  assert.ok(!out.toLowerCase().includes('<script'));
  assert.ok(!out.toLowerCase().includes('<iframe'));
  assert.ok(!out.toLowerCase().includes('onerror'));
  assert.ok(!out.toLowerCase().includes('onclick'));
  assert.ok(!out.toLowerCase().includes('alert('));
});

test('sanitizeHtml blocks javascript: and obfuscated hrefs while allowing safe links', () => {
  const bad = '<a href="JaVaScRiPt:alert(1)">bad</a><a href="java&#x09;script:alert(2)">bad2</a>';
  const badOut = security.sanitizeHtml(bad);
  assert.ok(!badOut.toLowerCase().includes('href='));

  const good = '<a href="https://example.com" target="_blank" title="Docs">safe</a>';
  const goodOut = security.sanitizeHtml(good);
  assert.ok(goodOut.includes('href="https://example.com"'));
  assert.ok(goodOut.includes('target="_blank"'));
  assert.ok(goodOut.includes('rel="noopener noreferrer"'));
});

test('sanitizeRedirectPath blocks open redirects and preserves safe relative paths', () => {
  assert.equal(security.sanitizeRedirectPath('/account/orders'), '/account/orders');
  assert.equal(security.sanitizeRedirectPath('/products?sort=newest'), '/products?sort=newest');
  assert.equal(security.sanitizeRedirectPath('//evil.com'), '/account');
  assert.equal(security.sanitizeRedirectPath('/\\evil.com'), '/account');
  assert.equal(security.sanitizeRedirectPath('https://evil.com/phish'), '/account');
  assert.equal(security.sanitizeRedirectPath('javascript:alert(1)'), '/account');
  assert.equal(security.sanitizeRedirectPath(null), '/account');
});

test('sanitizeSearchQuery strips PostgREST filter delimiters and caps length', () => {
  const injected = 'shirt),status.eq.draft,or(id.neq.0';
  const clean = security.sanitizeSearchQuery(injected);
  assert.ok(!/[(),.:;"'\\;%*]/.test(clean));
  assert.equal(clean, 'shirt status eq draft or id neq 0');
  assert.equal(security.sanitizeSearchQuery('a'.repeat(200)).length, 80);
});

test('validateAnalyticsId accepts valid IDs and rejects script injection', () => {
  assert.equal(security.validateAnalyticsId('G-ABC123DEF4', 'ga'), 'G-ABC123DEF4');
  assert.equal(security.validateAnalyticsId("G-123');alert(1)//", 'ga'), null);
  assert.equal(security.validateAnalyticsId('123456789012345', 'fb'), '123456789012345');
  assert.equal(security.validateAnalyticsId('12345;alert(1)', 'fb'), null);
});

test('isDemoCheckoutAllowed is strictly forbidden in production or when Razorpay is configured', () => {
  const prevEnv = process.env.NODE_ENV;
  const prevDemo = process.env.ALLOW_DEMO_CHECKOUT;

  try {
    process.env.NODE_ENV = 'production';
    process.env.ALLOW_DEMO_CHECKOUT = 'true';
    assert.equal(security.isDemoCheckoutAllowed(false), false);

    process.env.NODE_ENV = 'development';
    process.env.ALLOW_DEMO_CHECKOUT = 'true';
    assert.equal(security.isDemoCheckoutAllowed(true), false);
    assert.equal(security.isDemoCheckoutAllowed(false), true);

    process.env.ALLOW_DEMO_CHECKOUT = 'false';
    assert.equal(security.isDemoCheckoutAllowed(false), false);
  } finally {
    process.env.NODE_ENV = prevEnv;
    process.env.ALLOW_DEMO_CHECKOUT = prevDemo;
  }
});

test('evaluateCoupon enforces active, date, min order, limits, and category/product scoping', () => {
  const base = {
    id: 'c1',
    code: 'SAVE10',
    type: 'percentage',
    value: 10,
    min_order_amount: 1000,
    usage_limit: 5,
    per_customer_limit: 1,
    times_used: 2,
    valid_from: new Date(Date.now() - 86400000).toISOString(),
    valid_to: new Date(Date.now() + 86400000).toISOString(),
    applicable_products: [],
    applicable_categories: ['cat-elec'],
    is_active: true,
    created_at: new Date().toISOString(),
  };

  // Valid for matching category
  const ok = security.evaluateCoupon({
    coupon: base,
    subtotal: 2000,
    items: [
      { product_id: 'p1', category_id: 'cat-elec', line_total: 1500 },
      { product_id: 'p2', category_id: 'cat-books', line_total: 500 },
    ],
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.discount, 150);

  // Per-customer limit reached
  const limitReached = security.evaluateCoupon({
    coupon: base,
    subtotal: 2000,
    customerUsageCount: 1,
  });
  assert.equal(limitReached.valid, false);

  // Wrong category
  const wrongCat = security.evaluateCoupon({
    coupon: base,
    subtotal: 2000,
    items: [{ product_id: 'p2', category_id: 'cat-books', line_total: 2000 }],
  });
  assert.equal(wrongCat.valid, false);

  // Inactive coupon
  assert.equal(
    security.evaluateCoupon({ coupon: { ...base, is_active: false }, subtotal: 2000 }).valid,
    false
  );

  // Fixed discount capped at subtotal
  const fixed = security.evaluateCoupon({
    coupon: { ...base, type: 'fixed', value: 5000, min_order_amount: 0, applicable_categories: [] },
    subtotal: 1200,
  });
  assert.equal(fixed.valid, true);
  assert.equal(fixed.discount, 1200);
});

test('Razorpay HMAC payment and webhook signature verification', () => {
  const prevSecret = process.env.RAZORPAY_KEY_SECRET;
  const prevWh = process.env.RAZORPAY_WEBHOOK_SECRET;

  try {
    process.env.RAZORPAY_KEY_SECRET = 'test_secret_key_for_unit_test';
    const orderId = 'order_Test123';
    const paymentId = 'pay_Test456';
    const sig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    assert.equal(
      razorpay.verifyRazorpayPaymentSignature({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: sig,
      }),
      true
    );
    assert.equal(
      razorpay.verifyRazorpayPaymentSignature({
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: sig.slice(0, -1) + (sig.endsWith('0') ? '1' : '0'),
      }),
      false
    );

    process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret_for_unit_test';
    const rawBody = JSON.stringify({ event: 'payment.captured' });
    const whSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');
    assert.equal(razorpay.verifyRazorpayWebhookSignature(rawBody, whSig), true);
    assert.equal(razorpay.verifyRazorpayWebhookSignature(rawBody, 'bad_sig'), false);
  } finally {
    process.env.RAZORPAY_KEY_SECRET = prevSecret;
    process.env.RAZORPAY_WEBHOOK_SECRET = prevWh;
  }
});
