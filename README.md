# Fronteiro

Comparador de precios frontera Uruguay-Brasil — Río Branco UY / Jaguarão BR.

## Stack

- **Next.js 15** (App Router)
- **TypeScript**
- **Tailwind CSS v4**
- **shadcn/ui** (instalación manual)
- **Supabase** (base de datos y autenticación)
- **Zustand** (estado global)
- **Recharts** (gráficos de tipo de cambio)

## Inicio rápido

```bash
# Instalar dependencias
npm install

# Copiar variables de entorno
cp .env.example .env.local

# Editar .env.local con tus credenciales de Supabase
# Iniciar servidor de desarrollo
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

## Variables de entorno

| Variable | Descripción |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública (anon) de Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave de servicio (solo backend) |
| `EXCHANGERATE_API_KEY` | API de tipo de cambio (opcional) |

## Estructura del proyecto

```
src/
├── app/              # Rutas y layouts (App Router)
├── components/
│   └── ui/           # Componentes shadcn/ui
└── lib/
    └── utils.ts      # Utilidades: cn(), formatCurrency(), getToday()
```

## Contexto de negocio

Fronteiro ayuda a residentes y visitantes de la frontera Uruguay-Brasil a comparar precios de:

- Supermercados en Río Branco (UY) y Jaguarão (BR)
- Free shops en la zona franca
- Tipo de cambio BRL/UYU en tiempo real
- Descuentos BROU para compras en Brasil

La app convierte precios automáticamente entre UYU, BRL y USD para facilitar la comparación.
