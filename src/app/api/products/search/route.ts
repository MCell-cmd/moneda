import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export const revalidate = 300 // 5 minutos

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim()
  const limit = Math.min(parseInt(req.nextUrl.searchParams.get('limit') ?? '20'), 50)
  const category = req.nextUrl.searchParams.get('category')

  if (!q || q.length < 2) {
    return NextResponse.json({ error: 'Búsqueda demasiado corta' }, { status: 400 })
  }

  let query = supabase
    .from('products')
    .select(`
      id, name, brand, unit, image_url,
      categories!inner (name, slug),
      store_products (
        id, external_url, is_available,
        stores!inner (id, name, chain, currency, country, type),
        latest_prices (price, currency, price_uyu, price_brl, is_on_sale, scraped_at)
      )
    `)
    .eq('is_active', true)
    .eq('store_products.is_available', true)
    .textSearch('name', q, { type: 'websearch', config: 'spanish' })
    .limit(limit)

  if (category) {
    query = query.eq('categories.slug', category)
  }

  const { data, error } = await query

  if (error) {
    console.error('Search error:', error)
    return NextResponse.json({ error: 'Error en la búsqueda' }, { status: 500 })
  }

  // Log búsqueda async (fire and forget)
  supabase.from('search_logs').insert({
    query: q,
    results_count: data?.length ?? 0,
    user_currency: req.nextUrl.searchParams.get('currency') ?? 'UYU',
  }).then(() => {})

  return NextResponse.json({
    results: data ?? [],
    query: q,
    count: data?.length ?? 0,
  })
}
