/**
 * Scheduler principal: ejecuta todos los scrapers en orden
 * Correr con cron: 0 6 * * * node scheduler.js
 */

import { processSIPC } from './sipc.js'
import { getCurrentExchangeRates } from './exchange-rates.js'

async function runAllScrapers() {
  console.log('=== Fronteiro Scraper Run:', new Date().toISOString(), '===')

  const results = {
    exchange: false,
    sipc: false,
    eldorado: false,
    dfa: false,
  }

  // 1. Tipos de cambio (siempre primero)
  try {
    await getCurrentExchangeRates()
    results.exchange = true
    console.log('✓ Exchange rates updated')
  } catch (err: any) {
    console.error('✗ Exchange rates failed:', err.message)
  }

  // 2. SIPC
  try {
    await processSIPC()
    results.sipc = true
    console.log('✓ SIPC processed')
  } catch (err: any) {
    console.error('✗ SIPC failed:', err.message)
  }

  // 3. El Dorado (VTEX) — comentado hasta tener STORE_ID de Supabase
  // try {
  //   await scrapeElDorado()
  //   results.eldorado = true
  //   console.log('✓ El Dorado scraped')
  // } catch (err: any) {
  //   console.error('✗ El Dorado failed:', err.message)
  // }

  // 4. DFA Free Shop
  try {
    const { scrapeDFA } = await import('./dfa.js')
    await scrapeDFA()
    results.dfa = true
    console.log('✓ DFA scraped')
  } catch (err: any) {
    console.error('✗ DFA failed:', err.message)
  }

  console.log('=== Run complete ===', results)
}

runAllScrapers().catch(console.error)
