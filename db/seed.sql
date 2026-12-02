INSERT INTO products (slug, name, description, category, base_price, lead_time_days) VALUES
  ('pinata-estrella', 'Piñata Estrella', 'Clásica, con flecos de papel de colores.', 'cumpleaños', 15000, 7),
  ('pinata-unicornio', 'Piñata Unicornio', 'Unicornio con crin de papel metalizado.', 'temáticas', 22000, 10),
  ('pinata-boda-corazon', 'Piñata Corazón', 'Pensada para bodas y eventos, en tonos pastel.', 'bodas', 18000, 8);

INSERT INTO product_options (product_id, name, kind, price_delta, choices) VALUES
  -- Estrella
  (1, 'Tamaño', 'select', 0, '[
    {"label":"Chica","price_delta":0},
    {"label":"Mediana","price_delta":4000},
    {"label":"Grande","price_delta":9000}
  ]'),
  (1, 'Relleno', 'select', 0, '[
    {"label":"Caramelos","price_delta":2000},
    {"label":"Juguetes","price_delta":3500}
  ]'),
  (1, 'Nombre impreso', 'text', 1500, NULL),
  -- Unicornio
  (2, 'Color de crin', 'select', 0, '[
    {"label":"Rosa","price_delta":0},
    {"label":"Violeta","price_delta":0},
    {"label":"Arcoíris","price_delta":3000}
  ]'),
  (2, 'Tamaño', 'select', 0, '[
    {"label":"Mediana","price_delta":0},
    {"label":"Grande","price_delta":8000}
  ]'),
  -- Corazón
  (3, 'Colores', 'select', 0, '[
    {"label":"Pastel","price_delta":0},
    {"label":"Blanco y dorado","price_delta":5000}
  ]'),
  (3, 'Edad o frase', 'text', 2000, NULL);