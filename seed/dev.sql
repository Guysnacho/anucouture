-- LOCAL DEV ONLY placeholder data: the three launch product types with made-up
-- prices (USD, in cents), sizes and photos. Replace with real products through the
-- admin later. Never run against production.
-- Photos: seed/dev.sql only lists their keys; `yarn db:seed:images` generates the
-- placeholder pictures and uploads them to the LOCAL R2 bucket.
INSERT INTO products (id, slug, name, description, category, collection, price_minor, currency, size_guide, published) VALUES
 ('p_demo_buba',   'demo-buba',   'Demo Buba',   'Placeholder. A traditional Yoruba blouse, reimagined in modern Ankara. Pair it with an iro and gele for the full look.', 'bubas',   'launch', 8500, 'USD', 'Placeholder size guide.' || char(10) || 'S: bust 86-90 cm' || char(10) || 'M: bust 91-96 cm' || char(10) || 'L: bust 97-102 cm', 1),
 ('p_demo_bonnet', 'demo-bonnet', 'Demo Bonnet', 'Placeholder. A satin-lined Ankara bonnet that protects your hair and still turns heads.',                                   'bonnets', 'launch', 2800, 'USD', NULL, 1),
 ('p_demo_adire',  'demo-adire',  'Demo Adire',  'Placeholder. Hand-dyed Yoruba indigo adire with a story in every pattern.',                                                  'adires',  NULL,     9500, 'USD', NULL, 1);

INSERT INTO variants (id, product_id, sku, size, color, stock, position) VALUES
 ('v_buba_s',  'p_demo_buba',   'DEMO-BUBA-S', 'S',        '', 5, 0),
 ('v_buba_m',  'p_demo_buba',   'DEMO-BUBA-M', 'M',        '', 3, 1),
 ('v_buba_l',  'p_demo_buba',   'DEMO-BUBA-L', 'L',        '', 0, 2),
 ('v_bonnet',  'p_demo_bonnet', 'DEMO-BON-OS', 'One size', '', 10, 0),
 ('v_adire_s', 'p_demo_adire',  'DEMO-ADI-S',  'S',        '', 2, 0),
 ('v_adire_m', 'p_demo_adire',  'DEMO-ADI-M',  'M',        '', 2, 1);

INSERT INTO product_images (id, product_id, r2_key, alt, position) VALUES
 ('img_buba_1',   'p_demo_buba',   'demo/demo-buba-1.svg',   'Demo Buba, front',  0),
 ('img_buba_2',   'p_demo_buba',   'demo/demo-buba-2.svg',   'Demo Buba, detail', 1),
 ('img_bonnet_1', 'p_demo_bonnet', 'demo/demo-bonnet-1.svg', 'Demo Bonnet',       0),
 ('img_bonnet_2', 'p_demo_bonnet', 'demo/demo-bonnet-2.svg', 'Demo Bonnet, detail', 1),
 ('img_adire_1',  'p_demo_adire',  'demo/demo-adire-1.svg',  'Demo Adire',        0),
 ('img_adire_2',  'p_demo_adire',  'demo/demo-adire-2.svg',  'Demo Adire, detail', 1);
