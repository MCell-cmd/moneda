/**
 * Scraper para DFA / Panda Free Shop usando la API REST de WooCommerce
 * Endpoint: https://www.dfauy.com/wp-json/wc/v3/products
 */

import axios from 'axios'
import type { ScrapedProduct, ScrapedPrice } from './types.js'

const BASE_URL = 'https://www.dfauy.com'
const WC_API = `${BASE_URL}/wp-json/wc/v3`

// WooCommerce puede no requerir auth para lectura pública
// Si requiere: agregar consumer_key y consumer_secret como env vars
const WC_AUTH = process.env.DFA_WC_KEY
  ? { consumer_key: process.env.DFA_WC_KEY, consumer_secret: process.env.DFA_WC_SECRET }
  : {}

interface WCProduct {
  id: number
  name: string
  slug: string
  status: string
  description: string
  price: string
  regular_price: string
  sale_price: string
  on_sale: boolean
  sku: string
  categories: Array<{ id: number; name: string; slug: string }>
  images: Array<{ src: string }>
  brands?: Array<{ name: string }>
  attributes: Array<{ name: string; options: string[] }>
  stock_status: string
}

async function fetchWCProducts(page: number = 1): Promise<WCProduct[]> {
  const { data } = await axios.get<WCProduct[]>(`${WC_API}/products`, {
    params: {
      ...WC_AUTH,
      per_page: 100,
      page,
      status: 'publish',
      stock_status: 'instock',
    },
    headers: { 'User-Agent': 'FronteiroApp/1.0' },
    timeout: 30_000,
  })
  return data
}

export async function scrapeDFA(): Promise<{ products: ScrapedProduct[]; prices: ScrapedPrice[] }> {
  const products: ScrapedProduct[] = []
  const prices: ScrapedPrice[] = []
  let page = 1
  let hasMore = true

  console.log('Starting DFA/Panda Free Shop scraper...')

  while (hasMore) {
    try {
      await new Promise(r => setTimeout(r, 2000))
      const wcProducts = await fetchWCProducts(page)

      if (wcProducts.length === 0) {
        hasMore = false
        break
      }

      for (const wp of wcProducts) {
        if (wp.status !== 'publish' || wp.stock_status !== 'instock') continue

        const price = parseFloat(wp.price)
        if (!price || price <= 0) continue

        // Extraer marca de atributos o categoría
        const brandAttr = wp.attributes.find(a =>
          a.name.toLowerCase().includes('marca') || a.name.toLowerCase().includes('brand')
        )
        const brand = brandAttr?.options[0]

        products.push({
          name: wp.name,
          brand,
          externalId: String(wp.id),
          externalUrl: `${BASE_URL}/product/${wp.slug}`,
          imageUrl: wp.images[0]?.src,
          category: wp.categories[0]?.name,
        })

        const regularPrice = wp.regular_price ? parseFloat(wp.regular_price) : undefined

        prices.push({
          externalId: String(wp.id),
          price,
          currency: 'USD', // Free shops cobran en USD
          originalPrice: regularPrice && regularPrice > price ? regularPrice : undefined,
          isOnSale: wp.on_sale,
        })
      }

      console.log(`Page ${page}: ${wcProducts.length} products`)
      page++
      if (wcProducts.length < 100) hasMore = false

    } catch (err: any) {
      console.error(`DFA error page ${page}:`, err.message)
      hasMore = false
    }
  }

  console.log(`DFA: scraped ${products.length} products`)
  return { products, prices }
}

scrapeDFA().then(r => console.log(`Done: ${r.products.length} products`)).catch(console.error)
