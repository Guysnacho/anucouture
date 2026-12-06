-- LOCAL DEV ONLY placeholder data: the three launch product types with made-up
-- prices (USD, in cents). Replace with real products through the admin later.
-- Never run against production.
INSERT INTO products (id, slug, name, description, category, price_minor, currency, published) VALUES
 ('p_demo_buba',   'demo-buba',   'Demo Buba',   'Placeholder. A traditional Yoruba blouse in modern Ankara.', 'bubas',   8500, 'USD', 1),
 ('p_demo_bonnet', 'demo-bonnet', 'Demo Bonnet', 'Placeholder. A satin-lined Ankara bonnet.',                   'bonnets', 2800, 'USD', 1),
 ('p_demo_adire',  'demo-adire',  'Demo Adire',  'Placeholder. Hand-dyed Yoruba indigo adire.',                 'adires',  9500, 'USD', 1);

INSERT INTO variants (id, product_id, sku, size, color, stock, position) VALUES
 ('v_buba_s',  'p_demo_buba',   'DEMO-BUBA-S', 'S',        '', 5, 0),
 ('v_buba_m',  'p_demo_buba',   'DEMO-BUBA-M', 'M',        '', 3, 1),
 ('v_buba_l',  'p_demo_buba',   'DEMO-BUBA-L', 'L',        '', 0, 2),
 ('v_bonnet',  'p_demo_bonnet', 'DEMO-BON-OS', 'One size', '', 10, 0),
 ('v_adire_s', 'p_demo_adire',  'DEMO-ADI-S',  'S',        '', 2, 0),
 ('v_adire_m', 'p_demo_adire',  'DEMO-ADI-M',  'M',        '', 2, 1);
