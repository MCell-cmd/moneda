-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLA: cities (ciudades/fronteras)
-- ============================================
CREATE TABLE cities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  country CHAR(2) NOT NULL CHECK (country IN ('UY', 'BR')),
  region TEXT, -- departamento/estado
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed data
INSERT INTO cities (name, country, region, latitude, longitude) VALUES
  ('Río Branco', 'UY', 'Cerro Largo', -32.9098, -53.3847),
  ('Jaguarão', 'BR', 'Rio Grande do Sul', -32.5669, -53.3794);

-- ============================================
-- TABLA: stores (tiendas/establecimientos)
-- ============================================
CREATE TABLE stores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  chain TEXT, -- Ta-Ta, El Dorado, Neutral, etc.
  type TEXT NOT NULL CHECK (type IN ('supermarket', 'freeshop', 'pharmacy', 'other')),
  country CHAR(2) NOT NULL CHECK (country IN ('UY', 'BR')),
  city_id UUID REFERENCES cities(id),
  currency CHAR(3) NOT NULL CHECK (currency IN ('UYU', 'BRL', 'USD')),
  address TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  website_url TEXT,
  scraper_source TEXT, -- 'vtex', 'woocommerce', 'sipc', 'manual', 'api'
  scraper_config JSONB, -- configuración específica del scraper
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed: tiendas de Río Branco
INSERT INTO stores (name, chain, type, country, currency, address, website_url, scraper_source) VALUES
  ('El Dorado Río Branco', 'El Dorado', 'supermarket', 'UY', 'UYU', 'Río Branco, Cerro Largo', 'https://www.eldorado.com.uy', 'vtex'),
  ('Ta-Ta Río Branco', 'Ta-Ta', 'supermarket', 'UY', 'UYU', 'Río Branco, Cerro Largo', 'https://www.tata.com.uy', 'manual'),
  ('Macro Mercado Río Branco', 'Macro Mercado', 'supermarket', 'UY', 'UYU', 'Río Branco, Cerro Largo', NULL, 'manual'),
  ('Neutral Free Shop Río Branco', 'Neutral', 'freeshop', 'UY', 'USD', 'Río Branco, Cerro Largo', 'https://www.neutral.com.uy', 'api'),
  ('DFA / Panda Free Shop', 'DFA', 'freeshop', 'UY', 'USD', 'General Artigas 293, Río Branco', 'https://www.dfauy.com', 'woocommerce');

-- ============================================
-- TABLA: categories (categorías de productos)
-- ============================================
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  parent_id UUID REFERENCES categories(id),
  icon TEXT -- nombre del icono lucide-react
);

INSERT INTO categories (name, slug, icon) VALUES
  ('Almacén', 'almacen', 'ShoppingCart'),
  ('Lácteos', 'lacteos', 'Milk'),
  ('Carnes', 'carnes', 'Beef'),
  ('Frutas y Verduras', 'frutas-verduras', 'Apple'),
  ('Limpieza', 'limpieza', 'Sparkles'),
  ('Perfumería', 'perfumeria', 'Spray'),
  ('Bebidas Alcohólicas', 'bebidas-alcoholicas', 'Wine'),
  ('Electrónica', 'electronica', 'Laptop'),
  ('Ropa y Calzado', 'ropa-calzado', 'Shirt'),
  ('Perfumes y Cosméticos', 'perfumes-cosmeticos', 'Package');

-- ============================================
-- TABLA: products (productos)
-- ============================================
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  brand TEXT,
  description TEXT,
  unit TEXT, -- '1kg', '500ml', 'un', etc.
  barcode TEXT, -- EAN/UPC
  category_id UUID REFERENCES categories(id),
  image_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_products_barcode ON products(barcode) WHERE barcode IS NOT NULL;
CREATE INDEX idx_products_name ON products USING gin(to_tsvector('spanish', name));

-- ============================================
-- TABLA: store_products (producto por tienda, con ID externo)
-- ============================================
CREATE TABLE store_products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_id UUID NOT NULL REFERENCES stores(id),
  product_id UUID NOT NULL REFERENCES products(id),
  external_id TEXT, -- ID del producto en el sistema de la tienda
  external_url TEXT, -- URL del producto en la tienda
  is_available BOOLEAN DEFAULT true,
  last_seen_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(store_id, external_id)
);

CREATE INDEX idx_store_products_store ON store_products(store_id);
CREATE INDEX idx_store_products_product ON store_products(product_id);

-- ============================================
-- TABLA: prices (historial de precios)
-- ============================================
CREATE TABLE prices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  store_product_id UUID NOT NULL REFERENCES store_products(id),
  price DECIMAL(12, 2) NOT NULL CHECK (price > 0),
  currency CHAR(3) NOT NULL,
  price_uyu DECIMAL(12, 2), -- precio convertido a UYU al momento del scrape
  price_brl DECIMAL(12, 2), -- precio convertido a BRL al momento del scrape
  original_price DECIMAL(12, 2), -- precio sin descuento (si aplica)
  is_on_sale BOOLEAN DEFAULT false,
  scraped_at TIMESTAMPTZ DEFAULT NOW(),
  source TEXT DEFAULT 'scraper' -- 'scraper', 'manual', 'api', 'crowdsource'
);

-- Índice para queries de precio más reciente por producto
CREATE INDEX idx_prices_store_product_time ON prices(store_product_id, scraped_at DESC);
CREATE INDEX idx_prices_scraped_at ON prices(scraped_at DESC);

-- Vista materializada: precio más reciente por store_product
CREATE MATERIALIZED VIEW latest_prices AS
SELECT DISTINCT ON (store_product_id)
  sp.id AS store_product_id,
  sp.store_id,
  sp.product_id,
  sp.external_url,
  p.price,
  p.currency,
  p.price_uyu,
  p.price_brl,
  p.original_price,
  p.is_on_sale,
  p.scraped_at,
  p.source
FROM store_products sp
JOIN prices p ON p.store_product_id = sp.id
ORDER BY store_product_id, scraped_at DESC;

CREATE UNIQUE INDEX ON latest_prices(store_product_id);

-- ============================================
-- TABLA: exchange_rates (historial de tipo de cambio)
-- ============================================
CREATE TABLE exchange_rates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_currency CHAR(3) NOT NULL,
  to_currency CHAR(3) NOT NULL,
  rate DECIMAL(16, 8) NOT NULL,
  buy_rate DECIMAL(16, 8), -- cotización compra
  sell_rate DECIMAL(16, 8), -- cotización venta
  source TEXT NOT NULL, -- 'bcb', 'dolarapi', 'bcu'
  recorded_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_exchange_rates_pair_time ON exchange_rates(from_currency, to_currency, recorded_at DESC);

-- Vista: tipo de cambio más reciente
CREATE VIEW current_exchange_rates AS
SELECT DISTINCT ON (from_currency, to_currency)
  from_currency,
  to_currency,
  rate,
  buy_rate,
  sell_rate,
  source,
  recorded_at
FROM exchange_rates
ORDER BY from_currency, to_currency, recorded_at DESC;

-- ============================================
-- TABLA: discounts (descuentos bancarios - BROU, etc.)
-- ============================================
CREATE TABLE discounts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  bank TEXT NOT NULL, -- 'BROU', 'BHU', etc.
  card_type TEXT, -- 'Recompensa Mastercard', 'Visa', etc.
  discount_percent DECIMAL(5, 2) NOT NULL,
  max_discount_amount DECIMAL(12, 2), -- tope mensual en UYU
  valid_days TEXT[] NOT NULL, -- ['monday', 'tuesday', etc.]
  store_ids UUID[], -- NULL = todos los supermercados en scope
  scope_description TEXT, -- 'Supermercados de Cerro Largo'
  valid_from DATE,
  valid_until DATE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed: descuentos BROU vigentes (válidos hasta 30/04/2026)
INSERT INTO discounts (name, bank, card_type, discount_percent, max_discount_amount, valid_days, scope_description, valid_until) VALUES
  (
    '30% BROU Cerro Largo',
    'BROU',
    'Recompensa Mastercard Crédito',
    30.00,
    NULL,
    ARRAY['monday', 'wednesday'],
    'Supermercados, almacenes y carnicerías de Cerro Largo',
    '2026-04-30'
  ),
  (
    '10% BROU Nacional',
    'BROU',
    'Recompensa Mastercard',
    10.00,
    2000.00,
    ARRAY['tuesday', 'thursday'],
    'Ta-Ta, El Dorado, Macro Mercado, Tienda Inglesa, Red Express',
    '2026-04-30'
  );

-- ============================================
-- TABLA: search_logs (analytics de búsquedas)
-- ============================================
CREATE TABLE search_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query TEXT NOT NULL,
  results_count INT DEFAULT 0,
  user_currency TEXT DEFAULT 'UYU',
  searched_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE exchange_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE discounts ENABLE ROW LEVEL SECURITY;

-- Todos pueden leer datos públicos
CREATE POLICY "Public read access" ON stores FOR SELECT USING (true);
CREATE POLICY "Public read access" ON products FOR SELECT USING (true);
CREATE POLICY "Public read access" ON prices FOR SELECT USING (true);
CREATE POLICY "Public read access" ON exchange_rates FOR SELECT USING (true);
CREATE POLICY "Public read access" ON discounts FOR SELECT USING (true);

-- Solo service role puede escribir
CREATE POLICY "Service role write" ON stores FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role write" ON products FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role write" ON prices FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role write" ON exchange_rates FOR ALL USING (auth.role() = 'service_role');

-- ============================================
-- FUNCIÓN: refrescar vista materializada
-- ============================================
CREATE OR REPLACE FUNCTION refresh_latest_prices()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY latest_prices;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
