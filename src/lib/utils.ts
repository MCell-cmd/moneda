import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number, currency: 'UYU' | 'BRL' | 'USD'): string {
  const locales: Record<string, string> = {
    UYU: 'es-UY',
    BRL: 'pt-BR',
    USD: 'en-US',
  }
  return new Intl.NumberFormat(locales[currency], {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount)
}

export function getToday(): string {
  return new Date().toISOString().split('T')[0]
}
