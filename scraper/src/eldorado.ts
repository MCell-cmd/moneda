/**
 * Scraper para El Dorado Uruguay usando la API pública VTEX
 * No requiere autenticación. Devuelve JSON con productos y precios.
 */

import axios from 'axios'
import type { ScrapedProduct, ScrapedPrice } from './types.js'
import { saveScrapeResults } from './supabase-client.js'
import { getCurrentExchangeRates } from './exchange-rates.js'

const BASE_URL = 'https://www.eldorado.com.uy'
const STORE_ID = process.env.ELDORADO_STORE_ID! // UUID en Supabase

// Categorías a scrapear (IDs del árbol VTEX de El Dorado)
const CATEGORIES_TO_SCRAPE = [
  { id: 2, name: 'Comestibles' },
  { id: 20, name: 'Frescos' },
  { id: 1, name: 'Bebidas' },
  { id: 8, name: 'Limpieza' },
  { id: 3, name: 'Cuidado Personal' },
  { id: 13, name: 'Kiosko' },
  { id: 461, name: 'Mascotas' },
]

interface VTEXProduct {
  productId: string
  productName: string
  brand: string
  description: string
  categories: string[]
  items: Array<{
    itemId: string
    name: string
    ean: string
    images: Array<{ imageUrl: string }>
    sellers: Array<{
      sellerId: string
      commertialOffer: {
        Price: number
        ListPrice: number
        IsAvailable: boolean
      }
    }>
    unitMultiplier: number
    measurementUnit: string
  }>
}

async function fetchVTEXCategory(categoryId: number, from: number = 0): Promise<VTEXProduct[]> {
  const url = `${BASE_URL}/api/catalog_system/pub/products/search/`

  const { data } = await axios.get<VTEXProduct[]>(url, {
    params: {
      fq: `C:/${categoryId}/`,
      _from: from,
      _to: from + 49,
    },
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; FronteiroApp/1.0)',
      'Accept': 'application/json',
    },
    timeout: 30_000,
  })

  return data
}

async function scrapeElDorado(): Promise<void> {
  console.log('Starting El Dorado scraper...')
  const products: ScrapedProduct[] = []
  const prices: ScrapedPrice[] = []
  const errors: string[] = []

  for (const category of CATEGORIES_TO_SCRAPE) {
    console.log(`Scraping category: ${category.name}`)
    let from = 0
    let hasMore = true

    while (hasMore) {
      try {
        await new Promise(r => setTimeout(r, 2000 + Math.random() * 1000)) // delay 2-3s

        const vtexProducts = await fetchVTEXCategory(category.id, from)

        if (vtexProducts.length === 0) {
          hasMore = false
          break
        }

        for (const vp of vtexProducts) {
          const item = vp.items[0]
          if (!item) continue

          const seller = item.sellers.find(s => s.sellerId === '1') ?? item.sellers[0]
          if (!seller?.commertialOffer.IsAvailable) continue

          const price = seller.commertialOffer.Price
          const listPrice = seller.commertialOffer.ListPrice

          if (!price || price <= 0) continue

          products.push({
            name: vp.productName,
            brand: vp.brand,
            unit: item.measurementUnit,
            barcode: item.ean || undefined,
            externalId: vp.productId,
            externalUrl: `${BASE_URL}/p?skuId=${item.itemId}`,
            imageUrl: item.images[0]?.imageUrl,
            category: category.name,
          })

          prices.push({
            externalId: vp.productId,
            price,
            currency: 'UYU',
            originalPrice: listPrice > price ? listPrice : undefined,
            isOnSale: listPrice > price,
          })
        }

        from += 50
        if (vtexProducts.length < 50) hasMore = false

      } catch (err: any) {
        errors.push(`Category ${category.id} from ${from}: ${err.message}`)
        console.error(`Error:`, err.message)
        hasMore = false
      }
    }
  }

  console.log(`Scraped ${products.length} products from El Dorado`)

  if (products.length > 0) {
    const exchangeRates = await getCurrentExchangeRates()
    await saveScrapeResults(STORE_ID, products, prices, exchangeRates)
  }

  if (errors.length > 0) {
    console.warn('Errors during scraping:', errors)
  }
}

// Ejecutar si es el módulo principal
scrapeElDorado().catch(console.error)
