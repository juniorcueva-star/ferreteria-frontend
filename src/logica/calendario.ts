import type { EventoAgenda, TipoEventoAgenda } from '@/api/tipos'
import { soles } from './formato'

/**
 * Calendario de cobranzas y entregas. Las fechas viajan como texto AAAA-MM-DD (igual que el backend) y se calculan
 * en UTC para que el cambio de hora o la zona del navegador nunca muevan un dia.
 */

export const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] as const

function aFecha(iso: string): Date {
  const [anio = 1970, mes = 1, dia = 1] = iso.split('-').map(Number)
  return new Date(Date.UTC(anio, mes - 1, dia))
}

function aIso(fecha: Date): string {
  return fecha.toISOString().slice(0, 10)
}

export function sumarDias(iso: string, dias: number): string {
  const fecha = aFecha(iso)
  fecha.setUTCDate(fecha.getUTCDate() + dias)
  return aIso(fecha)
}

/** Primer dia del mes de la fecha, movido n meses (Ej: ("2026-12-15", 1) -> "2027-01-01"). */
export function inicioDeMes(iso: string, meses = 0): string {
  const fecha = aFecha(iso)
  return aIso(new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth() + meses, 1)))
}

/** "diciembre de 2026" */
export function nombreMes(iso: string): string {
  const fecha = aFecha(iso)
  return `${MESES[fecha.getUTCMonth()] ?? ''} de ${fecha.getUTCFullYear()}`
}

/** "martes 1 de diciembre" */
export function nombreDia(iso: string): string {
  const fecha = aFecha(iso)
  const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
  return `${dias[fecha.getUTCDay()] ?? ''} ${fecha.getUTCDate()} de ${MESES[fecha.getUTCMonth()] ?? ''}`
}

export function numeroDia(iso: string): number {
  return aFecha(iso).getUTCDate()
}

/**
 * Las 6 semanas (lunes a domingo) que se ven en la pantalla del mes; siempre 42 dias para que el cuadro no salte.
 * El primero y el ultimo son el rango que se pide al servidor.
 */
export function semanasDelMes(inicio: string): string[][] {
  const primero = aFecha(inicioDeMes(inicio))
  const desdeLunes = (primero.getUTCDay() + 6) % 7
  const arranque = sumarDias(aIso(primero), -desdeLunes)
  return Array.from({ length: 6 }, (_, s) => Array.from({ length: 7 }, (_, d) => sumarDias(arranque, s * 7 + d)))
}

export function mismoMes(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7)
}

/** Eventos agrupados por dia (AAAA-MM-DD), en el orden en que llegan. */
export function porDia(eventos: EventoAgenda[]): Map<string, EventoAgenda[]> {
  const mapa = new Map<string, EventoAgenda[]>()
  for (const e of eventos) {
    mapa.set(e.fecha, [...(mapa.get(e.fecha) ?? []), e])
  }
  return mapa
}

export interface InfoTipo {
  /** Verbo corto para el cuadro del mes */
  etiqueta: string
  /** Leyenda */
  leyenda: string
  /** Clases de color (fondo suave + texto) que se leen en tema claro y oscuro */
  clases: string
  punto: string
}

export const INFO_TIPO: Record<TipoEventoAgenda, InfoTipo> = {
  COBRANZA: { etiqueta: 'Cobrar', leyenda: 'Cobrar un fiado', clases: 'bg-peligro-claro text-peligro', punto: 'bg-peligro' },
  ENTREGA: { etiqueta: 'Entregar', leyenda: 'Entregar un encargo', clases: 'bg-info-claro text-info', punto: 'bg-info' },
  COTIZACION: { etiqueta: 'Llamar', leyenda: 'Cotización por vencer', clases: 'bg-marca-claro text-marca-texto', punto: 'bg-marca' },
}

/** Texto corto para el cuadro del dia: "Cobrar S/ 90.00", "Entregar EN-000003", "Llamar COT-000007". */
export function textoCorto(e: EventoAgenda): string {
  const etiqueta = INFO_TIPO[e.tipo].etiqueta
  return e.tipo === 'COBRANZA' ? `${etiqueta} ${soles(e.monto)}` : `${etiqueta} ${e.codigo}`
}

/** Segunda linea del cuadro del dia: el monto a cobrar o, si no, a quien se entrega o se llama. */
export function detalleCorto(e: EventoAgenda): string {
  return e.tipo === 'COBRANZA' ? soles(e.monto) : (e.clienteNombre ?? e.codigo)
}

/** Frase completa para la lista del dia, en palabras simples. */
export function textoLargo(e: EventoAgenda): string {
  const cliente = e.clienteNombre ?? 'cliente sin registrar'
  switch (e.tipo) {
    case 'COBRANZA':
      return `Cobrar ${soles(e.monto)} a ${cliente} (venta ${e.codigo})`
    case 'ENTREGA':
      return `Entregar ${e.descripcion ?? e.codigo} a ${cliente} (${e.codigo})`
    case 'COTIZACION':
      return `Vence la cotización ${e.codigo} de ${cliente} por ${soles(e.monto)}: llamar para cerrar la venta`
  }
}

/** Cuanto hay por cobrar y cuantas entregas hay en una lista de eventos (para el resumen del mes). */
export function resumen(eventos: EventoAgenda[]): { porCobrar: number; cobranzas: number; entregas: number; cotizaciones: number } {
  let centimos = 0
  let cobranzas = 0
  let entregas = 0
  let cotizaciones = 0
  for (const e of eventos) {
    if (e.tipo === 'COBRANZA') {
      cobranzas++
      centimos += Math.round(e.monto * 100)
    } else if (e.tipo === 'ENTREGA') {
      entregas++
    } else {
      cotizaciones++
    }
  }
  return { porCobrar: centimos / 100, cobranzas, entregas, cotizaciones }
}

/** "3 fiados y 1 encargo no tienen fecha" o null si todo tiene fecha. */
export function textoSinFecha(cobranzas: number, entregas: number): string | null {
  const partes = [
    cobranzas > 0 ? `${cobranzas} ${cobranzas === 1 ? 'fiado' : 'fiados'}` : null,
    entregas > 0 ? `${entregas} ${entregas === 1 ? 'encargo' : 'encargos'}` : null,
  ].filter((p): p is string => p !== null)
  if (partes.length === 0) return null
  const total = cobranzas + entregas
  return `${partes.join(' y ')} ${total === 1 ? 'no tiene' : 'no tienen'} fecha y no ${total === 1 ? 'aparece' : 'aparecen'} en el calendario`
}

/** Dias de atraso: "hace 1 día", "hace 4 días". */
export function textoAtraso(fecha: string, hoy: string): string {
  const dias = Math.round((aFecha(hoy).getTime() - aFecha(fecha).getTime()) / 86_400_000)
  return dias === 1 ? 'hace 1 día' : `hace ${dias} días`
}
