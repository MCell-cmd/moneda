'use client'

import { useExchangeRate } from '@/hooks/useExchangeRate'
import { TrendingUp, TrendingDown, Minus, RefreshCw } from 'lucide-react'

export function ExchangeRateBanner() {
  const { rates, loading, error } = useExchangeRate()

  if (loading) {
    return (
      <div className="bg-teal-700 text-white px-4 py-2 text-sm flex items-center gap-2">
        <RefreshCw className="h-3 w-3 animate-spin" />
        <span>Cargando tipo de cambio...</span>
      </div>
    )
  }

  if (error || !rates) {
    return (
      <div className="bg-gray-700 text-white px-4 py-2 text-sm">
        Tipo de cambio no disponible
      </div>
    )
  }

  const brlUyu = rates.BRL_UYU.toFixed(2)
  const usdUyu = rates.USD_UYU.toFixed(2)

  return (
    <div className="bg-teal-700 text-white px-4 py-2 text-sm">
      <div className="max-w-4xl mx-auto flex flex-wrap items-center gap-4 justify-between">
        <div className="flex items-center gap-4">
          <span className="font-medium">
            🇧🇷 1 BRL = <strong>{brlUyu} UYU</strong>
          </span>
          <span className="text-teal-200">|</span>
          <span className="font-medium">
            🇺🇸 1 USD = <strong>{usdUyu} UYU</strong>
          </span>
        </div>
        <span className="text-teal-300 text-xs">
          Fuente: {rates.source === 'dolarapi' ? 'DolarApi' : rates.source === 'bcb' ? 'BCB PTAX' : 'Estimado'}
        </span>
      </div>
    </div>
  )
}
