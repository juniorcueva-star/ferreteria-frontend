import type { EmpaqueResponse, UnidadBase } from '@/api/tipos'
import { aMilesimas, deMilesimas } from './decimales'
import { cantidadAgrupada, sufijoUnidad } from './formato'

/**
 * Lee el stock como lo cuenta el personal: 1,250 u = "1 millar, 2 cientos y 50 sueltas".
 *
 * Se usan solo empaques que caben exactamente uno dentro del otro (millar 1000 > ciento 100; la docena de 12 no
 * cabe exacto en un ciento, asi que se omite si ya hay cientos). Asi la lectura nunca mezcla docenas con cientos.
 */

/** Plural de una palabra en castellano: ciento -> cientos, millar -> millares, galon -> galones, caja -> cajas. */
function pluralPalabra(palabra: string): string {
  if (/[aeiouáéó]$/i.test(palabra)) return `${palabra}s`
  if (/[sx]$/i.test(palabra)) return palabra
  if (/z$/i.test(palabra)) return `${palabra.slice(0, -1)}ces`
  if (/ón$/i.test(palabra)) return `${palabra.slice(0, -2)}ones`
  return `${palabra}es`
}

/** Nombre del empaque en minusculas y en plural si corresponde: "Caja x100" -> "cajas x100", "Medio ciento" -> "medios cientos". */
export function nombreEmpaque(nombre: string, cantidad: number): string {
  const palabras = nombre.trim().toLocaleLowerCase('es').split(/\s+/)
  if (cantidad === 1 || palabras.length === 0) return palabras.join(' ')
  const [primera = '', segunda, ...resto] = palabras
  const conMedio = /^(medio|media)$/.test(primera) && segunda !== undefined && /^\p{L}+$/u.test(segunda)
  return [pluralPalabra(primera), ...(segunda === undefined ? [] : [conMedio ? pluralPalabra(segunda) : segunda]), ...resto].join(' ')
}

function unirConY(partes: string[]): string {
  if (partes.length <= 1) return partes.join('')
  return `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`
}

/** Empaques que se usan para leer: de mayor a menor, cada uno cabe exacto en el anterior. */
function cadena(unidad: UnidadBase, empaques: EmpaqueResponse[]): { nombre: string; milesimas: number }[] {
  const elegidos: { nombre: string; milesimas: number }[] = []
  const ordenados = empaques
    .map((e) => ({ nombre: e.nombre, milesimas: aMilesimas(e.factor) }))
    .filter((e) => e.milesimas > 1000 && (unidad !== 'UNIDAD' || e.milesimas % 1000 === 0))
    .sort((a, b) => b.milesimas - a.milesimas)
  for (const e of ordenados) {
    const anterior = elegidos[elegidos.length - 1]
    if (!anterior || (anterior.milesimas > e.milesimas && anterior.milesimas % e.milesimas === 0)) {
      elegidos.push(e)
    }
  }
  return elegidos
}

/**
 * Texto con el stock en empaques, o null si no hay empaques o no alcanza ni para uno (entonces basta el numero).
 * Ej: (1250, UNIDAD, [Millar 1000, Ciento 100]) -> "1 millar, 2 cientos y 50 sueltas".
 */
export function desglosarStock(cantidad: number, unidad: UnidadBase, empaques: EmpaqueResponse[]): string | null {
  let resto = aMilesimas(cantidad)
  if (resto <= 0) return null
  const partes: string[] = []
  for (const e of cadena(unidad, empaques)) {
    const n = Math.floor(resto / e.milesimas)
    if (n > 0) {
      partes.push(`${cantidadAgrupada(n)} ${nombreEmpaque(e.nombre, n)}`)
      resto -= n * e.milesimas
    }
  }
  if (partes.length === 0) return null
  if (resto > 0) {
    const suelto = deMilesimas(resto)
    partes.push(unidad === 'UNIDAD' ? `${cantidadAgrupada(suelto)} ${suelto === 1 ? 'suelta' : 'sueltas'}` : `${cantidadAgrupada(suelto)} ${sufijoUnidad(unidad)}`)
  }
  return unirConY(partes)
}

/**
 * Cuantos empaques completos se pueden entregar de cada tipo, para el texto de ayuda.
 * Ej: (1250, [Millar 1000, Ciento 100, Docena 12]) -> "Alcanza para 1 millar · 12 cientos · 104 docenas".
 */
export function alcanzaPara(cantidad: number, empaques: EmpaqueResponse[]): string | null {
  const stock = aMilesimas(cantidad)
  const partes = empaques
    .map((e) => ({ nombre: e.nombre, n: Math.floor(stock / aMilesimas(e.factor)) }))
    .filter((e) => e.n > 0)
    .map((e) => `${cantidadAgrupada(e.n)} ${nombreEmpaque(e.nombre, e.n)}`)
  return partes.length === 0 ? null : `Alcanza para ${partes.join(' · ')}`
}
