import { describe, expect, it } from 'vitest'
import { alcanzaPara, desglosarStock, nombreEmpaque } from './desglose'

const millar = { nombre: 'Millar', factor: 1000 }
const ciento = { nombre: 'Ciento', factor: 100 }
const docena = { nombre: 'Docena', factor: 12 }
const gruesa = { nombre: 'Gruesa', factor: 144 }

describe('desglose del stock en empaques', () => {
  it('lee el stock como lo cuenta el personal', () => {
    expect(desglosarStock(1250, 'UNIDAD', [millar, ciento])).toBe('1 millar, 2 cientos y 50 sueltas')
    expect(desglosarStock(1250, 'UNIDAD', [ciento])).toBe('12 cientos y 50 sueltas')
    expect(desglosarStock(300, 'UNIDAD', [millar, ciento])).toBe('3 cientos')
    expect(desglosarStock(101, 'UNIDAD', [ciento])).toBe('1 ciento y 1 suelta')
  })

  it('no mezcla docenas con cientos, pero sí docenas con gruesas', () => {
    expect(desglosarStock(1250, 'UNIDAD', [millar, ciento, docena])).toBe('1 millar, 2 cientos y 50 sueltas')
    expect(desglosarStock(329, 'UNIDAD', [gruesa, docena])).toBe('2 gruesas, 3 docenas y 5 sueltas')
  })

  it('no dice nada si no hay empaques o no alcanza ni para uno', () => {
    expect(desglosarStock(80, 'UNIDAD', [ciento])).toBeNull()
    expect(desglosarStock(1250, 'UNIDAD', [])).toBeNull()
    expect(desglosarStock(0, 'UNIDAD', [ciento])).toBeNull()
  })

  it('en kilos y metros deja el resto con decimales', () => {
    expect(desglosarStock(126.5, 'KILO', [{ nombre: 'Saco 50 kg', factor: 50 }])).toBe('2 sacos 50 kg y 26.5 kg')
    expect(desglosarStock(250, 'METRO', [{ nombre: 'Rollo', factor: 100 }])).toBe('2 rollos y 50 m')
  })

  it('pone los nombres en plural', () => {
    expect(nombreEmpaque('Caja x100', 3)).toBe('cajas x100')
    expect(nombreEmpaque('Medio ciento', 2)).toBe('medios cientos')
    expect(nombreEmpaque('Cuarto de ciento', 2)).toBe('cuartos de ciento')
    expect(nombreEmpaque('Par', 4)).toBe('pares')
    expect(nombreEmpaque('Galón', 2)).toBe('galones')
    expect(nombreEmpaque('Millar', 1)).toBe('millar')
  })

  it('dice para cuántos empaques alcanza de cada tipo', () => {
    expect(alcanzaPara(1250, [millar, ciento, docena])).toBe('Alcanza para 1 millar · 12 cientos · 104 docenas')
    expect(alcanzaPara(5, [ciento])).toBeNull()
  })
})
