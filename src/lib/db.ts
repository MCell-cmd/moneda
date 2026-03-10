import { supabase } from './supabase'

// Obtener tipo de cambio actual BRL/UYU
export async function getCurrentExchangeRate(from: string = 'BRL', to: string = 'UYU') {
  const { data, error } = await supabase
    .from('current_exchange_rates')
    .select('*')
    .eq('from_currency', from)
    .eq('to_currency', to)
    .single()

  if (error) throw error
  return data
}

// Buscar productos con precios en todas las tiendas
export async function searchProducts(query: string, limit = 20) {
  const { data, error } = await supabase
    .from('products')
    .select(`
      id, name, brand, unit, image_url,
      store_products (
        id, store_id, external_url,
        stores (id, name, chain, currency, country),
        latest_prices (price, currency, price_uyu, price_brl, is_on_sale, scraped_at)
      ),
      categories (name, slug)
    `)
    .textSearch('name', query, { config: 'spanish' })
    .eq('is_active', true)
    .limit(limit)

  if (error) throw error
  return data
}

// Obtener precios de un producto específico en todas las tiendas
export async function getProductPrices(productId: string) {
  const { data, error } = await supabase
    .from('store_products')
    .select(`
      id, external_url,
      stores (id, name, chain, type, currency, country, address),
      latest_prices (price, currency, price_uyu, price_brl, original_price, is_on_sale, scraped_at)
    `)
    .eq('product_id', productId)
    .eq('is_available', true)

  if (error) throw error
  return data
}

// Obtener descuentos activos para hoy
export async function getTodaysDiscounts() {
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
  const today = dayNames[new Date().getDay()]

  const { data, error } = await supabase
    .from('discounts')
    .select('*')
    .eq('is_active', true)
    .contains('valid_days', [today])
    .or(`valid_until.is.null,valid_until.gte.${new Date().toISOString().split('T')[0]}`)

  if (error) throw error
  return data ?? []
}

// Registrar búsqueda (analytics)
export async function logSearch(query: string, resultsCount: number, currency: string) {
  await supabase
    .from('search_logs')
    .insert({ query, results_count: resultsCount, user_currency: currency })
}
