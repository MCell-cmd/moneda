import { createClient } from '@supabase/supabase-js'
import 'dotenv/config'

const supabaseUrl = process.env.SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env vars')
}

export const supabase = createClient(supabaseUrl, supabaseKey)

// Upsert productos y precios de un scrape
export async function saveScrapeResults(storeId: string, products: any[], prices: any[], exchangeRates: { BRL_UYU: number; USD_UYU: number }) {
  console.log(`Saving ${products.length} products for store ${storeId}`)

  for (const product of products) {
    // 1. Upsert producto global
    const { data: existingProduct } = await supabase
      .from('products')
      .select('id')
      .eq('name', product.name)
      .eq('brand', product.brand ?? '')
      .maybeSingle()

    let productId = existingProduct?.id

    if (!productId) {
      const { data: newProduct, error } = await supabase
        .from('products')
        .insert({
          name: product.name,
          brand: product.brand,
          unit: product.unit,
          barcode: product.barcode,
          image_url: product.imageUrl,
        })
        .select('id')
        .single()

      if (error) {
        console.error(`Error inserting product ${product.name}:`, error.message)
        continue
      }
      productId = newProduct.id
    }

    // 2. Upsert store_product
    const { data: sp, error: spError } = await supabase
      .from('store_products')
      .upsert({
        store_id: storeId,
        product_id: productId,
        external_id: product.externalId,
        external_url: product.externalUrl,
        is_available: true,
        last_seen_at: new Date().toISOString(),
      }, { onConflict: 'store_id,external_id' })
      .select('id')
      .single()

    if (spError || !sp) {
      console.error(`Error upserting store_product:`, spError?.message)
      continue
    }

    // 3. Insertar precio
    const priceData = prices.find(p => p.externalId === product.externalId)
    if (priceData) {
      const priceUYU = priceData.currency === 'UYU' ? priceData.price :
        priceData.currency === 'BRL' ? priceData.price * exchangeRates.BRL_UYU :
        priceData.price * exchangeRates.USD_UYU

      const priceBRL = priceData.currency === 'BRL' ? priceData.price :
        priceData.price / exchangeRates.BRL_UYU

      await supabase.from('prices').insert({
        store_product_id: sp.id,
        price: priceData.price,
        currency: priceData.currency,
        price_uyu: Math.round(priceUYU * 100) / 100,
        price_brl: Math.round(priceBRL * 100) / 100,
        original_price: priceData.originalPrice,
        is_on_sale: priceData.isOnSale ?? false,
        source: 'scraper',
      })
    }
  }

  // Refrescar vista materializada
  await supabase.rpc('refresh_latest_prices')
  console.log(`Done saving results for store ${storeId}`)
}
