import { describe, expect, it } from 'vitest'
import {
  caminoX,
  coincide,
  ENTRADA,
  ESTANTES,
  estanteRect,
  instrucciones,
  LIENZO,
  MUROS,
  PASILLOS,
  PUERTA,
  ruta,
  textoLugar,
} from './mapaAlmacen'

describe('mapa del almacén', () => {
  it('el texto del lugar es el mismo que guarda el servidor', () => {
    expect(textoLugar('ROJO', 3, 3)).toBe('Pasillo Rojo, estante 3, arriba')
    expect(textoLugar('AZUL', 1, 1)).toBe('Pasillo Azul, estante 1, abajo')
    expect(textoLugar('VERDE', 5, 2)).toBe('Pasillo Verde, estante 5, al medio')
  })

  it('todos los estantes caben dentro de los muros, no se tocan y el 1 está junto a la entrada', () => {
    for (const p of PASILLOS) {
      for (let e = 1; e <= ESTANTES; e++) {
        const r = estanteRect(p, e)
        expect(r.x).toBeGreaterThan(MUROS.x)
        expect(r.x + r.ancho).toBeLessThan(MUROS.x + MUROS.ancho)
        expect(r.y).toBeGreaterThan(MUROS.y)
        expect(r.y + r.alto).toBeLessThan(ENTRADA.y)
        if (e > 1) expect(r.y + r.alto).toBeLessThan(estanteRect(p, e - 1).y)
      }
      // Los estantes quedan a la izquierda del camino del pasillo
      expect(estanteRect(p, 1).x + estanteRect(p, 1).ancho).toBeLessThan(caminoX(p))
    }
    expect(estanteRect('ROJO', 1).y + estanteRect('ROJO', 1).alto).toBeGreaterThan(estanteRect('ROJO', 5).y)
  })

  it('la ruta sale de la puerta, cruza el pasillo de entrada y termina frente al estante', () => {
    const puntos = ruta('NARANJA', 4)
    const [inicio, , giro, fin] = puntos
    expect(inicio?.x).toBe(PUERTA.x + PUERTA.ancho / 2)
    expect(inicio?.y).toBeGreaterThan(MUROS.y + MUROS.alto)
    expect(inicio?.y).toBeLessThan(LIENZO.alto)
    expect(giro?.x).toBe(caminoX('NARANJA'))
    const r = estanteRect('NARANJA', 4)
    expect(fin?.y).toBe(r.y + r.alto / 2)
    // Solo tramos rectos (horizontales o verticales)
    for (let i = 1; i < puntos.length; i++) {
      const a = puntos[i - 1]!
      const b = puntos[i]!
      expect(a.x === b.x || a.y === b.y).toBe(true)
    }
  })

  it('las instrucciones dicen hacia dónde girar, qué estante contar y dónde mirar', () => {
    const rojo = instrucciones('ROJO', 3, 3, 'Perno hexagonal')
    expect(rojo.map((p) => p.icono)).toEqual(['puerta', 'girar-izquierda', 'caminar', 'mirar', 'encontrado'])
    expect(rojo[1]?.texto).toBe('Gira a la izquierda, pasa el pasillo azul y llega al pasillo ROJO (el segundo a tu izquierda).')
    expect(rojo[2]?.texto).toContain('hasta el número 3')
    expect(rojo[3]?.texto).toContain('Mira arriba')
    expect(rojo[4]?.texto).toBe('¡Ahí está: Perno hexagonal!')

    const verde = instrucciones('VERDE', 1, 1)
    expect(verde[1]?.texto).toBe('Gira a la derecha y llega al pasillo VERDE (el primero a tu derecha).')
    expect(verde[2]?.texto).toContain('el estante 1 es el primero')
    expect(verde[3]?.texto).toContain('Mira abajo')
  })

  it('busca por palabras sin importar tildes ni mayúsculas', () => {
    expect(coincide('per hex', 'Perno hexagonal 3/8', 'PER-3802')).toBe(true)
    expect(coincide('candado bronce', 'Candado de BRONCE 40 mm')).toBe(true)
    expect(coincide('martillo', 'Candado de bronce')).toBe(false)
    expect(coincide('ALAMBRE', 'Alambre negro N° 16')).toBe(true)
  })
})
