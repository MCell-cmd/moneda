import { Suspense } from 'react'
import { SearchBar } from '@/components/SearchBar'
import { ProductCard } from '@/components/ProductCard'
import { ExchangeRateBanner } from '@/components/ExchangeRateBanner'

async function SearchResults({ q, category }: { q: string; category?: string }) {
  if (!q || q.length < 2) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p>Ingresá al menos 2 caracteres para buscar</p>
      </div>
    )
  }

  const params = new URLSearchParams({ q, limit: '20' })
  if (category) params.set('category', category)

  const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'}/api/products/search?${params}`, {
    next: { revalidate: 300 }
  })

  if (!res.ok) {
    return <p className="text-red-500">Error en la búsqueda</p>
  }

  const { results, count } = await res.json()

  if (count === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p className="text-lg">No encontramos "{q}"</p>
        <p className="text-sm mt-2">Intentá con otro nombre o marca</p>
      </div>
    )
  }

  return (
    <div>
      <p className="text-sm text-gray-500 mb-4">{count} resultado{count !== 1 ? 's' : ''} para "{q}"</p>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {results.map((product: any) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  )
}

export default async function BuscarPage({
  searchParams,
}: {
  searchParams: { q?: string; category?: string }
}) {
  const q = searchParams.q ?? ''
  const category = searchParams.category

  return (
    <div className="min-h-screen bg-gray-50">
      <ExchangeRateBanner />

      <div className="max-w-4xl mx-auto px-4">
        {/* Header con search */}
        <div className="py-4 border-b border-gray-200 bg-gray-50 sticky top-0 z-10">
          <a href="/" className="text-teal-700 font-bold text-lg block mb-3">
            🌉 Fronteiro
          </a>
          <SearchBar defaultValue={q} />
        </div>

        <div className="py-6">
          <Suspense fallback={
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="bg-white border border-gray-200 rounded-xl h-48 animate-pulse" />
              ))}
            </div>
          }>
            <SearchResults q={q} category={category} />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
