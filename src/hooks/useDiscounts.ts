'use client'

import { useState, useEffect } from 'react'

interface Discount {
  id: string
  name: string
  bank: string
  card_type: string
  discount_percent: number
  max_discount_amount: number | null
  valid_days: string[]
  scope_description: string
  valid_until: string
}

interface DiscountData {
  today: Discount[]
  upcoming: (Discount & { daysUntil: number })[]
  currentDay: string
}

export function useDiscounts() {
  const [data, setData] = useState<DiscountData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/discounts')
      .then(r => r.json())
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  const hasDiscountToday = (data?.today.length ?? 0) > 0
  const bestDiscountToday = data?.today.reduce((best, d) =>
    d.discount_percent > (best?.discount_percent ?? 0) ? d : best
  , data?.today[0])

  return { data, loading, hasDiscountToday, bestDiscountToday }
}
