import { ExchangeRateBanner } from '@/components/ExchangeRateBanner'
import { BROUDiscountBanner } from '@/components/BROUDiscountBanner'
import { ArrowLeft, Calculator } from 'lucide-react'

export default function HoyPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <ExchangeRateBanner />

      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-6">
          <a href="/" className="text-gray-400 hover:text-gray-600">
            <ArrowLeft className="h-5 w-5" />
          </a>
          <h1 className="text-xl font-bold text-gray-900">¿Conviene comprar hoy?</h1>
        </div>

        {/* Descuento del día */}
        <div className="mb-6">
          <BROUDiscountBanner />
        </div>

        {/* Calculadora BROU (placeholder para componente cliente) */}
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Calculator className="h-5 w-5 text-teal-600" />
            <h2 className="font-semibold">Calculadora de descuento BROU</h2>
          </div>
          <p className="text-sm text-gray-500 mb-4">
            Ingresá el total de tu compra y te calculamos cuánto pagás con el descuento BROU.
          </p>
          <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-500 text-center">
            Calculadora interactiva — crear{' '}
            <code className="text-xs bg-gray-200 px-1 rounded">
              src/components/BROUCalculatorClient.tsx
            </code>{' '}
            como componente cliente separado.
          </div>
        </div>

        {/* Info supermercados con descuento */}
        <div className="mt-6 space-y-3">
          <h2 className="font-semibold text-gray-900">Supermercados con descuento BROU hoy</h2>
          <StoreListWithDiscount />
        </div>
      </div>
    </div>
  )
}

function StoreListWithDiscount() {
  const stores = [
    { name: 'El Dorado', days: 'Mar y Jue (10%) + Lun y Mié (30%)', discount: 30 },
    { name: 'Ta-Ta', days: 'Mar y Jue (10%) + Lun y Mié (30%)', discount: 30 },
    { name: 'Macro Mercado', days: 'Lun y Mié (30%)', discount: 30 },
  ]

  return (
    <div className="space-y-2">
      {stores.map(store => (
        <div
          key={store.name}
          className="bg-white border border-gray-200 rounded-lg p-3 flex items-center justify-between"
        >
          <div>
            <p className="font-medium text-sm">{store.name}</p>
            <p className="text-xs text-gray-500">{store.days}</p>
          </div>
          <span className="text-green-600 font-bold">Hasta {store.discount}%</span>
        </div>
      ))}
    </div>
  )
}
