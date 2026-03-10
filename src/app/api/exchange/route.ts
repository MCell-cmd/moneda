import { NextResponse } from 'next/server'
import { getBRLtoUYU, getUSDtoUYU } from '@/lib/exchange-rates'

export const revalidate = 3600 // 1 hora

export async function GET() {
  try {
    const [brlUyu, usdUyu] = await Promise.all([
      getBRLtoUYU(),
      getUSDtoUYU(),
    ])

    return NextResponse.json({
      pairs: {
        BRL_UYU: {
          rate: brlUyu.rate,
          buy: brlUyu.buy,
          sell: brlUyu.sell,
          source: brlUyu.source,
          updatedAt: brlUyu.updatedAt,
        },
        USD_UYU: {
          rate: usdUyu.rate,
          buy: usdUyu.buy,
          sell: usdUyu.sell,
          source: usdUyu.source,
          updatedAt: usdUyu.updatedAt,
        },
        USD_BRL: {
          rate: usdUyu.rate / brlUyu.rate,
          source: 'calculated',
          updatedAt: new Date(),
        },
      },
      generatedAt: new Date().toISOString(),
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Error obteniendo tipos de cambio' },
      { status: 500 }
    )
  }
}
