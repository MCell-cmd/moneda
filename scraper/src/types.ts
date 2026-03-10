export interface ScrapedProduct {
  name: string
  brand?: string
  unit?: string
  barcode?: string
  externalId: string
  externalUrl?: string
  imageUrl?: string
  category?: string
}

export interface ScrapedPrice {
  externalId: string
  price: number
  currency: 'UYU' | 'BRL' | 'USD'
  originalPrice?: number
  isOnSale?: boolean
}

export interface ScraperResult {
  store: string
  products: ScrapedProduct[]
  prices: ScrapedPrice[]
  scrapedAt: Date
  errors: string[]
}
