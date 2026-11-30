import { describe, expect, it } from 'vitest'
import type { ImportacionResponse } from '@/api/tipos'
import { avisoImportado, problemaArchivo, puedeConfirmar, resumenImportacion } from './importacion'

const base: ImportacionResponse = {
  guardado: false,
  filas: 4,
  productosNuevos: 2,
  presentaciones: 4,
  categoriasNuevas: [],
  omitidos: [],
  errores: [],
  productos: [],
}

describe('importación de productos desde Excel', () => {
  it('solo acepta Excel .xlsx de hasta 2 MB', () => {
    expect(problemaArchivo({ name: 'catalogo.XLSX', size: 1000 })).toBeNull()
    expect(problemaArchivo({ name: 'catalogo.xls', size: 1000 })).toContain('.xlsx')
    expect(problemaArchivo({ name: 'catalogo.pdf', size: 1000 })).toContain('.xlsx')
    expect(problemaArchivo({ name: 'vacio.xlsx', size: 0 })).toBe('El archivo está vacío.')
    expect(problemaArchivo({ name: 'enorme.xlsx', size: 3 * 1024 * 1024 })).toContain('2 MB')
  })

  it('no deja confirmar con errores o sin productos nuevos', () => {
    expect(puedeConfirmar(base)).toBe(true)
    expect(puedeConfirmar({ ...base, errores: [{ fila: 3, codigo: 'X', mensaje: 'Falta el nombre' }] })).toBe(false)
    expect(puedeConfirmar({ ...base, productosNuevos: 0, presentaciones: 0 })).toBe(false)
  })

  it('resume lo que hará con singular y plural', () => {
    expect(resumenImportacion(base)).toBe('2 productos nuevos · 4 presentaciones')
    expect(
      resumenImportacion({
        ...base,
        productosNuevos: 1,
        presentaciones: 1,
        categoriasNuevas: ['Cadenas'],
        omitidos: [{ fila: 2, codigo: 'A', nombre: 'Perno' }],
      }),
    ).toBe('1 producto nuevo · 1 presentación · 1 categoría nueva · 1 ya existe y se omite')
    expect(avisoImportado(base)).toBe('2 productos importados')
    expect(avisoImportado({ ...base, productosNuevos: 1 })).toBe('1 producto importado')
  })
})
