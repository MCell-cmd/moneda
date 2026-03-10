import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Fronteiro — Comparador de precios Río Branco / Jaguarão',
  description: 'Compará precios de supermercados y free shops en la frontera Uruguay-Brasil. Tipo de cambio BRL/UYU en tiempo real. Descuentos BROU incluidos.',
  keywords: ['precios', 'frontera', 'uruguay', 'brasil', 'rio branco', 'jaguarão', 'free shop', 'BROU'],
  openGraph: {
    title: 'Fronteiro',
    description: 'Comparador de precios frontera Río Branco / Jaguarão',
    locale: 'es_UY',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-background">
        {children}
      </body>
    </html>
  )
}
