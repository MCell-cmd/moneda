import axios from 'axios'
import { supabase } from './supabase-client.js'

export interface ExchangeRates {
  BRL_UYU: number
  USD_UYU: number
  USD_BRL: number
  source: string
}

function formatBCBDate(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const yyyy = date.getFullYear()
  return `${mm}-${dd}-${yyyy}`
}

async function fetchBCBRate(currency: 'UYU', daysBack = 0): Promise<number | null> {
  if (daysBack > 7) return null
  const date = new Date()
  date.setDate(date.getDate() - daysBack)
  const dateStr = formatBCBDate(date)

  try {
    const { data } = await axios.get(
      `https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/CotacaoMoedaDia(moeda=@m,dataCotacao=@d)?@m='${currency}'&@d='${dateStr}'&$format=json`,
      { timeout: 10_000 }
    )
    if (!data.value || data.value.length === 0) return fetchBCBRate(currency, daysBack + 1)
    const last = data.value[data.value.length - 1]
    return last.cotacaoCompra
  } catch {
    return fetchBCBRate(currency, daysBack + 1)
  }
}

export async function getCurrentExchangeRates(): Promise<ExchangeRates> {
  let brlUyu: number | null = null
  let usdUyu: number | null = null
  let source = 'unknown'

  // Intentar DolarApi primero
  try {
    const { data: brl } = await axios.get('https://uy.dolarapi.com/v1/cotizaciones/brl', { timeout: 10_000 })
    const { data: usd } = await axios.get('https://uy.dolarapi.com/v1/cotizaciones/usd', { timeout: 10_000 })
    if (brl.compra && usd.compra) {
      brlUyu = brl.compra
      usdUyu = usd.compra
      source = 'dolarapi'
    }
  } catch {}

  // Fallback: BCB
  if (!brlUyu) {
    brlUyu = await fetchBCBRate('UYU')
    source = 'bcb'
  }

  if (!brlUyu) {
    console.warn('Using hardcoded exchange rates as last resort')
    brlUyu = 5.5
    usdUyu = 41.0
    source = 'fallback'
  }

  if (!usdUyu) usdUyu = 41.0

  const rates: ExchangeRates = {
    BRL_UYU: brlUyu,
    USD_UYU: usdUyu,
    USD_BRL: usdUyu / brlUyu,
    source,
  }

  // Guardar en Supabase
  await supabase.from('exchange_rates').insert([
    { from_currency: 'BRL', to_currency: 'UYU', rate: rates.BRL_UYU, source },
    { from_currency: 'USD', to_currency: 'UYU', rate: rates.USD_UYU, source },
    { from_currency: 'USD', to_currency: 'BRL', rate: rates.USD_BRL, source: 'calculated' },
  ])

  console.log(`Exchange rates (${source}): 1 BRL = ${rates.BRL_UYU} UYU, 1 USD = ${rates.USD_UYU} UYU`)
  return rates
}

// CLI: solo ejecutar este scraper
getCurrentExchangeRates().then(r => console.log('Saved rates:', r)).catch(console.error)
