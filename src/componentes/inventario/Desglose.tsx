import type { EmpaqueResponse, UnidadBase } from '@/api/tipos'
import { desglosarStock } from '@/logica/desglose'

/** Linea chica debajo de un stock: "= 1 millar, 2 cientos y 50 sueltas". No muestra nada si no hay empaques. */
export function Desglose({ cantidad, unidad, empaques }: { cantidad: number; unidad: UnidadBase; empaques: EmpaqueResponse[] }) {
  const texto = desglosarStock(cantidad, unidad, empaques)
  if (!texto) return null
  return (
    <span className="mt-0.5 block whitespace-nowrap font-sans text-xs font-normal text-tinta-tenue" data-testid="desglose-stock">
      = {texto}
    </span>
  )
}
