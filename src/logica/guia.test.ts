import { afterEach, describe, expect, it } from 'vitest'
import { tienePermiso, type Permiso } from '@/auth/permisos'
import type { Rol } from '@/api/tipos'
import { avance, guardarHechos, guiaOculta, leerHechos, ocultarGuia, pasosPara } from './guia'

/** Permiso que pide cada ruta de la guia (el mismo de App.tsx). */
const PERMISO_RUTA: Record<string, Permiso> = {
  '/configuracion': 'configuracion.ver',
  '/usuarios': 'usuarios.ver',
  '/productos': 'productos.ver',
  '/compras/nueva': 'compras.registrar',
  '/reportes': 'reportes.ver',
  '/caja': 'caja.usar',
  '/ventas': 'ventas.registrar',
  '/clientes': 'clientes.ver',
  '/cotizaciones/nueva': 'cotizaciones.ver',
  '/reposicion': 'reposicion.ver',
  '/inventario': 'inventario.ver',
  '/movimientos/traslados/nuevo': 'traslados.enviar',
  '/inventario/conteo': 'inventario.ajustar',
  '/mapa-almacen': 'inventario.ver',
}

describe('guía de primeros pasos', () => {
  afterEach(() => localStorage.clear())

  it('cada rol solo tiene pasos a pantallas que puede abrir', () => {
    for (const rol of ['ADMIN', 'VENDEDOR', 'ALMACENERO'] as Rol[]) {
      const pasos = pasosPara(rol)
      expect(pasos.length).toBeGreaterThanOrEqual(5)
      expect(new Set(pasos.map((p) => p.id)).size).toBe(pasos.length)
      for (const paso of pasos) {
        const permiso = PERMISO_RUTA[paso.ruta]
        if (!permiso) throw new Error(`Falta el permiso de la ruta ${paso.ruta}`)
        expect(tienePermiso(rol, permiso), `${rol} no puede abrir ${paso.ruta}`).toBe(true)
      }
    }
  })

  it('recuerda lo hecho por usuario e ignora datos dañados', () => {
    guardarHechos(7, new Set(['caja', 'venta']))
    expect([...leerHechos(7)]).toEqual(['caja', 'venta'])
    expect(leerHechos(8).size).toBe(0)
    localStorage.setItem('ferreteria.guia.hechos.9', '{malo')
    expect(leerHechos(9).size).toBe(0)
  })

  it('calcula el avance y se puede ocultar y volver a mostrar', () => {
    const pasos = pasosPara('VENDEDOR')
    expect(avance(pasos, new Set(['caja']))).toEqual({ hechos: 1, total: pasos.length, completa: false })
    expect(avance(pasos, new Set(pasos.map((p) => p.id))).completa).toBe(true)
    expect(guiaOculta(7)).toBe(false)
    ocultarGuia(7, true)
    expect(guiaOculta(7)).toBe(true)
    ocultarGuia(7, false)
    expect(guiaOculta(7)).toBe(false)
  })
})
