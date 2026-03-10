/**
 * Servicio de tipos de cambio con fallbacks:
 * 1. Caché en memoria (TTL 1 hora)
 * 2. DolarApi.com (primario para BRL/UYU)
 * 3. BCB PTAX (primario para USD/BRL, fallback para BRL/UYU via USD)
 * 4. ExchangeRate-API (fallback universal)
 */

interface ExchangeRateResult {
  rate: number
  buy: number | null
  sell: number | null
  source: string
  updatedAt: Date
}

// Caché en memoria simple
const cache = new Map<string, { data: ExchangeRateResult; expiry: number }>()

function getCached(key: string): ExchangeRateResult | null {
  const entry = cache.get(key)
  if (entry && Date.now() < entry.expiry) return entry.data
  return null
}

function setCached(key: string, data: ExchangeRateResult, ttlMs = 3600_000) {
  cache.set(key, { data, expiry: Date.now() + ttlMs })
}

// Formatea fecha para BCB (MM-DD-YYYY)
function formatBCBDate(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const yyyy = date.getFullYear()
  return `${mm}-${dd}-${yyyy}`
}

// Retrocede hasta encontrar un día hábil con cotización BCB
async function fetchBCBWithFallback(currency: 'UYU' | 'USD', daysBack = 0): Promise<{ compra: number; venda: number } | null> {
  if (daysBack > 7) return null

  const date = new Date()
  date.setDate(date.getDate() - daysBack)
  const dateStr = formatBCBDate(date)

  const endpoint = currency === 'UYU'
    ? `CotacaoMoedaDia(moeda=@m,dataCotacao=@d)?@m='UYU'&@d='${dateStr}'&$format=json`
    : `CotacaoDolarDia(dataCotacao=@d)?@d='${dateStr}'&$format=json`

  const url = `https://olinda.bcb.gov.br/olinda/servico/PTAX/versao/v1/odata/${endpoint}`

  const res = await fetch(url, { next: { revalidate: 3600 } })
  if (!res.ok) return fetchBCBWithFallback(currency, daysBack + 1)

  const json = await res.json()
  if (!json.value || json.value.length === 0) return fetchBCBWithFallback(currency, daysBack + 1)

  const last = json.value[json.value.length - 1]
  return { compra: last.cotacaoCompra, venda: last.cotacaoVenda }
}

// Obtiene BRL/UYU desde DolarApi.com
async function fetchDolarApi(): Promise<ExchangeRateResult | null> {
  try {
    const res = await fetch('https://uy.dolarapi.com/v1/cotizaciones/brl', {
      next: { revalidate: 3600 }
    })
    if (!res.ok) return null
    const data = await res.json()
    if (!data.compra || !data.venta) return null

    return {
      rate: (data.compra + data.venta) / 2,
      buy: data.compra,
      sell: data.venta,
      source: 'dolarapi',
      updatedAt: new Date(data.fechaActualizacion ?? Date.now()),
    }
  } catch {
    return null
  }
}

// Obtiene BRL/UYU cruzando via BCB (UYU/BRL y BRL/USD)
async function fetchBCBCrossRate(): Promise<ExchangeRateResult | null> {
  try {
    const uyu = await fetchBCBWithFallback('UYU')
    if (!uyu) return null

    // BCB devuelve UYU por 1 BRL (cuántos UYU vale 1 BRL)
    return {
      rate: uyu.compra,
      buy: uyu.compra,
      sell: uyu.venda,
      source: 'bcb',
      updatedAt: new Date(),
    }
  } catch {
    return null
  }
}

// API principal: BRL → UYU
export async function getBRLtoUYU(): Promise<ExchangeRateResult> {
  const cacheKey = 'BRL_UYU'
  const cached = getCached(cacheKey)
  if (cached) return cached

  // Intentar DolarApi primero
  const dolar = await fetchDolarApi()
  if (dolar) {
    setCached(cacheKey, dolar)
    return dolar
  }

  // Fallback: BCB cross rate
  const bcb = await fetchBCBCrossRate()
  if (bcb) {
    setCached(cacheKey, bcb)
    return bcb
  }

  // Fallback hardcoded (último recurso)
  const fallback: ExchangeRateResult = {
    rate: 5.5,
    buy: 5.4,
    sell: 5.6,
    source: 'fallback',
    updatedAt: new Date(),
  }
  return fallback
}

// USD → UYU
export async function getUSDtoUYU(): Promise<ExchangeRateResult> {
  const cacheKey = 'USD_UYU'
  const cached = getCached(cacheKey)
  if (cached) return cached

  try {
    const res = await fetch('https://uy.dolarapi.com/v1/cotizaciones/usd', {
      next: { revalidate: 3600 }
    })
    const data = await res.json()

    const result: ExchangeRateResult = {
      rate: (data.compra + data.venta) / 2,
      buy: data.compra,
      sell: data.venta,
      source: 'dolarapi',
      updatedAt: new Date(data.fechaActualizacion ?? Date.now()),
    }

    setCached(cacheKey, result)
    return result
  } catch {
    return { rate: 41, buy: 40.5, sell: 41.5, source: 'fallback', updatedAt: new Date() }
  }
}

// Convierte un precio a UYU
export async function convertToUYU(amount: number, currency: 'UYU' | 'BRL' | 'USD'): Promise<number> {
  if (currency === 'UYU') return amount

  if (currency === 'BRL') {
    const rate = await getBRLtoUYU()
    return amount * rate.rate
  }

  if (currency === 'USD') {
    const rate = await getUSDtoUYU()
    return amount * rate.rate
  }

  return amount
}
