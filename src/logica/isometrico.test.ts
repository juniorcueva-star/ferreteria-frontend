import { describe, expect, it } from 'vitest'
import { ALTO_ESTANTE, carasEstante, celdaNivel, guardarVista, iso, leerVista, MARCO_ISO, rutaIso, duracionCaminata } from './isometrico'
import { caminoX, ESTANTES, estanteRect, PASILLOS, ruta } from './mapaAlmacen'

describe('vista 3D del mapa del almacén', () => {
  it('lo que está más arriba se dibuja más arriba en la pantalla', () => {
    expect(iso(100, 100, 30).y).toBeLessThan(iso(100, 100, 0).y)
    // El fondo del almacén (y chico) queda más arriba que la puerta (y grande)
    expect(iso(500, 40).y).toBeLessThan(iso(500, 640).y)
  })

  it('todo el almacén y los letreros caben en el recuadro del dibujo', () => {
    for (const p of PASILLOS) {
      for (let e = 1; e <= ESTANTES; e++) {
        for (const punto of [...carasEstante(p, e).arriba, ...carasEstante(p, e).frente]) {
          expect(punto.x).toBeGreaterThanOrEqual(MARCO_ISO.x)
          expect(punto.x).toBeLessThanOrEqual(MARCO_ISO.x + MARCO_ISO.ancho)
          expect(punto.y).toBeGreaterThanOrEqual(MARCO_ISO.y)
          expect(punto.y).toBeLessThanOrEqual(MARCO_ISO.y + MARCO_ISO.alto)
        }
      }
    }
  })

  it('el estante del pasillo vecino nunca tapa la cara con los productos', () => {
    // Entre el frente de un estante y el estante del siguiente pasillo hay mas espacio que la altura del estante
    for (let i = 0; i + 1 < PASILLOS.length; i++) {
      const actual = estanteRect(PASILLOS[i] ?? 'ROJO', 1)
      const vecino = estanteRect(PASILLOS[i + 1] ?? 'ROJO', 1)
      expect(vecino.x - (actual.x + actual.ancho)).toBeGreaterThan(ALTO_ESTANTE)
    }
  })

  it('los niveles van de abajo hacia arriba en la cara del pasillo', () => {
    // Misma esquina de cada nivel: cada uno queda justo encima del anterior, sin huecos
    const [abajo, medio, arriba] = [1, 2, 3].map((n) => celdaNivel('ROJO', 3, n))
    expect(medio?.[0]?.y).toBeLessThan(abajo?.[0]?.y ?? 0)
    expect(arriba?.[0]?.y).toBeLessThan(medio?.[0]?.y ?? 0)
    expect(medio?.[0]).toEqual(abajo?.[3])
    expect(arriba?.[0]).toEqual(medio?.[3])
  })

  it('el camino es el mismo del plano y termina frente al estante', () => {
    const camino = rutaIso('VERDE', 2)
    expect(camino).toHaveLength(ruta('VERDE', 2).length)
    const fin = camino[camino.length - 1]
    const r = estanteRect('VERDE', 2)
    expect(fin).toEqual(iso(caminoX('VERDE'), r.y + r.alto / 2))
    expect(duracionCaminata(camino)).toBeGreaterThanOrEqual(2)
    expect(duracionCaminata(camino)).toBeLessThanOrEqual(6)
  })

  it('recuerda la vista elegida (3D por defecto)', () => {
    localStorage.removeItem('ferreteria.vistaMapa')
    expect(leerVista()).toBe('3d')
    guardarVista('plano')
    expect(leerVista()).toBe('plano')
    guardarVista('3d')
    expect(leerVista()).toBe('3d')
  })
})
