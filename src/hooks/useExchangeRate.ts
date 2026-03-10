'use client'

import { useState, useEffect } from 'react'

interface ExchangeRates {
  BRL_UYU: number
  USD_UYU: number
  USD_BRL: number
  updatedAt: string
  source: string
}

export function useExchangeRate() {
  const [rates, setRates] = useState<ExchangeRates | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchRates() {
      try {
        const res = await fetch('/api/exchange')
        if (!res.ok) throw new Error('Error cargando tipo de cambio')
        const data = await res.json()

        setRates({
          BRL_UYU: data.pairs.BRL_UYU.rate,
          USD_UYU: data.pairs.USD_UYU.rate,
          USD_BRL: data.pairs.USD_BRL.rate,
          updatedAt: data.pairs.BRL_UYU.updatedAt,
          source: data.pairs.BRL_UYU.source,
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error desconocido')
      } finally {
        setLoading(false)
      }
    }

    fetchRates()
    // Actualizar cada 30 minutos
    const interval = setInterval(fetchRates, 30 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  function convertToUYU(amount: number, currency: 'UYU' | 'BRL' | 'USD'): number | null {
    if (!rates) return null
    if (currency === 'UYU') return amount
    if (currency === 'BRL') return amount * rates.BRL_UYU
    if (currency === 'USD') return amount * rates.USD_UYU
    return null
  }

  function convertToBRL(amount: number, currency: 'UYU' | 'BRL' | 'USD'): number | null {
    if (!rates) return null
    if (currency === 'BRL') return amount
    if (currency === 'UYU') return amount / rates.BRL_UYU
    if (currency === 'USD') return amount * rates.USD_BRL
    return null
  }

  return { rates, loading, error, convertToUYU, convertToBRL }
}
