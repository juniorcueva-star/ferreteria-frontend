import { describe, expect, it } from 'vitest'
import type { EventoAgenda } from '@/api/tipos'
import { soles } from './formato'
import {
  detalleCorto,
  inicioDeMes,
  nombreDia,
  nombreMes,
  porDia,
  resumen,
  semanasDelMes,
  sumarDias,
  textoAtraso,
  textoCorto,
  textoLargo,
  textoSinFecha,
} from './calendario'

function evento(parcial: Partial<EventoAgenda>): EventoAgenda {
  return {
    tipo: 'COBRANZA',
    fecha: '2026-12-05',
    id: 1,
    codigo: 'B001-000023',
    descripcion: null,
    clienteId: 7,
    clienteNombre: 'Carlos Rojas',
    clienteTelefono: '987654321',
    monto: 90,
    ubicacionId: 2,
    ubicacionNombre: 'Tienda Centro',
    atrasado: false,
    ...parcial,
  }
}

describe('calendario', () => {
  it('arma 6 semanas de lunes a domingo que cubren todo el mes', () => {
    const semanas = semanasDelMes('2026-12-15')
    expect(semanas).toHaveLength(6)
    expect(semanas.every((s) => s.length === 7)).toBe(true)
    // El 1 de diciembre de 2026 es martes: la primera fila empieza el lunes 30 de noviembre
    expect(semanas[0]?.[0]).toBe('2026-11-30')
    expect(semanas[0]?.[1]).toBe('2026-12-01')
    expect(semanas.flat()).toContain('2026-12-31')
    expect(semanas[5]?.[6]).toBe('2027-01-10')
  })

  it('cuando el mes empieza en lunes, la primera fila empieza ese dia', () => {
    expect(semanasDelMes('2027-02-01')[0]?.[0]).toBe('2027-02-01')
  })

  it('mueve meses y dias sin saltarse el cambio de año', () => {
    expect(inicioDeMes('2026-12-15', 1)).toBe('2027-01-01')
    expect(inicioDeMes('2026-01-31', -1)).toBe('2025-12-01')
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01')
    expect(nombreMes('2026-12-01')).toBe('diciembre de 2026')
    expect(nombreDia('2026-12-01')).toBe('martes 1 de diciembre')
  })

  it('agrupa por dia y resume lo que hay por cobrar', () => {
    const eventos = [
      evento({ id: 1, monto: 90.1 }),
      evento({ id: 2, tipo: 'ENTREGA', codigo: 'EN-000003', descripcion: '2 Paquete de Cemento' }),
      evento({ id: 3, fecha: '2026-12-09', monto: 0.2 }),
      evento({ id: 4, fecha: '2026-12-09', tipo: 'COTIZACION', codigo: 'COT-000007', monto: 30 }),
    ]
    const dias = porDia(eventos)
    expect(dias.get('2026-12-05')?.map((e) => e.id)).toEqual([1, 2])
    expect(dias.get('2026-12-09')).toHaveLength(2)
    expect(resumen(eventos)).toEqual({ porCobrar: 90.3, cobranzas: 2, entregas: 1, cotizaciones: 1 })
  })

  it('escribe cada tarea en palabras simples', () => {
    expect(textoCorto(evento({}))).toBe(`Cobrar ${soles(90)}`)
    expect(textoLargo(evento({}))).toBe(`Cobrar ${soles(90)} a Carlos Rojas (venta B001-000023)`)
    expect(textoLargo(evento({ tipo: 'ENTREGA', codigo: 'EN-000003', descripcion: '2 Paquete de Cemento' }))).toBe(
      'Entregar 2 Paquete de Cemento a Carlos Rojas (EN-000003)',
    )
    expect(textoCorto(evento({ tipo: 'COTIZACION', codigo: 'COT-000007' }))).toBe('Llamar COT-000007')
    expect(detalleCorto(evento({}))).toBe(soles(90))
    expect(detalleCorto(evento({ tipo: 'ENTREGA', codigo: 'EN-000003' }))).toBe('Carlos Rojas')
    expect(detalleCorto(evento({ tipo: 'COTIZACION', codigo: 'COT-000007', clienteNombre: null }))).toBe('COT-000007')
    expect(textoLargo(evento({ tipo: 'COTIZACION', codigo: 'COT-000007', clienteNombre: null, monto: 30 }))).toBe(
      `Vence la cotización COT-000007 de cliente sin registrar por ${soles(30)}: llamar para cerrar la venta`,
    )
  })

  it('avisa lo que no tiene fecha y cuánto se atrasó', () => {
    expect(textoSinFecha(0, 0)).toBeNull()
    expect(textoSinFecha(1, 0)).toBe('1 fiado no tiene fecha y no aparece en el calendario')
    expect(textoSinFecha(3, 1)).toBe('3 fiados y 1 encargo no tienen fecha y no aparecen en el calendario')
    expect(textoAtraso('2026-11-30', '2026-12-01')).toBe('hace 1 día')
    expect(textoAtraso('2026-11-27', '2026-12-01')).toBe('hace 4 días')
  })
})
