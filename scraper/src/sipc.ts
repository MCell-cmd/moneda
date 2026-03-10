/**
 * Descarga y procesa datos del SIPC (Sistema de Información de Precios al Consumidor)
 * Fuente: catalogodatos.gub.uy - datos oficiales del gobierno uruguayo
 * Los CSV tienen datos de precios diarios de supermercados
 */

import axios from 'axios'
import { parse } from 'csv-parse'
import { createReadStream, existsSync } from 'fs'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'

// URLs de descarga del catálogo de datos abiertos
const SIPC_URLS = {
  productos: 'https://catalogodatos.gub.uy/dataset/mef-sipc-productos/resource/productos.csv',
  establecimientos: 'https://catalogodatos.gub.uy/dataset/mef-sipc-establecimientos/resource/establecimientos.csv',
  precios: 'https://catalogodatos.gub.uy/dataset/mef-sipc-precios/resource/precios-2024.csv',
}

const CACHE_DIR = join(process.cwd(), '.cache', 'sipc')

interface SIPCEstablecimiento {
  id_establecimiento: string
  nombre: string
  cadena: string
  departamento: string
  localidad: string
  direccion: string
}

interface SIPCProducto {
  id_producto: string
  nombre: string
  marca: string
  presentacion: string
  unidad: string
}

interface SIPCPrecio {
  fecha: string
  id_establecimiento: string
  id_producto: string
  precio: string
}

async function downloadCSV(url: string, filename: string): Promise<string> {
  const cachePath = join(CACHE_DIR, filename)

  // Usar caché si es del mismo día
  if (existsSync(cachePath)) {
    const stats = await import('fs').then(m => m.promises.stat(cachePath))
    const ageHours = (Date.now() - stats.mtimeMs) / 3600_000
    if (ageHours < 24) {
      console.log(`Using cached ${filename}`)
      return cachePath
    }
  }

  console.log(`Downloading ${filename} from SIPC...`)
  await mkdir(CACHE_DIR, { recursive: true })

  const response = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 60_000,
    headers: { 'User-Agent': 'FronteiroApp/1.0 (comparador de precios)' },
  })

  await writeFile(cachePath, response.data)
  console.log(`Downloaded ${filename} (${(response.data.byteLength / 1024).toFixed(0)} KB)`)
  return cachePath
}

async function parseCSV<T>(filepath: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const records: T[] = []
    createReadStream(filepath)
      .pipe(parse({
        columns: true,
        skip_empty_lines: true,
        delimiter: ';',
        encoding: 'utf-8',
        trim: true,
      }))
      .on('data', (record: T) => records.push(record))
      .on('end', () => resolve(records))
      .on('error', reject)
  })
}

// Cadenas presentes en Cerro Largo / Río Branco
const RELEVANT_CHAINS = ['Ta-Ta', 'El Dorado', 'Macromercado', 'Micro Macro']
const RELEVANT_DEPARTMENTS = ['Cerro Largo']

export async function processSIPC() {
  console.log('Starting SIPC processor...')

  try {
    const [estPath, prodPath] = await Promise.all([
      downloadCSV(SIPC_URLS.establecimientos, 'establecimientos.csv'),
      downloadCSV(SIPC_URLS.productos, 'productos.csv'),
    ])

    const [establecimientos, productos] = await Promise.all([
      parseCSV<SIPCEstablecimiento>(estPath),
      parseCSV<SIPCProducto>(prodPath),
    ])

    // Filtrar solo establecimientos relevantes
    const relevantStores = establecimientos.filter(e =>
      RELEVANT_DEPARTMENTS.some(d => e.departamento?.includes(d)) ||
      RELEVANT_CHAINS.some(c => e.cadena?.includes(c))
    )

    console.log(`Found ${relevantStores.length} relevant stores in Cerro Largo`)
    console.log('Relevant stores:', relevantStores.map(s => `${s.nombre} (${s.cadena})`))

    // Descargar precios solo si hay establecimientos relevantes
    if (relevantStores.length > 0) {
      const preciosPath = await downloadCSV(SIPC_URLS.precios, 'precios.csv')
      const precios = await parseCSV<SIPCPrecio>(preciosPath)

      const relevantStoreIds = new Set(relevantStores.map(s => s.id_establecimiento))
      const recentPrices = precios.filter(p => {
        const priceDate = new Date(p.fecha)
        const daysSince = (Date.now() - priceDate.getTime()) / 86400_000
        return relevantStoreIds.has(p.id_establecimiento) && daysSince <= 7
      })

      console.log(`Found ${recentPrices.length} recent prices for relevant stores`)

      // Agrupar por producto para análisis
      const productoMap = new Map(productos.map(p => [p.id_producto, p]))

      for (const precio of recentPrices.slice(0, 10)) {
        const producto = productoMap.get(precio.id_producto)
        const establecimiento = relevantStores.find(e => e.id_establecimiento === precio.id_establecimiento)
        console.log(`  ${producto?.nombre} en ${establecimiento?.nombre}: $UYU ${precio.precio}`)
      }

      return { establecimientos: relevantStores, productos, precios: recentPrices }
    }

    return { establecimientos: relevantStores, productos, precios: [] }

  } catch (err: any) {
    console.error('SIPC error:', err.message)
    throw err
  }
}

processSIPC().catch(console.error)
