import type { PasilloAlmacen } from '@/api/tipos'

/**
 * Mapa del almacen pensado para que cualquiera (hasta un nino) encuentre un producto:
 *
 *   ┌──────────────────────────────────────────────┐
 *   │  ROJO      AZUL        VERDE      NARANJA    │   <- letreros de colores
 *   │ [5]|     [5]|        [5]|       [5]|          │
 *   │ [4]|     [4]|        [4]|       [4]|          │   [n] = estante n (1 = el mas cerca de la entrada)
 *   │ [3]|     [3]|        [3]|       [3]|          │    |  = camino del pasillo (los estantes quedan a la izquierda)
 *   │ [2]|     [2]|        [2]|       [2]|          │
 *   │ [1]|     [1]|        [1]|       [1]|          │
 *   │ ═════════════ pasillo de entrada ═══════════  │
 *   └───────────────────── PUERTA ──────────────────┘
 *
 * Cada estante tiene 3 niveles: abajo (1), al medio (2) y arriba (3). Debe coincidir con PasilloAlmacen del backend.
 */
export const PASILLOS: PasilloAlmacen[] = ['ROJO', 'AZUL', 'VERDE', 'NARANJA']
export const ESTANTES = 5
export const NIVELES = 3

export interface InfoPasillo {
  codigo: PasilloAlmacen
  nombre: string
  /** Color de relleno (se ve igual en tema claro y oscuro) */
  color: string
  /** Color del texto sobre el relleno */
  texto: string
  lado: 'izquierda' | 'derecha'
  /** Posicion contando desde la puerta hacia su lado (1 = el primero que se ve) */
  desdeLaPuerta: number
}

export const INFO_PASILLO: Record<PasilloAlmacen, InfoPasillo> = {
  ROJO: { codigo: 'ROJO', nombre: 'Rojo', color: '#ef4444', texto: '#ffffff', lado: 'izquierda', desdeLaPuerta: 2 },
  AZUL: { codigo: 'AZUL', nombre: 'Azul', color: '#3b82f6', texto: '#ffffff', lado: 'izquierda', desdeLaPuerta: 1 },
  VERDE: { codigo: 'VERDE', nombre: 'Verde', color: '#22c55e', texto: '#0b2e16', lado: 'derecha', desdeLaPuerta: 1 },
  NARANJA: { codigo: 'NARANJA', nombre: 'Naranja', color: '#f97316', texto: '#ffffff', lado: 'derecha', desdeLaPuerta: 2 },
}

export function nombreNivel(nivel: number): string {
  return nivel === 1 ? 'Abajo' : nivel === 2 ? 'Al medio' : 'Arriba'
}

/** Igual al texto que guarda el backend: "Pasillo Rojo, estante 3, arriba". */
export function textoLugar(pasillo: PasilloAlmacen, estante: number, nivel: number): string {
  return `Pasillo ${INFO_PASILLO[pasillo].nombre}, estante ${estante}, ${nombreNivel(nivel).toLowerCase()}`
}

// ---------- dibujo (coordenadas del SVG: viewBox 0 0 1000 720) ----------

export const LIENZO = { ancho: 1000, alto: 720 }
export const MUROS = { x: 40, y: 40, ancho: 920, alto: 600 }
/** Pasillo de entrada (franja horizontal junto a la puerta) */
export const ENTRADA = { y: 470, alto: 90 }
/** Hueco de la puerta en el muro de abajo */
export const PUERTA = { x: 450, ancho: 100, y: MUROS.y + MUROS.alto }
/** Centro del camino de cada pasillo */
const CAMINO_X: Record<PasilloAlmacen, number> = { ROJO: 225, AZUL: 455, VERDE: 685, NARANJA: 915 }
export const ANCHO_CAMINO = 60
const ANCHO_ESTANTE = 130
const ALTO_ESTANTE = 60
const SEPARACION = 10

export function caminoX(pasillo: PasilloAlmacen): number {
  return CAMINO_X[pasillo]
}

/** Rectangulo del estante (a la izquierda del camino; el 1 abajo, junto al pasillo de entrada). */
export function estanteRect(pasillo: PasilloAlmacen, estante: number) {
  const y = ENTRADA.y - SEPARACION - estante * ALTO_ESTANTE - (estante - 1) * SEPARACION
  return { x: CAMINO_X[pasillo] - ANCHO_CAMINO / 2 - ANCHO_ESTANTE, y, ancho: ANCHO_ESTANTE, alto: ALTO_ESTANTE }
}

export interface Punto {
  x: number
  y: number
}

/**
 * Camino desde la puerta hasta el estante: subir al pasillo de entrada, ir hacia el pasillo del color, subir por su
 * camino hasta la altura del estante. El ultimo punto queda frente al estante.
 */
export function ruta(pasillo: PasilloAlmacen, estante: number): Punto[] {
  const puerta = { x: PUERTA.x + PUERTA.ancho / 2, y: PUERTA.y + 36 }
  const centroEntrada = ENTRADA.y + ENTRADA.alto / 2
  const rect = estanteRect(pasillo, estante)
  const x = CAMINO_X[pasillo]
  return [puerta, { x: puerta.x, y: centroEntrada }, { x, y: centroEntrada }, { x, y: rect.y + rect.alto / 2 }]
}

/** Puntos como atributo "points" de un polyline. */
export function puntosSvg(puntos: Punto[]): string {
  return puntos.map((p) => `${p.x},${p.y}`).join(' ')
}

// ---------- instrucciones ----------

export interface PasoRuta {
  /** Icono sugerido para el paso */
  icono: 'puerta' | 'girar-izquierda' | 'girar-derecha' | 'caminar' | 'mirar' | 'encontrado'
  texto: string
}

function ordinal(n: number): string {
  return n === 1 ? 'primero' : n === 2 ? 'segundo' : `${n}.º`
}

/** Instrucciones paso a paso, en palabras simples, desde que entras por la puerta. */
export function instrucciones(pasillo: PasilloAlmacen, estante: number, nivel: number, producto?: string): PasoRuta[] {
  const info = INFO_PASILLO[pasillo]
  const pasos: PasoRuta[] = [{ icono: 'puerta', texto: 'Entra por la puerta y camina derecho hasta el pasillo de entrada.' }]
  const otro = PASILLOS.find((p) => INFO_PASILLO[p].lado === info.lado && INFO_PASILLO[p].desdeLaPuerta === 1)
  const pasar = info.desdeLaPuerta > 1 && otro ? `, pasa el pasillo ${INFO_PASILLO[otro].nombre.toLowerCase()}` : ''
  pasos.push({
    icono: info.lado === 'izquierda' ? 'girar-izquierda' : 'girar-derecha',
    texto: `Gira a la ${info.lado}${pasar} y llega al pasillo ${info.nombre.toUpperCase()} (el ${ordinal(info.desdeLaPuerta)} a tu ${info.lado}).`,
  })
  pasos.push({
    icono: 'caminar',
    texto:
      estante === 1
        ? `Entra al pasillo ${info.nombre.toLowerCase()}: el estante 1 es el primero, a tu izquierda.`
        : `Entra al pasillo ${info.nombre.toLowerCase()} y cuenta los estantes de tu izquierda hasta el número ${estante}.`,
  })
  pasos.push({
    icono: 'mirar',
    texto:
      nivel === 1
        ? 'Mira abajo, en la parte que está cerca del piso.'
        : nivel === 2
          ? 'Mira al medio, a la altura de tu pecho.'
          : 'Mira arriba, en la parte más alta (pide ayuda si no alcanzas).',
  })
  pasos.push({ icono: 'encontrado', texto: producto ? `¡Ahí está: ${producto}!` : '¡Ahí está!' })
  return pasos
}

/** Busca en los productos del mapa por palabras (sin importar mayusculas ni tildes), como la busqueda del sistema. */
export function coincide(texto: string, ...campos: string[]): boolean {
  const normalizar = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const palabras = normalizar(texto).split(/\s+/).filter(Boolean)
  const donde = normalizar(campos.join(' '))
  return palabras.every((p) => donde.includes(p))
}
