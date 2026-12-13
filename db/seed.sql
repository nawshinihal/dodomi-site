-- ==========================================================================
-- DODOMI VENTURES LIMITED (LABS & GOODS) — Initial 6 Product SKUs Seed
-- Idempotent: skips SKUs that already exist so admin price/stock edits are
-- preserved, while safely upgrading legacy .jpg URLs to optimized .webp pairs.
-- ==========================================================================

INSERT INTO products (
  sku, slug, group_key, name, variant_label, category, subcategory, size_label,
  price, stock_qty, image_url, thumbnail_url, image_transform,
  summary, composition_label, composition, usage_label, usage_guide,
  specs_json, benefits_json, is_active, sort_order
)
VALUES
  (
    'DGD-001',
    'cat-litter',
    'cat-litter',
    'Dodomi Cat Litter',
    NULL,
    'Pet Supplies',
    'Litter & Hygiene',
    '10L Pack',
    650,
    50,
    '/images/cat-litter-main.webp',
    '/images/cat-litter-thumb.webp',
    'none',
    'Premium 10L natural bentonite cat litter engineered for rapid clumping, low airborne dust, and strong everyday odor control.',
    'Material & Highlights',
    '100% natural bentonite clay granules processed for rapid moisture absorption, reduced dust dispersion, antibacterial hygiene, and long-lasting deodorization.',
    'Usage & Care Guide',
    'Pour a 6–8 cm layer of Dodomi Cat Litter into a clean, dry litter tray. Scoop solid clumps daily and top up with fresh litter to maintain depth. Refresh the entire tray periodically for best odor control.',
    '[{"label":"Volume","value":"10L Bag"},{"label":"Material","value":"Natural Bentonite"},{"label":"Performance","value":"Low Dust"}]'::jsonb,
    '["Fast-clumping granules lock moisture quickly for clean, effortless scooping","Low-dust natural bentonite helps keep paws, floors, and airways clean","Strong deodorization and antibacterial formula controls litter box odors"]'::jsonb,
    TRUE,
    10
  ),
  (
    'DGD-002-TUNA',
    'cat-treats-tuna',
    'cat-treats',
    'Dodomi Cat Treats',
    'Tuna',
    'Pet Supplies',
    'Food & Treats',
    '15g Sachet',
    180,
    50,
    '/images/cat-treats-tuna-main.webp',
    '/images/cat-treats-tuna-thumb.webp',
    'flip-180',
    'Tuna (15g) — High-nutrition creamy lickable cat treat formulated for hair & skin support.',
    'Flavor Profile & Nutrition',
    'Creamy Tuna lickable cat treat (15g) made with savory tuna puree and skin-and-coat supporting nutrients for daily rewarding and bonding.',
    'Feeding Guide',
    'Tear open the top of the 15g sachet and squeeze gently to feed directly by hand, serve in a clean dish, or drizzle over dry food. Feed as a treat alongside a balanced diet and always keep fresh water available.',
    '[{"label":"Flavor","value":"Tuna"},{"label":"Net Weight","value":"15g Sachet"},{"label":"Focus","value":"Hair & Skin"}]'::jsonb,
    '["High-nutrition tuna recipe loved by picky eaters and indoor cats alike","Formulated to support soft, shiny fur and everyday skin health","Smooth lickable puree helps encourage hydration alongside daily meals"]'::jsonb,
    TRUE,
    20
  ),
  (
    'DGD-002-CHICKEN',
    'cat-treats-chicken',
    'cat-treats',
    'Dodomi Cat Treats',
    'Chicken',
    'Pet Supplies',
    'Food & Treats',
    '15g Sachet',
    180,
    50,
    '/images/cat-treats-chicken-main.webp',
    '/images/cat-treats-chicken-thumb.webp',
    'none',
    'Chicken (15g) — Digestible protein lickable cat treat crafted for gentle intestinal support.',
    'Flavor Profile & Nutrition',
    'Creamy Chicken lickable cat treat (15g) crafted with tender, digestible chicken protein tailored for gentle intestinal support and high palatability.',
    'Feeding Guide',
    'Tear open the 15g stick and serve directly by hand, on a plate, or mixed into regular meals. Offer as a complementary snack and keep clean drinking water accessible at all times.',
    '[{"label":"Flavor","value":"Chicken"},{"label":"Net Weight","value":"15g Sachet"},{"label":"Focus","value":"Digestion"}]'::jsonb,
    '["Gentle, easily digestible chicken protein suitable for sensitive stomachs","Formulated to provide everyday intestinal and digestive support","Portion-controlled 15g sachet stays fresh with zero mess"]'::jsonb,
    TRUE,
    21
  ),
  (
    'DGD-002-SALMON',
    'cat-treats-salmon',
    'cat-treats',
    'Dodomi Cat Treats',
    'Salmon',
    'Pet Supplies',
    'Food & Treats',
    '15g Sachet',
    180,
    50,
    '/images/cat-treats-salmon-main.webp',
    '/images/cat-treats-salmon-thumb.webp',
    'none',
    'Salmon (15g) — Omega-3 rich lickable cat treat formulated for daily immune support.',
    'Flavor Profile & Nutrition',
    'Creamy Salmon lickable cat treat (15g) rich in Omega-3 fatty acids to support natural immunity, healthy skin, and everyday feline energy.',
    'Feeding Guide',
    'Open the 15g sachet and squeeze slowly for hand-feeding, or serve over kibble as an appetizing topper. Intended as a treat alongside complete daily meals.',
    '[{"label":"Flavor","value":"Salmon"},{"label":"Net Weight","value":"15g Sachet"},{"label":"Focus","value":"Immune & Omega-3"}]'::jsonb,
    '["Naturally rich in Omega-3 fatty acids to support healthy immune function","Creamy salmon taste cats eagerly lick straight from the sachet","Convenient 15g single-serve pack for home or travel"]'::jsonb,
    TRUE,
    22
  ),
  (
    'DGD-003',
    'cat-wet-food',
    'cat-wet-food',
    'Dodomi Cat Wet Food',
    NULL,
    'Pet Supplies',
    'Food & Treats',
    '85g Pouch',
    140,
    50,
    '/images/cat-wet-food-main.webp',
    '/images/cat-wet-food-thumb.webp',
    'rotate-90',
    'Moisture-rich, balanced daily wet food made with real fish in savory jelly to keep adult cats hydrated, nourished, and satisfied.',
    'Nutrition & Highlights',
    'Real tuna in tender savory jelly formulated for adult cats to provide complete daily nourishment, essential moisture, and heart and brain support.',
    'Feeding Guide',
    'Serve at room temperature straight from the 85g pouch as a complete meal or alongside dry kibble. Refrigerate any unused portion and use within 48 hours. Always provide fresh drinking water.',
    '[{"label":"Net Weight","value":"85g Pouch"},{"label":"Recipe","value":"Tuna in Jelly"},{"label":"Life Stage","value":"Adult Cats"}]'::jsonb,
    '["Moisture-rich jelly formula helps support healthy daily hydration","Balanced daily nutrition made with real tuna for adult cats","Formulated to support healthy heart function and cognitive wellness"]'::jsonb,
    TRUE,
    30
  ),
  (
    'DGD-004',
    'cat-wet-snack',
    'cat-wet-snack',
    'Dodomi Cat Wet Snack',
    NULL,
    'Pet Supplies',
    'Food & Treats',
    '100g Spout',
    160,
    50,
    '/images/cat-wet-snack-main.webp',
    '/images/cat-wet-snack-thumb.webp',
    'rotate-90',
    'Creamy, high-palatability wet snack reward in a convenient resealable 100g spout pouch for effortless hand-feeding, training, or meal topping.',
    'Snack Profile & Care',
    'High-protein 100% natural creamy tuna wet snack (100g) crafted to support digestive comfort, healthy fur, and urinary tract wellness.',
    'Serving & Storage',
    'Unscrew the spout cap and squeeze onto a spoon, dish, or directly over meals as a rewarding snack. Reseal tightly after opening, refrigerate, and consume within 2–3 days.',
    '[{"label":"Net Weight","value":"100g Spout"},{"label":"Flavor","value":"Tuna"},{"label":"Formula","value":"High Protein"}]'::jsonb,
    '["Rich, creamy tuna texture cats love for bonding and reward moments","High-protein 100% natural recipe supporting coat, digestion & urinary care","Twist-cap spout keeps portions fresh between servings with zero mess"]'::jsonb,
    TRUE,
    40
  )
ON CONFLICT (sku) DO NOTHING;

-- Migrate existing seeded SKUs from legacy .jpg paths to optimized .webp pairs
UPDATE products
SET image_url = '/images/cat-litter-main.webp',
    thumbnail_url = '/images/cat-litter-thumb.webp'
WHERE sku = 'DGD-001' AND (thumbnail_url IS NULL OR image_url LIKE '%.jpg');

UPDATE products
SET image_url = '/images/cat-treats-tuna-main.webp',
    thumbnail_url = '/images/cat-treats-tuna-thumb.webp'
WHERE sku = 'DGD-002-TUNA' AND (thumbnail_url IS NULL OR image_url LIKE '%.jpg');

UPDATE products
SET image_url = '/images/cat-treats-chicken-main.webp',
    thumbnail_url = '/images/cat-treats-chicken-thumb.webp'
WHERE sku = 'DGD-002-CHICKEN' AND (thumbnail_url IS NULL OR image_url LIKE '%.jpg');

UPDATE products
SET image_url = '/images/cat-treats-salmon-main.webp',
    thumbnail_url = '/images/cat-treats-salmon-thumb.webp'
WHERE sku = 'DGD-002-SALMON' AND (thumbnail_url IS NULL OR image_url LIKE '%.jpg');

UPDATE products
SET image_url = '/images/cat-wet-food-main.webp',
    thumbnail_url = '/images/cat-wet-food-thumb.webp'
WHERE sku = 'DGD-003' AND (thumbnail_url IS NULL OR image_url LIKE '%.jpg');

UPDATE products
SET image_url = '/images/cat-wet-snack-main.webp',
    thumbnail_url = '/images/cat-wet-snack-thumb.webp'
WHERE sku = 'DGD-004' AND (thumbnail_url IS NULL OR image_url LIKE '%.jpg');

-- Migrate legacy product categories into canonical 2-level Category -> Subcategory hierarchy
UPDATE products
SET category = 'Pet Supplies',
    subcategory = 'Litter & Hygiene'
WHERE category NOT IN ('Pet Supplies', 'Apparel', 'Accessories', 'Tech & Gadgets')
  AND (
    UPPER(category) LIKE '%LITTER%'
    OR UPPER(category) LIKE '%HYGIENE%'
    OR UPPER(category) LIKE '%GROOM%'
    OR LOWER(name) LIKE '%litter%'
  );

UPDATE products
SET category = 'Pet Supplies',
    subcategory = 'Health & Wellness'
WHERE category NOT IN ('Pet Supplies', 'Apparel', 'Accessories', 'Tech & Gadgets')
  AND (
    LOWER(name) LIKE '%vitamin%'
    OR LOWER(name) LIKE '%supplement%'
    OR LOWER(name) LIKE '%medicine%'
    OR UPPER(category) LIKE '%HEALTH%'
    OR UPPER(category) LIKE '%WELLNESS%'
  );

UPDATE products
SET category = 'Pet Supplies',
    subcategory = 'Toys & Apparel'
WHERE category NOT IN ('Pet Supplies', 'Apparel', 'Accessories', 'Tech & Gadgets')
  AND (
    LOWER(name) LIKE '%toy%'
    OR LOWER(name) LIKE '%collar%'
    OR LOWER(name) LIKE '%harness%'
    OR UPPER(category) LIKE '%TOY%'
  );

UPDATE products
SET category = 'Pet Supplies',
    subcategory = 'Food & Treats'
WHERE category NOT IN ('Pet Supplies', 'Apparel', 'Accessories', 'Tech & Gadgets');
