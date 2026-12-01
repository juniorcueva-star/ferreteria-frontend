import { useEffect, useRef, type KeyboardEvent } from 'react'
import type { LugarEnMapa, PasilloAlmacen } from '@/api/tipos'
import {
  ALTO_LETRERO,
  ALTO_PARED,
  cajitasEnNivel,
  caminoSvg,
  carasEstante,
  celdaNivel,
  CENTRO_ENTRADA,
  centroTecho,
  duracionCaminata,
  ENTRADA_PERSONA,
  iso,
  MARCO_ISO,
  MATRIZ_PISO,
  poligono,
  rutaIso,
} from '@/logica/isometrico'
import { ANCHO_CAMINO, caminoX, ENTRADA, ESTANTES, estanteRect, INFO_PASILLO, MUROS, PASILLOS, PUERTA } from '@/logica/mapaAlmacen'
import type { Lugar } from './PlanoAlmacen'

const NIVELES = [1, 2, 3] as const

/**
 * El mismo almacen del plano, dibujado en 3D (vista en diagonal desde la puerta): estantes con altura y sus 3
 * niveles, cajitas donde hay productos, letreros de colores al fondo de cada pasillo y un muñequito que camina
 * desde la puerta hasta el estante buscado. Se toca un estante igual que en el plano.
 */
export function PlanoAlmacen3D({
  productos,
  destino,
  marcado,
  alElegirEstante,
}: {
  productos: LugarEnMapa[]
  destino: Lugar | null
  marcado: Lugar | null
  alElegirEstante: (pasillo: PasilloAlmacen, estante: number) => void
}) {
  const porEstante = new Map<string, number>()
  const porNivel = new Map<string, number>()
  for (const p of productos) {
    porEstante.set(`${p.pasillo}-${p.estante}`, (porEstante.get(`${p.pasillo}-${p.estante}`) ?? 0) + 1)
    porNivel.set(`${p.pasillo}-${p.estante}-${p.nivel}`, (porNivel.get(`${p.pasillo}-${p.estante}-${p.nivel}`) ?? 0) + 1)
  }
  const camino = destino ? rutaIso(destino.pasillo, destino.estante) : null
  const fin = camino?.[camino.length - 1] ?? null

  const teclado = (pasillo: PasilloAlmacen, estante: number) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      alElegirEstante(pasillo, estante)
    }
  }

  const fondo = MUROS.y
  const izquierda = MUROS.x
  const derecha = MUROS.x + MUROS.ancho
  const abajo = MUROS.y + MUROS.alto

  return (
    <svg
      viewBox={`${MARCO_ISO.x} ${MARCO_ISO.y} ${MARCO_ISO.ancho} ${MARCO_ISO.alto}`}
      className="h-auto w-full select-none"
      role="group"
      aria-label="Almacén en 3D"
      data-testid="plano-almacen"
      data-vista="3d"
    >
      {/* Paredes del fondo y de la izquierda (las de adelante no se dibujan para no tapar) */}
      <polygon
        points={poligono([iso(izquierda, fondo), iso(derecha, fondo), iso(derecha, fondo, ALTO_PARED), iso(izquierda, fondo, ALTO_PARED)])}
        className="fill-beige stroke-borde-fuerte"
        strokeWidth={1.5}
      />
      <polygon
        points={poligono([iso(izquierda, fondo), iso(izquierda, abajo), iso(izquierda, abajo, ALTO_PARED), iso(izquierda, fondo, ALTO_PARED)])}
        className="fill-crema stroke-borde-fuerte"
        strokeWidth={1.5}
      />

      {/* Piso con el pasillo de entrada y los caminos de colores pintados */}
      <g transform={MATRIZ_PISO}>
        <rect x={izquierda} y={fondo} width={MUROS.ancho} height={MUROS.alto} className="fill-superficie stroke-borde-fuerte" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        <rect x={izquierda + 12} y={ENTRADA.y} width={MUROS.ancho - 24} height={ENTRADA.alto} rx={10} className="fill-beige" />
        <text x={CENTRO_ENTRADA.x + 170} y={CENTRO_ENTRADA.y + 8} textAnchor="middle" className="fill-tinta-tenue text-[22px] font-black tracking-widest">
          PASILLO DE ENTRADA
        </text>
        {PASILLOS.map((p) => {
          const x = caminoX(p)
          const arriba = estanteRect(p, ESTANTES).y - 6
          return (
            <g key={p}>
              <rect x={x - ANCHO_CAMINO / 2} y={arriba} width={ANCHO_CAMINO} height={ENTRADA.y - arriba} rx={8} fill={INFO_PASILLO[p].color} opacity={0.28} />
              {/* Nombre pintado en el piso, a la entrada del pasillo */}
              <text
                x={x}
                y={ENTRADA.y - 14}
                textAnchor="middle"
                fill={INFO_PASILLO[p].color}
                className="text-[17px] font-black"
                transform={`rotate(-90 ${x} ${ENTRADA.y - 14})`}
              >
                {INFO_PASILLO[p].nombre.toUpperCase()}
              </text>
            </g>
          )
        })}
        {/* Tapete amarillo en la puerta */}
        <rect x={PUERTA.x + 6} y={abajo - 14} width={PUERTA.ancho - 12} height={22} rx={4} className="fill-marca" />
      </g>

      {/* Letreros de colores en la pared del fondo, al final de cada pasillo */}
      {PASILLOS.map((p) => {
        const info = INFO_PASILLO[p]
        const base = iso(caminoX(p), fondo + 4, ALTO_PARED - 6)
        const tope = iso(caminoX(p), fondo + 4, ALTO_LETRERO)
        return (
          <g key={p} aria-hidden>
            <line x1={base.x} y1={base.y} x2={tope.x} y2={tope.y + 20} className="stroke-tinta-suave" strokeWidth={3} />
            <rect x={tope.x - 62} y={tope.y - 22} width={124} height={44} rx={12} fill={info.color} className="stroke-tinta/30" strokeWidth={2} />
            <text x={tope.x} y={tope.y + 8} textAnchor="middle" fill={info.texto} className="text-[22px] font-black tracking-wide">
              {info.nombre.toUpperCase()}
            </text>
          </g>
        )
      })}

      {/* Estantes: del fondo hacia adelante para que lo cercano tape a lo lejano */}
      {PASILLOS.map((p) => {
        const info = INFO_PASILLO[p]
        return Array.from({ length: ESTANTES }, (_, i) => ESTANTES - i).map((e) => {
          const caras = carasEstante(p, e)
          const esDestino = destino?.pasillo === p && destino.estante === e
          const esMarcado = marcado?.pasillo === p && marcado.estante === e
          const n = porEstante.get(`${p}-${e}`) ?? 0
          const numero = centroTecho(p, e)
          const grosor = esDestino || esMarcado ? 4 : 2
          return (
            <g
              key={`${p}-${e}`}
              role="button"
              tabIndex={0}
              aria-label={`Pasillo ${info.nombre}, estante ${e}: ${n === 1 ? '1 producto' : `${n} productos`}`}
              aria-pressed={esMarcado}
              onClick={() => alElegirEstante(p, e)}
              onKeyDown={teclado(p, e)}
              className="cursor-pointer outline-none [&:focus-visible_polygon]:stroke-[5]"
              data-testid={`estante-${p}-${e}`}
            >
              {/* Sombra en el piso, corrida hacia la puerta */}
              <polygon points={poligono(sombra(p, e))} className="fill-tinta/10" />
              <polygon points={poligono(caras.costado)} style={{ fill: mezcla(info.color, 70) }} stroke={info.color} strokeWidth={grosor} strokeLinejoin="round" />
              {NIVELES.map((nivel) => {
                const enNivel = porNivel.get(`${p}-${e}-${nivel}`) ?? 0
                const iluminado = esDestino && destino.nivel === nivel
                return (
                  <g key={nivel}>
                    <polygon
                      points={poligono(celdaNivel(p, e, nivel))}
                      className={iluminado ? 'animate-pulse fill-marca motion-reduce:animate-none' : 'fill-superficie'}
                      stroke={info.color}
                      strokeWidth={grosor}
                      strokeLinejoin="round"
                      data-nivel={iluminado ? 'destino' : undefined}
                    />
                    {cajitasEnNivel(p, e, nivel, enNivel).map((caja, k) => (
                      <polygon key={k} points={poligono(caja)} fill="#c8a165" stroke="#8a6a3a" strokeWidth={1} />
                    ))}
                  </g>
                )
              })}
              <polygon
                points={poligono(caras.arriba)}
                className={esDestino ? 'fill-marca-claro' : undefined}
                style={esDestino ? undefined : { fill: mezcla(info.color, 32) }}
                stroke={info.color}
                strokeWidth={grosor}
                strokeLinejoin="round"
              />
              <circle cx={numero.x} cy={numero.y} r={13} fill={info.color} className="stroke-superficie" strokeWidth={2} />
              <text x={numero.x} y={numero.y + 5} textAnchor="middle" fill={info.texto} className="text-[15px] font-black">
                {e}
              </text>
              {n > 0 && (
                <g aria-hidden>
                  <circle cx={numero.x + 15} cy={numero.y - 11} r={9} className="fill-tinta" />
                  <text x={numero.x + 15} y={numero.y - 7.5} textAnchor="middle" className="fill-superficie text-[11px] font-bold">
                    {n}
                  </text>
                </g>
              )}
            </g>
          )
        })
      })}

      {/* Puerta y "estas aqui" */}
      <g aria-label="Estás aquí">
        <text x={ENTRADA_PERSONA.x - 40} y={ENTRADA_PERSONA.y + 10} textAnchor="end" className="fill-tinta text-[20px] font-black tracking-widest">
          PUERTA
        </text>
        {!camino && <Persona x={ENTRADA_PERSONA.x} y={ENTRADA_PERSONA.y} />}
        <text x={ENTRADA_PERSONA.x + 24} y={ENTRADA_PERSONA.y + 30} className="fill-tinta-suave text-[16px] font-bold">
          Estás aquí
        </text>
      </g>

      {/* Camino y muñequito que camina hasta el estante */}
      {camino && fin && destino && (
        <>
          <polyline
            points={poligono(camino)}
            className="fill-none stroke-tinta [stroke-dasharray:12_9] motion-safe:animate-[ruta_1.2s_linear_infinite]"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            data-testid="ruta-almacen"
          />
          <circle cx={fin.x} cy={fin.y} r={20} className="fill-marca/40 stroke-marca" strokeWidth={3} aria-hidden />
          <Caminante key={`${destino.pasillo}-${destino.estante}`} camino={caminoSvg(camino)} segundos={duracionCaminata(camino)} fin={fin} />
        </>
      )}
    </svg>
  )
}

/** Color del pasillo mezclado con el fondo (solido, asi no se ve a traves; funciona en tema claro y oscuro). */
function mezcla(color: string, porcentaje: number): string {
  return `color-mix(in srgb, ${color} ${porcentaje}%, var(--color-superficie))`
}

/** Huella del estante en el piso, corrida un poco hacia adelante y a la derecha. */
function sombra(pasillo: PasilloAlmacen, estante: number) {
  const r = estanteRect(pasillo, estante)
  const d = 10
  return [iso(r.x + d, r.y + d), iso(r.x + r.ancho + d, r.y + d), iso(r.x + r.ancho + d, r.y + r.alto + d), iso(r.x + d, r.y + r.alto + d)]
}

/** Muñequito de pie (cabeza, cuerpo amarillo y sombra), con los pies en (x, y). */
function Persona({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden>
      <Cuerpo />
    </g>
  )
}

function Cuerpo() {
  return (
    <>
      <ellipse cx={0} cy={0} rx={11} ry={5} className="fill-tinta/25" />
      <rect x={-7} y={-26} width={14} height={22} rx={6} className="fill-marca stroke-sobre-marca" strokeWidth={2} />
      <circle cx={0} cy={-33} r={7} className="fill-crema stroke-sobre-marca" strokeWidth={2} />
    </>
  )
}

/**
 * Camina por el camino una vez y se queda frente al estante. Con "reducir movimiento" aparece directamente al final.
 * La animacion empieza al aparecer (begin="indefinite" + beginElement), asi se repite cada vez que se busca algo.
 */
function Caminante({ camino, segundos, fin }: { camino: string; segundos: number; fin: { x: number; y: number } }) {
  const animacion = useRef<SVGAnimateMotionElement>(null)
  const quieto = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    const el = animacion.current
    if (el && typeof el.beginElement === 'function') el.beginElement()
  }, [])
  if (quieto) {
    return <Persona x={fin.x} y={fin.y} />
  }
  return (
    <g data-testid="caminante" aria-hidden>
      <Cuerpo />
      <animateMotion ref={animacion} path={camino} dur={`${segundos}s`} begin="indefinite" fill="freeze" calcMode="linear" />
    </g>
  )
}
