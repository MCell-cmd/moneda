import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export const revalidate = 3600 // 1 hora (los descuentos no cambian frecuentemente)

export async function GET() {
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
  const todayName = dayNames[new Date().getDay()]
  const todayDate = new Date().toISOString().split('T')[0]

  const { data: allDiscounts } = await supabase
    .from('discounts')
    .select('*')
    .eq('is_active', true)

  if (!allDiscounts) return NextResponse.json({ today: [], upcoming: [] })

  const todayDiscounts = allDiscounts.filter(d =>
    d.valid_days.includes(todayName) &&
    (!d.valid_until || d.valid_until >= todayDate)
  )

  // Próximo descuento (para cuando hoy no hay)
  const upcomingDiscounts = allDiscounts.filter(d =>
    !d.valid_days.includes(todayName) &&
    (!d.valid_until || d.valid_until >= todayDate)
  ).map(d => {
    // Calcular cuántos días faltan
    const todayIndex = new Date().getDay()
    const dayIndexMap: Record<string, number> = {
      sunday: 0, monday: 1, tuesday: 2, wednesday: 3,
      thursday: 4, friday: 5, saturday: 6
    }
    const nextDayIndex = d.valid_days.reduce((closest: number, day: string) => {
      const dayIdx = dayIndexMap[day]
      const diff = (dayIdx - todayIndex + 7) % 7
      const closestDiff = (closest - todayIndex + 7) % 7
      return diff < closestDiff ? dayIdx : closest
    }, dayIndexMap[d.valid_days[0]])

    const daysUntil = (nextDayIndex - todayIndex + 7) % 7 || 7
    return { ...d, daysUntil }
  }).sort((a, b) => a.daysUntil - b.daysUntil)

  return NextResponse.json({
    today: todayDiscounts,
    upcoming: upcomingDiscounts.slice(0, 3),
    currentDay: todayName,
    timestamp: new Date().toISOString(),
  })
}
