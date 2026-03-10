'use client'

import { useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X, Loader2 } from 'lucide-react'

interface SearchResult {
  id: string
  name: string
  brand: string | null
}

export function SearchBar({ defaultValue = '' }: { defaultValue?: string }) {
  const [query, setQuery] = useState(defaultValue)
  const [suggestions, setSuggestions] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const router = useRouter()
  const debounceRef = useRef<NodeJS.Timeout>()

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.length < 2) {
      setSuggestions([])
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`/api/products/search?q=${encodeURIComponent(q)}&limit=5`)
      const data = await res.json()
      setSuggestions(data.results ?? [])
    } finally {
      setLoading(false)
    }
  }, [])

  function handleChange(value: string) {
    setQuery(value)
    setOpen(true)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => fetchSuggestions(value), 300)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (query.trim()) {
      setOpen(false)
      router.push(`/buscar?q=${encodeURIComponent(query.trim())}`)
    }
  }

  function handleSelect(result: SearchResult) {
    setOpen(false)
    router.push(`/producto/${result.id}`)
  }

  return (
    <div className="relative w-full">
      <form onSubmit={handleSubmit}>
        <div className="relative flex items-center">
          <Search className="absolute left-3 h-5 w-5 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={e => handleChange(e.target.value)}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 200)}
            placeholder="Buscar producto... (arroz, aceite, whisky...)"
            className="w-full pl-10 pr-12 py-3 bg-white border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
          {loading && (
            <Loader2 className="absolute right-10 h-4 w-4 text-gray-400 animate-spin" />
          )}
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(''); setSuggestions([]) }}
              className="absolute right-3 text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </form>

      {/* Dropdown sugerencias */}
      {open && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
          {suggestions.map(result => (
            <button
              key={result.id}
              onMouseDown={() => handleSelect(result)}
              className="w-full text-left px-4 py-3 hover:bg-gray-50 text-sm border-b border-gray-100 last:border-0"
            >
              <span className="font-medium text-gray-900">{result.name}</span>
              {result.brand && (
                <span className="text-gray-500 ml-2">· {result.brand}</span>
              )}
            </button>
          ))}
          <button
            onMouseDown={handleSubmit as any}
            className="w-full text-left px-4 py-3 text-sm text-teal-600 hover:bg-teal-50 flex items-center gap-2"
          >
            <Search className="h-4 w-4" />
            Ver todos los resultados para "{query}"
          </button>
        </div>
      )}
    </div>
  )
}
