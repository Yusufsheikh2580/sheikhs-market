-- ============================================================
-- Sheikh's Market Sample Seed Data (Supabase)
-- Run AFTER schema.sql
-- ============================================================

-- Site settings
insert into public.site_settings (
  site_name, tagline, contact_email, contact_phone, business_address,
  currency_code, currency_symbol, tax_rate, tax_inclusive,
  announcement_bar_active, announcement_bar_text, announcement_bar_link, announcement_bar_color,
  social_instagram, social_facebook, social_twitter
) values (
  'Sheikh's Market',
  'Objects of enduring utility and quiet form.',
  'concierge@Sheikh's Market-store.com',
  '+91 22 4000 1200',
  '14 Ballard Estate, Fort, Mumbai 400001',
  'INR',
  '₹',
  18.00,
  false,
  true,
  'Complimentary express shipping on orders over ₹5,000',
  '/products',
  '#1A1A1A',
  'https://instagram.com',
  'https://facebook.com',
  'https://x.com'
);

-- SEO settings
insert into public.seo_settings (
  meta_title_template,
  default_meta_description,
  robots_txt
) values (
  '{Page Title} | {Site Name}',
  'Curated minimalist apparel, leather goods, ceramics, and botanical essentials engineered for lasting calm.',
  E'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /account/\nDisallow: /checkout/'
);

-- Page SEO
insert into public.page_seo (page_slug, meta_title, meta_description) values
  ('home', 'Sheikh's Market — Objects of Quiet Form', 'Modern minimalist essentials crafted from honest materials.'),
  ('about', 'About Us', 'Our philosophy on material craft, longevity, and restrained design.'),
  ('contact', 'Contact', 'Speak with our Mumbai studio and client concierge.'),
  ('faq', 'Frequently Asked Questions', 'Answers on shipping, sizing, care, and returns.')
on conflict (page_slug) do nothing;

-- Hero slides
insert into public.hero_slides (image_url, heading, subheading, cta_text, cta_link, sort_order, is_active) values
  ('https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=2000&q=85', 'Quiet Form. Lasting Craft.', 'The Autumn / Winter collection — architectural tailoring, vegetable-tanned leather, and raw ceramic vessels.', 'Shop Collection', '/products', 1, true),
  ('https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=2000&q=85', 'Essential Merino Layers', 'Ultra-fine Australian merino knitted to drape effortlessly across shifting seasons.', 'Explore Knitwear', '/products?category=apparel', 2, true),
  ('https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=2000&q=85', 'Botanical Daily Rituals', 'Cold-pressed cedarwood, bergamot, and vetiver formulations bottled in amber glass.', 'Discover Apothecary', '/products?category=apothecary', 3, true);

-- Promo Banner
insert into public.promo_banners (title, subtitle, image_url, cta_text, cta_link, start_date, end_date, background_color, is_active) values (
  'Seasonal Archive — Up to 25% Off',
  'Select outerwear, leather carryalls, and stoneware objects for a limited window.',
  'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=1800&q=80',
  'Shop the Archive',
  '/products?sort=price-asc',
  now() - interval '1 day',
  now() + interval '14 days',
  '#1A1A1A',
  true
);

-- Shipping Methods
insert into public.shipping_methods (name, description, price, estimated_delivery, free_shipping_threshold, is_active, sort_order) values
  ('Standard Courier', 'Carbon-neutral ground shipping with full tracking', 250, '4–6 business days', 5000, true, 1),
  ('Express Air', 'Priority air dispatch for next-tier arrival', 550, '1–2 business days', null, true, 2),
  ('Studio Pickup', 'Collect in person from Ballard Estate, Mumbai', 0, 'Ready in 24 hours', null, true, 3);

-- Categories
insert into public.categories (name, slug, description, image_url, sort_order) values
  ('Apparel', 'apparel', 'Architectural silhouettes in merino, organic cotton, and brushed wool.', 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80', 1),
  ('Leather Goods', 'leather-goods', 'Full-grain vegetable-tanned totes, folios, and everyday carry.', 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80', 2),
  ('Home Objects', 'home-objects', 'Wheel-thrown ceramics, solid brass trays, and linen textiles.', 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&q=80', 3),
  ('Apothecary', 'apothecary', 'Botanical cleansers, oils, and sculptural home fragrances.', 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=80', 4),
  ('Timepieces', 'timepieces', 'Swiss-movement minimalist watches machined in brushed steel.', 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=900&q=80', 5)
on conflict (slug) do nothing;

-- Products (using category lookup)
insert into public.products (
  title, slug, short_description, description, category_id, price, sale_price, sku, stock_quantity, status, tags, specifications, total_sold, rating_avg, rating_count
) values
(
  'Merino Oversized Crewneck', 'merino-oversized-crewneck',
  'Heavyweight 5-gauge extra-fine merino knit with dropped shoulders.',
  '<p>Knitted from 100% RWS-certified extra-fine Australian merino wool, the Merino Oversized Crewneck balances warmth with breathability. Finished with double-ribbed trims and a relaxed architectural drape.</p>',
  (select id from public.categories where slug = 'apparel'),
  12500, 9950, 'ATL-APP-001', 24, 'active', array['new', 'merino', 'knitwear'],
  '{"Material": "100% Extra-Fine Merino Wool", "Weight": "5-Gauge Heavyweight", "Fit": "Relaxed / Drop Shoulder", "Origin": "Knitted in Biella, Italy", "Care": "Hand wash cold, dry flat"}'::jsonb,
  48, 4.9, 14
),
(
  'Structured Leather Tote', 'structured-leather-tote',
  'Full-grain Italian calfskin tote with raw suede interior and brass rivets.',
  '<p>Cut from a single hide of vegetable-tanned Tuscan leather that develops a deep patina with wear. Sized comfortably for a 16-inch laptop and daily essentials.</p>',
  (select id from public.categories where slug = 'leather-goods'),
  18900, null, 'ATL-LTH-002', 14, 'active', array['bestseller', 'leather', 'tote'],
  '{"Material": "Full-grain vegetable-tanned calfskin", "Dimensions": "38 × 32 × 13 cm", "Handle Drop": "24 cm", "Interior": "Unlined raw suede with zip pocket"}'::jsonb,
  72, 4.8, 22
),
(
  'Matte Stoneware Carafe Set', 'matte-stoneware-carafe-set',
  'Hand-thrown water carafe paired with two nesting tumblers.',
  '<p>Fired twice in high-iron clay and finished with a satin mineral glaze. Each piece bears subtle artisanal variations in tone and texture.</p>',
  (select id from public.categories where slug = 'home-objects'),
  4800, null, 'ATL-HOM-003', 32, 'active', array['new', 'ceramic', 'tableware'],
  '{"Material": "High-fired stoneware clay", "Capacity": "900 ml carafe / 220 ml cups", "Glaze": "Lead-free satin matte", "Care": "Dishwasher safe"}'::jsonb,
  39, 4.7, 9
),
(
  'Cedar & Vetiver Botanical Wash', 'cedar-vetiver-botanical-wash',
  'Low-foaming aromatic hand and body cleanser in UV-filtering glass.',
  '<p>Formulated with cold-pressed bergamot rind, Atlas cedarwood, and smoky Haitian vetiver. Gently cleanses without stripping natural skin moisture.</p>',
  (select id from public.categories where slug = 'apothecary'),
  2950, null, 'ATL-APO-004', 56, 'active', array['bestseller', 'apothecary', 'skincare'],
  '{"Volume": "500 ml / 16.9 fl oz", "Key Notes": "Cedarwood, Vetiver, Bergamot", "Formulation": "Vegan, sulfate-free", "Packaging": "Recyclable amber glass"}'::jsonb,
  94, 4.9, 31
),
(
  'Chronograph Field Watch 38mm', 'chronograph-field-watch-38mm',
  'Brushed 316L stainless steel case with domed sapphire crystal.',
  '<p>Inspired by mid-century observatory instruments. Powered by a Swiss Ronda quartz movement with a subtle stepped dial and Italian cordovan strap.</p>',
  (select id from public.categories where slug = 'timepieces'),
  28500, 24900, 'ATL-TMP-005', 7, 'active', array['new', 'limited', 'watch'],
  '{"Case": "38mm Brushed 316L Steel", "Crystal": "Domed Sapphire, AR Coated", "Movement": "Swiss Quartz Chronograph", "Water Resistance": "5 ATM / 50 meters"}'::jsonb,
  29, 5.0, 11
),
(
  'Organic Poplin Sheikh's Market Shirt', 'organic-poplin-Sheikh's Market-shirt',
  'Crisp high-density cotton shirt with mother-of-pearl buttons.',
  '<p>Tailored from long-staple organic cotton poplin with a clean concealed placket, gusseted side seams, and single-needle French stitching throughout.</p>',
  (select id from public.categories where slug = 'apparel'),
  7400, null, 'ATL-APP-006', 18, 'active', array['apparel', 'cotton', 'essentials'],
  '{"Material": "100% GOTS Organic Cotton Poplin", "Buttons": "Natural Mother-of-Pearl", "Fit": "Straight / Relaxed"}'::jsonb,
  41, 4.6, 8
),
(
  'Minimalist Card Folio', 'minimalist-card-folio',
  'Slim saddle-stitched leather sleeve holding up to 8 cards and folded notes.',
  '<p>Hand-burnished edges and waxed linen thread ensure the Minimalist Card Folio stays razor-thin in your trouser or coat pocket.</p>',
  (select id from public.categories where slug = 'leather-goods'),
  4200, null, 'ATL-LTH-007', 40, 'active', array['bestseller', 'leather', 'gift'],
  '{"Material": "Vegetable-tanned bridle leather", "Dimensions": "10 × 7.2 × 0.8 cm", "Capacity": "6–8 cards + folded bills"}'::jsonb,
  83, 4.8, 19
),
(
  'Smoked Amber Room Candle', 'smoked-amber-room-candle',
  'Hand-poured soy and beeswax blend in reusable stoneware vessel.',
  '<p>Burns cleanly for up to 60 hours, releasing layered notes of labdanum resin, dry hinoki wood, and warm cardamom spice.</p>',
  (select id from public.categories where slug = 'apothecary'),
  3600, null, 'ATL-APO-008', 8, 'active', array['new', 'candle', 'home'],
  '{"Weight": "280 g", "Burn Time": "60 Hours", "Wax": "Natural soy & beeswax blend", "Notes": "Amber, Hinoki, Cardamom"}'::jsonb,
  55, 4.9, 16
)
on conflict (slug) do nothing;

-- Product Images (2 images per product for hover crossfade!)
insert into public.product_images (product_id, image_url, sort_order, alt_text)
select p.id, v.url, v.sort_order, p.title
from (values
  ('merino-oversized-crewneck', 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80', 0),
  ('merino-oversized-crewneck', 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80', 1),
  ('structured-leather-tote', 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=1000&q=80', 0),
  ('structured-leather-tote', 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80', 1),
  ('matte-stoneware-carafe-set', 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=1000&q=80', 0),
  ('matte-stoneware-carafe-set', 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1000&q=80', 1),
  ('cedar-vetiver-botanical-wash', 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=1000&q=80', 0),
  ('cedar-vetiver-botanical-wash', 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=1000&q=80', 1),
  ('chronograph-field-watch-38mm', 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1000&q=80', 0),
  ('chronograph-field-watch-38mm', 'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=1000&q=80', 1),
  ('organic-poplin-Sheikh's Market-shirt', 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1000&q=80', 0),
  ('organic-poplin-Sheikh's Market-shirt', 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1000&q=80', 1),
  ('minimalist-card-folio', 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=1000&q=80', 0),
  ('minimalist-card-folio', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=80', 1),
  ('smoked-amber-room-candle', 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=1000&q=80', 0),
  ('smoked-amber-room-candle', 'https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?auto=format&fit=crop&w=1000&q=80', 1)
) as v(slug, url, sort_order)
join public.products p on p.slug = v.slug;

-- Sample Coupon
insert into public.coupons (code, type, value, min_order_amount, usage_limit, is_active, valid_from, valid_to) values
  ('WELCOME10', 'percentage', 10, 2000, 500, true, now() - interval '1 day', now() + interval '1 year'),
  ('FLAT500', 'fixed', 500, 5000, 200, true, now() - interval '1 day', now() + interval '6 months')
on conflict (code) do nothing;

-- Testimonials
insert into public.testimonials (author_name, author_role, rating, quote, sort_order, is_active) values
  ('Ananya Deshmukh', 'Architect, Mumbai', 5, 'Every object feels deliberately pared back to what matters. The stoneware carafe anchors our entire dining table.', 1, true),
  ('Rohan Kulkarni', 'Creative Director, Bengaluru', 5, 'The merino crewneck drapes like knitwear twice the price. Packaging alone felt like opening a gallery monograph.', 2, true),
  ('Maya Nair', 'Interior Stylist, New Delhi', 5, 'Ordered three times this year — the cedar wash and leather folio have quietly become daily fixtures.', 3, true);

-- Social / Instagram Feed
insert into public.social_posts (image_url, caption, post_url, sort_order, is_active) values
  ('https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=600&q=80', 'Autumn textures in raw merino.', 'https://instagram.com', 1, true),
  ('https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=600&q=80', 'Morning light on amber glass.', 'https://instagram.com', 2, true),
  ('https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=600&q=80', 'Wheel-thrown vessels from our studio.', 'https://instagram.com', 3, true),
  ('https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=600&q=80', 'Aged Tuscan leather study.', 'https://instagram.com', 4, true),
  ('https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=600&q=80', 'Precision in brushed steel.', 'https://instagram.com', 5, true),
  ('https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=600&q=80', 'Evening rituals with hinoki and amber.', 'https://instagram.com', 6, true);
