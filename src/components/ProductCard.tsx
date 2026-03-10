'use client'

import { useExchangeRate } from '@/hooks/useExchangeRate'
import { formatCurrency } from '@/lib/utils'
import { Store, Tag, Clock } from 'lucide-react'
import Image from 'next/image'

interface Price {
  price: number
  currency: 'UYU' | 'BRL' | 'USD'
  price_uyu: number | null
  price_brl: number | null
  is_on_sale: boolean
  scraped_at: string
}

interface StoreProduct {
  id: string
  external_url: string | null
  stores: {
    id: string
    name: string
    chain: string | null
    currency: 'UYU' | 'BRL' | 'USD'
    country: 'UY' | 'BR'
    type: string
  }
  latest_prices: Price[] | Price | null
}

interface Product {
  id: string
  name: string
  brand: string | null
  unit: string | null
  image_url: string | null
  categories: { name: string; slug: string } | null
  store_products: StoreProduct[]
}

interface ProductCardProps {
  product: Product
  displayCurrency?: 'UYU' | 'BRL'
}

function getPriceFromLatest(latest: Price[] | Price | null): Price | null {
  if (!latest) return null
  if (Array.isArray(latest)) return latest[0] ?? null
  return latest
}

export function ProductCard({ product, displayCurrency = 'UYU' }: ProductCardProps) {
  const { convertToUYU, convertToBRL } = useExchangeRate()

  const storeProducts = product.store_products ?? []

  // Calcular precio mínimo
  const pricesWithStore = storeProducts
    .map(sp => {
      const price = getPriceFromLatest(sp.latest_prices)
      if (!price) return null

      const priceInDisplay = displayCurrency === 'UYU'
        ? (price.price_uyu ?? convertToUYU(price.price, price.currency) ?? price.price)
        : (price.price_brl ?? convertToBRL(price.price, price.currency) ?? price.price)

      return { store: sp.stores, price, priceInDisplay, externalUrl: sp.external_url }
    })
    .filter(Boolean)
    .sort((a, b) => (a!.priceInDisplay ?? 999999) - (b!.priceInDisplay ?? 999999))

  const bestPrice = pricesWithStore[0]

  const hoursAgo = bestPrice?.price.scraped_at
    ? Math.round((Date.now() - new Date(bestPrice.price.scraped_at).getTime()) / 3600_000)
    : null

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-md transition-shadow">
      {/* Imagen */}
      <div className="relative h-32 bg-gray-50">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            className="object-contain p-2"
            sizes="(max-width: 768px) 50vw, 25vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-gray-300">
            <Store className="h-12 w-12" />
          </div>
        )}
        {product.categories && (
          <span className="absolute top-2 left-2 bg-white text-gray-600 text-xs px-2 py-0.5 rounded-full border">
            {product.categories.name}
          </span>
        )}
      </div>

      {/* Contenido */}
      <div className="p-3">
        <div className="mb-2">
          {product.brand && (
            <p className="text-xs text-gray-500 uppercase tracking-wide">{product.brand}</p>
          )}
          <h3 className="text-sm font-medium text-gray-900 line-clamp-2 leading-snug">
            {product.name}
          </h3>
          {product.unit && (
            <p className="text-xs text-gray-400 mt-0.5">{product.unit}</p>
          )}
        </div>

        {/* Mejor precio */}
        {bestPrice ? (
          <div>
            <div className="flex items-end gap-1">
              <span className="text-xl font-bold text-teal-700">
                {formatCurrency(
                  bestPrice.priceInDisplay ?? bestPrice.price.price,
                  displayCurrency
                )}
              </span>
              {bestPrice.price.is_on_sale && bestPrice.price.price !== bestPrice.price.price && (
                <span className="text-xs text-gray-400 line-through mb-1">
                  {formatCurrency(bestPrice.price.price, bestPrice.price.currency)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 mt-1">
              <span className="text-xs text-gray-500 truncate">
                {bestPrice.store.name}
              </span>
              {bestPrice.store.country === 'BR' && (
                <span className="text-xs">🇧🇷</span>
              )}
              {bestPrice.store.type === 'freeshop' && (
                <Tag className="h-3 w-3 text-purple-500 flex-shrink-0" />
              )}
            </div>

            {/* Otras tiendas */}
            {pricesWithStore.length > 1 && (
              <p className="text-xs text-gray-400 mt-1">
                +{pricesWithStore.length - 1} tienda{pricesWithStore.length > 2 ? 's' : ''} más
              </p>
            )}

            {/* Actualización */}
            {hoursAgo !== null && (
              <div className="flex items-center gap-1 mt-2 text-xs text-gray-400">
                <Clock className="h-3 w-3" />
                <span>
                  {hoursAgo === 0 ? 'Hace menos de 1h' : `Hace ${hoursAgo}h`}
                </span>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-400">Sin precio disponible</p>
        )}
      </div>
    </div>
  )
}
