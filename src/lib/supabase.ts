import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Client-side types
export type Store = {
  id: string
  name: string
  chain: string | null
  type: 'supermarket' | 'freeshop' | 'pharmacy' | 'other'
  country: 'UY' | 'BR'
  currency: 'UYU' | 'BRL' | 'USD'
  address: string | null
  website_url: string | null
  is_active: boolean
}

export type Product = {
  id: string
  name: string
  brand: string | null
  unit: string | null
  barcode: string | null
  category_id: string | null
  image_url: string | null
}

export type Price = {
  id: string
  store_product_id: string
  price: number
  currency: 'UYU' | 'BRL' | 'USD'
  price_uyu: number | null
  price_brl: number | null
  original_price: number | null
  is_on_sale: boolean
  scraped_at: string
}

export type ExchangeRate = {
  from_currency: string
  to_currency: string
  rate: number
  buy_rate: number | null
  sell_rate: number | null
  source: string
  recorded_at: string
}

export type Discount = {
  id: string
  name: string
  bank: string
  card_type: string | null
  discount_percent: number
  max_discount_amount: number | null
  valid_days: string[]
  scope_description: string | null
  valid_until: string | null
  is_active: boolean
}
