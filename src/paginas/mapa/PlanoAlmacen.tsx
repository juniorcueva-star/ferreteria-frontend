import type { KeyboardEvent } from 'react'
import type { LugarEnMapa, PasilloAlmacen } from '@/api/tipos'
import {
  ANCHO_CAMINO,
  caminoX,
  ENTRADA,
  ESTANTES,
  estanteRect,
  INFO_PASILLO,
  LIENZO,
  MUROS,
  PASILLOS,
  PUERTA,
  puntosSvg,
  ruta,
} from '@/logica/mapaAlmacen'

export interface Lugar {
  pasillo: PasilloAlmacen
  estante: number
  nivel?: number
}

/**
 * Plano del almacen visto desde arriba: puerta abajo, pasillo de entrada, 4 pasillos de colores con 5 estantes cada
 * uno (el 1 junto a la entrada). Si hay destino, dibuja el camino desde la puerta y resalta el estante y su nivel.
 */
export function PlanoAlmacen({
  productos,
  destino,
  marcado,
  alElegirEstante,
}: {
  productos: LugarEnMapa[]
  destino: Lugar | null
  /** Estante elegido con un toque (para ver lo que tiene o para ubicar ahi un producto) */
  marcado: Lugar | null
  alElegirEstante: (pasillo: PasilloAlmacen, estante: number) => void
}) {
  const cuenta = new Map<string, number>()
  productos.forEach((p) => cuenta.set(`${p.pasillo}-${p.estante}`, (cuenta.get(`${p.pasillo}-${p.estante}`) ?? 0) + 1))
  const camino = destino ? ruta(destino.pasillo, destino.estante) : null
  const puertaX = PUERTA.x + PUERTA.ancho / 2
  const finMuro = MUROS.x + MUROS.ancho
  const abajo = MUROS.y + MUROS.alto

  const teclado = (pasillo: PasilloAlmacen, estante: number) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      alElegirEstante(pasillo, estante)
    }
  }

  return (
    <svg
      viewBox={`0 0 ${LIENZO.ancho} ${LIENZO.alto}`}
      className="h-auto w-full select-none"
      role="group"
      aria-label="Plano del almacén"
      data-testid="plano-almacen"
      data-vista="plano"
    >
      <defs>
        <marker id="flecha-ruta" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" className="fill-tinta" />
        </marker>
      </defs>

      {/* Piso y muros (con el hueco de la puerta abajo) */}
      <rect x={MUROS.x} y={MUROS.y} width={MUROS.ancho} height={MUROS.alto} rx={18} className="fill-superficie" />
      <path
        d={`M${PUERTA.x},${abajo} H${MUROS.x + 18} Q${MUROS.x},${abajo} ${MUROS.x},${abajo - 18} V${MUROS.y + 18} Q${MUROS.x},${MUROS.y} ${MUROS.x + 18},${MUROS.y} H${finMuro - 18} Q${finMuro},${MUROS.y} ${finMuro},${MUROS.y + 18} V${abajo - 18} Q${finMuro},${abajo} ${finMuro - 18},${abajo} H${PUERTA.x + PUERTA.ancho}`}
        className="fill-none stroke-tinta"
        strokeWidth={8}
        strokeLinecap="round"
      />

      {/* Pasillo de entrada */}
      <rect x={MUROS.x + 12} y={ENTRADA.y} width={MUROS.ancho - 24} height={ENTRADA.alto} rx={10} className="fill-beige" />
      <text x={MUROS.x + MUROS.ancho - 30} y={ENTRADA.y + ENTRADA.alto - 14} textAnchor="end" className="fill-tinta-suave text-[16px] font-bold tracking-wider">
        PASILLO DE ENTRADA
      </text>

      {/* Pasillos de colores con sus estantes */}
      {PASILLOS.map((p) => {
        const info = INFO_PASILLO[p]
        const x = caminoX(p)
        const arriba = estanteRect(p, ESTANTES).y
        return (
          <g key={p}>
            <rect x={x - ANCHO_CAMINO / 2} y={arriba - 6} width={ANCHO_CAMINO} height={ENTRADA.y - arriba + 6} rx={8} fill={info.color} opacity={0.22} />
            <rect x={estanteRect(p, 1).x} y={MUROS.y + 10} width={x + ANCHO_CAMINO / 2 - estanteRect(p, 1).x} height={40} rx={20} fill={info.color} />
            <text x={(estanteRect(p, 1).x + x + ANCHO_CAMINO / 2) / 2} y={MUROS.y + 37} textAnchor="middle" fill={info.texto} className="text-[21px] font-black tracking-wide">
              {info.nombre.toUpperCase()}
            </text>
            {Array.from({ length: ESTANTES }, (_, i) => i + 1).map((e) => {
              const r = estanteRect(p, e)
              const esDestino = destino?.pasillo === p && destino.estante === e
              const esMarcado = marcado?.pasillo === p && marcado.estante === e
              const n = cuenta.get(`${p}-${e}`) ?? 0
              const alto = r.alto / 3
              return (
                <g
                  key={e}
                  role="button"
                  tabIndex={0}
                  aria-label={`Pasillo ${info.nombre}, estante ${e}: ${n === 1 ? '1 producto' : `${n} productos`}`}
                  aria-pressed={esMarcado}
                  onClick={() => alElegirEstante(p, e)}
                  onKeyDown={teclado(p, e)}
                  className="cursor-pointer outline-none [&:focus-visible>rect:first-child]:stroke-[5]"
                  data-testid={`estante-${p}-${e}`}
                >
                  <rect
                    x={r.x}
                    y={r.y}
                    width={r.ancho}
                    height={r.alto}
                    rx={8}
                    stroke={info.color}
                    strokeWidth={esDestino || esMarcado ? 5 : 3}
                    className={esDestino ? 'fill-marca-claro' : 'fill-superficie'}
                  />
                  {/* Tres niveles: arriba, al medio y abajo */}
                  {[1, 2].map((k) => (
                    <line key={k} x1={r.x + 4} x2={r.x + r.ancho - 4} y1={r.y + alto * k} y2={r.y + alto * k} stroke={info.color} strokeOpacity={0.45} strokeWidth={1.5} />
                  ))}
                  {esDestino && destino.nivel && (
                    <rect
                      x={r.x + 3}
                      y={r.y + alto * (3 - destino.nivel) + 2}
                      width={r.ancho - 6}
                      height={alto - 4}
                      rx={4}
                      className="animate-pulse fill-marca motion-reduce:animate-none"
                    />
                  )}
                  <circle cx={r.x + 22} cy={r.y + r.alto / 2} r={16} fill={info.color} />
                  <text x={r.x + 22} y={r.y + r.alto / 2 + 6} textAnchor="middle" fill={info.texto} className="text-[18px] font-black">
                    {e}
                  </text>
                  {n > 0 && (
                    <text x={r.x + r.ancho - 10} y={r.y + r.alto - 9} textAnchor="end" className="fill-tinta-suave text-[14px] font-bold">
                      {n === 1 ? '1 prod.' : `${n} prod.`}
                    </text>
                  )}
                </g>
              )
            })}
          </g>
        )
      })}

      {/* Puerta y "estas aqui" */}
      <rect x={PUERTA.x + 6} y={abajo - 6} width={PUERTA.ancho - 12} height={14} rx={4} className="fill-marca" />
      <text x={puertaX - 24} y={abajo + 40} textAnchor="end" className="fill-tinta text-[22px] font-black tracking-widest">
        PUERTA
      </text>
      <g aria-label="Estás aquí">
        <circle cx={puertaX} cy={abajo + 36} r={17} className="fill-marca stroke-sobre-marca" strokeWidth={2.5} />
        <circle cx={puertaX} cy={abajo + 30} r={4.5} className="fill-sobre-marca" />
        <path d={`M${puertaX - 9},${abajo + 46} Q${puertaX},${abajo + 33} ${puertaX + 9},${abajo + 46}`} className="fill-sobre-marca" />
        <text x={puertaX + 26} y={abajo + 42} className="fill-tinta-suave text-[17px] font-bold">
          Estás aquí
        </text>
      </g>

      {/* Camino desde la puerta */}
      {camino && (
        <polyline
          points={puntosSvg(camino)}
          className="fill-none stroke-tinta [stroke-dasharray:14_10] motion-safe:animate-[ruta_1.2s_linear_infinite]"
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          markerEnd="url(#flecha-ruta)"
          data-testid="ruta-almacen"
        />
      )}
      {/* Marcador al final del camino, frente al estante */}
      {camino && camino.length > 0 && (
        <g aria-hidden>
          <circle cx={camino[camino.length - 1]!.x} cy={camino[camino.length - 1]!.y} r={27} className="fill-marca stroke-sobre-marca" strokeWidth={4} />
          <text x={camino[camino.length - 1]!.x} y={camino[camino.length - 1]!.y + 5} textAnchor="middle" className="fill-sobre-marca text-[14px] font-black">
            AQUÍ
          </text>
        </g>
      )}
    </svg>
  )
}
