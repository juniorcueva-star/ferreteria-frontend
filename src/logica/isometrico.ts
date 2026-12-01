import type { PasilloAlmacen } from '@/api/tipos'
import { ENTRADA, estanteRect, MUROS, PUERTA, ruta, type Punto } from './mapaAlmacen'

/**
 * Vista 3D "dibujada" del mapa del almacen (proyeccion axonometrica, como en los juegos de construir ciudades).
 * Usa las mismas medidas del plano (logica/mapaAlmacen.ts): cada punto del piso (x, y) y su altura z se pasan a la
 * pantalla. Se ve desde la esquina de la puerta hacia el fondo, asi las caras de los estantes que dan al pasillo
 * (donde estan los productos) quedan de frente.
 */

/**
 * Se gira la vista 30 grados (no 45 como un isometrico clasico) para que la puerta quede abajo, como en el plano, y
 * "a tu izquierda" sea la izquierda de la pantalla. INCLINACION aplasta el piso (vista desde arriba en diagonal).
 */
const GIRO = Math.PI / 6
const COS = Math.cos(GIRO)
const SEN = Math.sin(GIRO)
const INCLINACION = 0.62

/** Altura de un estante y de cada uno de sus 3 niveles (en unidades del plano). */
export const ALTO_NIVEL = 22
export const ALTO_ESTANTE = ALTO_NIVEL * 3
/** Altura de las paredes del fondo y de los letreros de cada pasillo. */
export const ALTO_PARED = 46
export const ALTO_LETRERO = 92

/** Punto del almacen (x, y en el piso; z hacia arriba) en la pantalla. */
export function iso(x: number, y: number, z = 0): Punto {
  return { x: x * COS - y * SEN, y: (x * SEN + y * COS) * INCLINACION - z }
}

/** Matriz SVG para dibujar sobre el piso con las coordenadas del plano (textos y franjas pintadas en el suelo). */
export const MATRIZ_PISO = `matrix(${COS} ${SEN * INCLINACION} ${-SEN} ${COS * INCLINACION} 0 0)`

export function poligono(puntos: Punto[]): string {
  return puntos.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
}

/** Recuadro de la pantalla que contiene todo el dibujo (para el viewBox del SVG). */
export const MARCO_ISO = (() => {
  const izquierda = iso(MUROS.x, MUROS.y + MUROS.alto).x - 30
  const derecha = iso(MUROS.x + MUROS.ancho, MUROS.y).x + 30
  const arriba = iso(MUROS.x, MUROS.y, ALTO_LETRERO + 40).y
  const abajo = iso(MUROS.x + MUROS.ancho, MUROS.y + MUROS.alto).y + 30
  return { x: izquierda, y: arriba, ancho: derecha - izquierda, alto: abajo - arriba }
})()

export interface CarasCaja {
  /** Techo del estante */
  arriba: Punto[]
  /** Cara que da al pasillo (este): ahi se ven los niveles */
  frente: Punto[]
  /** Costado que mira a la puerta (sur) */
  costado: Punto[]
}

/** Las tres caras visibles de un estante. */
export function carasEstante(pasillo: PasilloAlmacen, estante: number): CarasCaja {
  const r = estanteRect(pasillo, estante)
  const x0 = r.x
  const x1 = r.x + r.ancho
  const y0 = r.y
  const y1 = r.y + r.alto
  const h = ALTO_ESTANTE
  return {
    arriba: [iso(x0, y0, h), iso(x1, y0, h), iso(x1, y1, h), iso(x0, y1, h)],
    frente: [iso(x1, y0, 0), iso(x1, y1, 0), iso(x1, y1, h), iso(x1, y0, h)],
    costado: [iso(x0, y1, 0), iso(x1, y1, 0), iso(x1, y1, h), iso(x0, y1, h)],
  }
}

/** Parte de la cara del pasillo que corresponde a un nivel (1 abajo, 2 al medio, 3 arriba). */
export function celdaNivel(pasillo: PasilloAlmacen, estante: number, nivel: number): Punto[] {
  const r = estanteRect(pasillo, estante)
  const x = r.x + r.ancho
  const z0 = (nivel - 1) * ALTO_NIVEL
  const z1 = nivel * ALTO_NIVEL
  return [iso(x, r.y, z0), iso(x, r.y + r.alto, z0), iso(x, r.y + r.alto, z1), iso(x, r.y, z1)]
}

/** Cajitas de carton apoyadas en un nivel (hasta 3), para que se vea que ahi hay productos. */
export function cajitasEnNivel(pasillo: PasilloAlmacen, estante: number, nivel: number, cantidad: number): Punto[][] {
  const r = estanteRect(pasillo, estante)
  const x = r.x + r.ancho
  const z0 = (nivel - 1) * ALTO_NIVEL + 2
  const lado = Math.min(14, (r.alto - 8) / 3 - 2)
  const alto = ALTO_NIVEL - 8
  return Array.from({ length: Math.min(cantidad, 3) }, (_, i) => {
    const y = r.y + 5 + i * (lado + 4)
    return [iso(x, y, z0), iso(x, y + lado, z0), iso(x, y + lado, z0 + alto), iso(x, y, z0 + alto)]
  })
}

/** Centro del techo de un estante (para su numero). */
export function centroTecho(pasillo: PasilloAlmacen, estante: number): Punto {
  const r = estanteRect(pasillo, estante)
  return iso(r.x + r.ancho / 2, r.y + r.alto / 2, ALTO_ESTANTE)
}

/** Camino desde la puerta hasta el frente del estante, en la pantalla. */
export function rutaIso(pasillo: PasilloAlmacen, estante: number): Punto[] {
  return ruta(pasillo, estante).map((p) => iso(p.x, p.y))
}

/** Camino como atributo "d" de un path (lo usa la animacion del muñequito). */
export function caminoSvg(puntos: Punto[]): string {
  return puntos.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
}

export function largo(puntos: Punto[]): number {
  let total = 0
  for (let i = 1; i < puntos.length; i++) {
    const a = puntos[i - 1]
    const b = puntos[i]
    if (a && b) total += Math.hypot(b.x - a.x, b.y - a.y)
  }
  return total
}

/** Segundos que tarda el muñequito en llegar: rapido pero que se pueda seguir con la vista. */
export function duracionCaminata(puntos: Punto[]): number {
  return Math.min(6, Math.max(2, largo(puntos) / 260))
}

/** Donde se para la persona al entrar (afuera de la puerta). */
export const ENTRADA_PERSONA = iso(PUERTA.x + PUERTA.ancho / 2, PUERTA.y + 36)
/** Centro del pasillo de entrada, para su nombre pintado en el piso. */
export const CENTRO_ENTRADA = { x: MUROS.x + MUROS.ancho / 2, y: ENTRADA.y + ENTRADA.alto / 2 }

// ---------- vista elegida (3D o plano) ----------

export type VistaMapa = '3d' | 'plano'
const CLAVE_VISTA = 'ferreteria.vistaMapa'

export function leerVista(): VistaMapa {
  try {
    return localStorage.getItem(CLAVE_VISTA) === 'plano' ? 'plano' : '3d'
  } catch {
    return '3d'
  }
}

export function guardarVista(vista: VistaMapa): void {
  try {
    localStorage.setItem(CLAVE_VISTA, vista)
  } catch {
    // Sin almacenamiento (modo privado): solo dura mientras la pagina esta abierta
  }
}
