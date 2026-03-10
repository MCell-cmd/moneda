import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export const revalidate = 300

export async function GET(
  _req: NextRequest,
  { params }: { params: { productId: string } }
) {
  const { productId } = params

  const { data: product } = await supabase
    .from('products')
    .select('id, name, brand, unit, image_url, categories(name, slug)')
    .eq('id', productId)
    .single()

  if (!product) {
    return NextResponse.json({ error: 'Producto no encontrado' }, { status: 404 })
  }

  const { data: storeProducts } = await supabase
    .from('store_products')
    .select(`
      id, external_url,
      stores (id, name, chain, type, currency, country, address, website_url),
      latest_prices (price, currency, price_uyu, price_brl, original_price, is_on_sale, scraped_at)
    `)
    .eq('product_id', productId)
    .eq('is_available', true)

  // Historial de precios (últimos 30 días)
  const { data: priceHistory } = await supabase
    .from('prices')
    .select('price, currency, price_uyu, scraped_at')
    .in('store_product_id', (storeProducts ?? []).map(sp => sp.id))
    .gte('scraped_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
    .order('scraped_at', { ascending: true })

  return NextResponse.json({
    product,
    prices: storeProducts ?? [],
    priceHistory: priceHistory ?? [],
  })
}
