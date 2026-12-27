import type { Coupon } from '@/types';

const SAFE_TAGS = new Set([
  'p',
  'br',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'blockquote',
  'code',
  'pre',
  'hr',
  'a',
  'span',
  'sub',
  'sup',
]);

const VOID_TAGS = new Set(['br', 'hr']);

const DROP_CONTENT_TAGS = [
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'applet',
  'svg',
  'math',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'noscript',
  'template',
  'link',
  'meta',
  'base',
];

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);?/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&colon;/gi, ':')
    .replace(/&tab;/gi, '\t')
    .replace(/&newline;/gi, '\n')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isSafeHref(rawHref: string): boolean {
  const decoded = decodeHtmlEntities(rawHref)
    // Remove ASCII whitespace and control characters used to obfuscate protocols
    .replace(/[\u0000-\u0020\u007f]+/g, '')
    .trim()
    .toLowerCase();

  if (!decoded) return false;
  if (decoded.startsWith('#')) return true;
  if (decoded.startsWith('/') && !decoded.startsWith('//') && !decoded.startsWith('/\\')) {
    return true;
  }
  return (
    decoded.startsWith('https://') ||
    decoded.startsWith('http://') ||
    decoded.startsWith('mailto:')
  );
}

/**
 * Strict allowlist HTML sanitizer for rich text product descriptions (TipTap output).
 * Works safely in both Node SSR and browser environments without jsdom.
 */
export function sanitizeHtml(input: string | null | undefined): string {
  if (!input) return '';

  let html = String(input);

  // Strip HTML comments (including conditional comments)
  html = html.replace(/<!--[\s\S]*?-->/g, '');

  // Iteratively drop dangerous tags along with their inner content (handles nesting like <scr<script>ipt>)
  const dropPattern = new RegExp(
    `<\\s*(${DROP_CONTENT_TAGS.join('|')})\\b[^>]*>[\\s\\S]*?<\\s*\\/\\s*\\1\\s*>`,
    'gi'
  );
  const dropSelfPattern = new RegExp(
    `<\\s*\\/?\\s*(${DROP_CONTENT_TAGS.join('|')})\\b[^>]*>`,
    'gi'
  );

  let prev = '';
  let passes = 0;
  while (html !== prev && passes < 5) {
    prev = html;
    html = html.replace(dropPattern, '');
    html = html.replace(dropSelfPattern, '');
    passes++;
  }

  // Filter every remaining tag against the strict allowlist
  html = html.replace(/<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (_match, slash, rawTag, rawAttrs) => {
    const tag = String(rawTag).toLowerCase();
    if (!SAFE_TAGS.has(tag)) {
      return '';
    }

    if (slash) {
      return VOID_TAGS.has(tag) ? '' : `</${tag}>`;
    }

    if (VOID_TAGS.has(tag)) {
      return `<${tag} />`;
    }

    if (tag !== 'a') {
      return `<${tag}>`;
    }

    // Only allow safe attributes on <a>
    const safeAttrs: string[] = [];
    const attrRegex = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let attrMatch: RegExpExecArray | null;
    let hasBlankTarget = false;

    while ((attrMatch = attrRegex.exec(String(rawAttrs || ''))) !== null) {
      const name = attrMatch[1].toLowerCase();
      const value = attrMatch[2] ?? attrMatch[3] ?? attrMatch[4] ?? '';

      if (name === 'href') {
        const cleaned = value.trim();
        if (isSafeHref(cleaned)) {
          safeAttrs.push(`href="${escapeAttr(decodeHtmlEntities(cleaned).trim())}"`);
        }
      } else if (name === 'title') {
        safeAttrs.push(`title="${escapeAttr(value)}"`);
      } else if (name === 'target' && value.trim().toLowerCase() === '_blank') {
        hasBlankTarget = true;
        safeAttrs.push('target="_blank"');
      }
    }

    if (hasBlankTarget) {
      safeAttrs.push('rel="noopener noreferrer"');
    }

    return safeAttrs.length > 0 ? `<a ${safeAttrs.join(' ')}>` : '<a>';
  });

  // Escape any stray unmatched '<' characters that could confuse HTML parsers
  return html.replace(/<(?![a-zA-Z/])/g, '&lt;');
}

/**
 * Ensures OAuth/login redirect targets are strictly same-origin relative paths.
 */
export function sanitizeRedirectPath(
  next: string | null | undefined,
  fallback = '/account'
): string {
  if (!next || typeof next !== 'string') return fallback;
  const trimmed = next.trim();
  if (!trimmed.startsWith('/')) return fallback;
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(trimmed)) return fallback;

  try {
    const parsed = new URL(trimmed, 'http://localhost');
    if (parsed.origin !== 'http://localhost') return fallback;
    if (parsed.pathname.startsWith('//')) return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Strips PostgREST filter delimiters and control characters from user search input.
 */
export function sanitizeSearchQuery(
  raw: string | null | undefined,
  maxLength = 80
): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    // Remove PostgREST logic/operator delimiters: comma, parens, dot, colon, quotes, backslash, wildcard, semicolon
    .replace(/[,().:"'\\;%*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Validates GA4 or Meta Pixel IDs before interpolation into inline <Script> tags.
 */
export function validateAnalyticsId(
  raw: string | null | undefined,
  type: 'ga' | 'fb'
): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (type === 'ga') {
    return /^(G|UA|AW|GT)-[A-Z0-9-]+$/i.test(trimmed) ? trimmed : null;
  }
  return /^\d{5,25}$/.test(trimmed) ? trimmed : null;
}

/**
 * Demo checkout is NEVER allowed in production or when Razorpay is configured.
 * Requires explicit opt-in via ALLOW_DEMO_CHECKOUT=true on the server.
 */
export function isDemoCheckoutAllowed(razorpayConfigured: boolean): boolean {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.ALLOW_DEMO_CHECKOUT === 'true' &&
    !razorpayConfigured
  );
}

export interface CouponEvaluationResult {
  valid: boolean;
  discount: number;
  error?: string;
}

/**
 * Pure coupon validation and discount calculation helper.
 */
export function evaluateCoupon(params: {
  coupon: Coupon;
  subtotal: number;
  items?: { product_id: string; category_id?: string | null; line_total: number }[];
  customerUsageCount?: number;
  nowMs?: number;
}): CouponEvaluationResult {
  const { coupon, subtotal, items, customerUsageCount = 0, nowMs = Date.now() } = params;

  if (!coupon.is_active) {
    return { valid: false, discount: 0, error: 'This coupon is no longer active.' };
  }
  if (coupon.valid_from && new Date(coupon.valid_from).getTime() > nowMs) {
    return { valid: false, discount: 0, error: 'This coupon is not active yet.' };
  }
  if (coupon.valid_to && new Date(coupon.valid_to).getTime() < nowMs) {
    return { valid: false, discount: 0, error: 'This coupon has expired.' };
  }
  if (coupon.usage_limit !== null && coupon.usage_limit !== undefined && coupon.times_used >= coupon.usage_limit) {
    return { valid: false, discount: 0, error: 'Coupon usage limit reached.' };
  }
  if (
    coupon.per_customer_limit !== null &&
    coupon.per_customer_limit !== undefined &&
    customerUsageCount >= coupon.per_customer_limit
  ) {
    return { valid: false, discount: 0, error: 'You have already reached the usage limit for this coupon.' };
  }

  const safeSubtotal = Math.max(0, Number(subtotal || 0));
  if (safeSubtotal < Number(coupon.min_order_amount || 0)) {
    return {
      valid: false,
      discount: 0,
      error: `Minimum order of ${coupon.min_order_amount} required.`,
    };
  }

  let eligibleAmount = safeSubtotal;
  const hasProductScope = Array.isArray(coupon.applicable_products) && coupon.applicable_products.length > 0;
  const hasCategoryScope = Array.isArray(coupon.applicable_categories) && coupon.applicable_categories.length > 0;

  if (items && (hasProductScope || hasCategoryScope)) {
    eligibleAmount = items.reduce((sum, item) => {
      const productMatch = hasProductScope && coupon.applicable_products.includes(item.product_id);
      const categoryMatch =
        hasCategoryScope && Boolean(item.category_id && coupon.applicable_categories.includes(item.category_id));
      return productMatch || categoryMatch ? sum + Math.max(0, item.line_total) : sum;
    }, 0);

    if (eligibleAmount <= 0) {
      return { valid: false, discount: 0, error: 'This coupon does not apply to the items in your bag.' };
    }
  }

  const rawDiscount =
    coupon.type === 'percentage'
      ? Math.round((eligibleAmount * Number(coupon.value)) / 100)
      : Number(coupon.value);

  const discount = Math.max(0, Math.min(eligibleAmount, rawDiscount));
  return { valid: true, discount: Math.round(discount * 100) / 100 };
}

export function roundCurrency(value: number): number {
  return Math.round((Number.isFinite(value) ? value : 0) * 100) / 100;
}
