import { Suspense } from 'react'
import { ExchangeRateBanner } from '@/components/ExchangeRateBanner'
import { BROUDiscountBanner } from '@/components/BROUDiscountBanner'
import { SearchBar } from '@/components/SearchBar'
import { ShoppingCart, Store, Tag, Map } from 'lucide-react'

const POPULAR_CATEGORIES = [
  { name: 'Almacén', slug: 'almacen', emoji: '🛒' },
  { name: 'Lácteos', slug: 'lacteos', emoji: '🥛' },
  { name: 'Bebidas', slug: 'bebidas-alcoholicas', emoji: '🍷' },
  { name: 'Limpieza', slug: 'limpieza', emoji: '🧹' },
  { name: 'Perfumería', slug: 'perfumes-cosmeticos', emoji: '💄' },
  { name: 'Electrónica', slug: 'electronica', emoji: '📱' },
]

const QUICK_LINKS = [
  { href: '/supermercados', icon: Store, label: 'Supermercados', sublabel: 'Ta-Ta, El Dorado, Macro' },
  { href: '/free-shops', icon: Tag, label: 'Free Shops', sublabel: 'Neutral, DFA, Panda' },
  { href: '/hoy', icon: ShoppingCart, label: '¿Conviene hoy?', sublabel: 'Calcula tu ahorro' },
  { href: '/mapa', icon: Map, label: 'Mapa', sublabel: 'Tiendas en el mapa' },
]

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Banner tipo de cambio */}
      <Suspense>
        <ExchangeRateBanner />
      </Suspense>

      {/* Header */}
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="text-center mb-6">
            <h1 className="text-3xl font-bold text-teal-700 mb-1">
              🌉 Fronteiro
            </h1>
            <p className="text-gray-600 text-sm">
              Comparador de precios · Río Branco / Jaguarão
            </p>
          </div>

          {/* Buscador */}
          <SearchBar />

          {/* Categorías rápidas */}
          <div className="flex gap-2 mt-4 overflow-x-auto pb-1 hide-scrollbar">
            {POPULAR_CATEGORIES.map(cat => (
              <a
                key={cat.slug}
                href={`/buscar?category=${cat.slug}`}
                className="flex-shrink-0 flex items-center gap-1.5 bg-gray-100 hover:bg-teal-50 hover:text-teal-700 text-gray-700 rounded-full px-3 py-1.5 text-sm transition-colors"
              >
                <span>{cat.emoji}</span>
                <span>{cat.name}</span>
              </a>
            ))}
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">

        {/* Banner descuento BROU */}
        <Suspense>
          <BROUDiscountBanner />
        </Suspense>

        {/* Links rápidos */}
        <section>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Explorar</h2>
          <div className="grid grid-cols-2 gap-3">
            {QUICK_LINKS.map(link => (
              <a
                key={link.href}
                href={link.href}
                className="bg-white border border-gray-200 rounded-xl p-4 flex items-start gap-3 hover:border-teal-300 hover:shadow-sm transition-all"
              >
                <div className="bg-teal-50 rounded-lg p-2 flex-shrink-0">
                  <link.icon className="h-5 w-5 text-teal-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900 text-sm">{link.label}</p>
                  <p className="text-gray-500 text-xs mt-0.5">{link.sublabel}</p>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* Info de la app */}
        <section className="bg-teal-700 rounded-xl p-5 text-white">
          <h2 className="font-semibold mb-2">¿Cómo funciona?</h2>
          <ul className="space-y-2 text-sm text-teal-100">
            <li>📊 Comparamos precios de supermercados y free shops de ambos lados de la frontera</li>
            <li>💱 Convertimos todo al mismo tipo de cambio BRL/UYU en tiempo real</li>
            <li>🏦 Incluimos los descuentos BROU automáticamente</li>
            <li>🔄 Precios actualizados todos los días</li>
          </ul>
        </section>

        {/* Footer */}
        <footer className="text-center text-gray-400 text-xs pb-4">
          <p>Fronteiro · Río Branco 🇺🇾 ↔ Jaguarão 🇧🇷</p>
          <p className="mt-1">Los precios son referenciales. Verificá siempre en la tienda.</p>
        </footer>
      </main>
    </div>
  )
}
