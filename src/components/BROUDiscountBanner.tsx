'use client'

import { useDiscounts } from '@/hooks/useDiscounts'
import { Tag, Clock, ChevronRight } from 'lucide-react'

const DAY_NAMES_ES: Record<string, string> = {
  monday: 'lunes', tuesday: 'martes', wednesday: 'miércoles',
  thursday: 'jueves', friday: 'viernes', saturday: 'sábado', sunday: 'domingo'
}

export function BROUDiscountBanner() {
  const { data, loading, hasDiscountToday, bestDiscountToday } = useDiscounts()

  if (loading) return null

  if (hasDiscountToday && bestDiscountToday) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
        <div className="bg-green-100 rounded-full p-2 flex-shrink-0">
          <Tag className="h-5 w-5 text-green-700" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="bg-green-600 text-white text-sm font-bold px-2 py-0.5 rounded">
              HOY {bestDiscountToday.discount_percent}% OFF
            </span>
            <span className="text-green-800 font-medium">{bestDiscountToday.name}</span>
          </div>
          <p className="text-green-700 text-sm mt-1">{bestDiscountToday.scope_description}</p>
          <p className="text-green-600 text-xs mt-1">
            {bestDiscountToday.card_type} · BROU
            {bestDiscountToday.max_discount_amount &&
              ` · Tope $UYU ${bestDiscountToday.max_discount_amount.toLocaleString()}/mes`
            }
          </p>
          {data?.today.length! > 1 && (
            <p className="text-green-700 text-xs mt-1">
              +{data!.today.length - 1} descuento(s) adicional(es) activo(s) hoy
            </p>
          )}
        </div>
      </div>
    )
  }

  // No hay descuento hoy — mostrar próximo
  const next = data?.upcoming[0]
  if (!next) return null

  const dayNames = next.valid_days.map((d: string) => DAY_NAMES_ES[d]).join(' y ')

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 flex items-start gap-3">
      <div className="bg-gray-100 rounded-full p-2 flex-shrink-0">
        <Clock className="h-5 w-5 text-gray-500" />
      </div>
      <div>
        <p className="text-gray-600 text-sm">
          Próximo descuento BROU: <strong>{next.discount_percent}% el {dayNames}</strong>
        </p>
        <p className="text-gray-500 text-xs">{next.scope_description}</p>
        {next.daysUntil > 0 && (
          <p className="text-gray-400 text-xs mt-1">
            En {next.daysUntil} día{next.daysUntil !== 1 ? 's' : ''}
          </p>
        )}
      </div>
    </div>
  )
}
