import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Box, CheckCircle2, CornerUpLeft, CornerUpRight, DoorOpen, Eye, Footprints, Map as IconoPlano, MapPin, Save } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { useSearchParams } from 'react-router'
import { z } from 'zod'
import { inventarioApi } from '@/api/inventario'
import type { LugarEnMapa, PasilloAlmacen, ProductoResponse } from '@/api/tipos'
import { usePermiso, useUsuario } from '@/auth/contexto'
import { SelectorProducto } from '@/componentes/formularios/SelectorProducto'
import { Boton } from '@/componentes/ui/Boton'
import { Buscador } from '@/componentes/ui/Buscador'
import { Selector } from '@/componentes/ui/Campo'
import { cn } from '@/componentes/ui/cn'
import { EncabezadoPagina } from '@/componentes/ui/EncabezadoPagina'
import { Cargando, MensajeError } from '@/componentes/ui/Estados'
import { useAvisos } from '@/componentes/ui/notificaciones'
import { Tarjeta, TituloTarjeta } from '@/componentes/ui/Tarjeta'
import { useUbicacion } from '@/contexto/ubicacion'
import { cantidadConUnidad } from '@/logica/formato'
import { guardarVista, leerVista, type VistaMapa } from '@/logica/isometrico'
import { coincide, ESTANTES, INFO_PASILLO, instrucciones, nombreNivel, PASILLOS, textoLugar, type PasoRuta } from '@/logica/mapaAlmacen'
import { PlanoAlmacen, type Lugar } from './PlanoAlmacen'
import { PlanoAlmacen3D } from './PlanoAlmacen3D'

const ICONOS: Record<PasoRuta['icono'], typeof DoorOpen> = {
  puerta: DoorOpen,
  'girar-izquierda': CornerUpLeft,
  'girar-derecha': CornerUpRight,
  caminar: Footprints,
  mirar: Eye,
  encontrado: CheckCircle2,
}

/**
 * Mapa del almacen: busca un producto (o toca un estante) y el mapa dibuja el camino desde la puerta, con los pasos
 * en palabras simples. El ADMIN y el almacenero ubican los productos tocando el estante.
 */
export default function MapaAlmacen() {
  const usuario = useUsuario()
  const { todas, seleccionadaId } = useUbicacion()
  const [parametros] = useSearchParams()
  const inicial = Number(parametros.get('ubicacion')) || seleccionadaId || usuario.ubicacionId || undefined
  const [ubicacionId, setUbicacionId] = useState<number | undefined>(inicial)
  const [texto, setTexto] = useState('')
  const [destinoId, setDestinoId] = useState<number | null>(Number(parametros.get('producto')) || null)
  const [marcado, setMarcado] = useState<Lugar | null>(null)

  const mapa = useQuery({ queryKey: ['inventario', 'mapa', ubicacionId ?? 'mia'], queryFn: () => inventarioApi.mapa(ubicacionId) })
  const productos = useMemo(() => mapa.data?.productos ?? [], [mapa.data])
  const destino = productos.find((p) => p.productoId === destinoId) ?? null
  const lugarDestino = destino ? { pasillo: destino.pasillo, estante: destino.estante, nivel: destino.nivel } : null
  const [vista, setVista] = useState<VistaMapa>(leerVista)
  const resultados = texto.trim() ? productos.filter((p) => coincide(texto, p.nombre, p.codigo)).slice(0, 8) : []
  const enEstante = marcado ? productos.filter((p) => p.pasillo === marcado.pasillo && p.estante === marcado.estante) : []
  // El almacenero ubica en su almacen; el ADMIN en cualquiera
  const puedeUbicar = usePermiso('inventario.ubicar') && (usuario.rol === 'ADMIN' || mapa.data?.ubicacionId === usuario.ubicacionId)

  const elegir = (lugar: LugarEnMapa) => {
    setDestinoId(lugar.productoId)
    setMarcado({ pasillo: lugar.pasillo, estante: lugar.estante })
    setTexto('')
  }

  return (
    <div>
      <EncabezadoPagina
        titulo="Mapa del almacén"
        subtitulo="Busca un producto y sigue el camino desde la puerta. Los estantes se cuentan desde la entrada de cada pasillo."
        acciones={
          todas.length > 1 && (
            <Selector
              value={mapa.data?.ubicacionId ?? ubicacionId ?? ''}
              onChange={(e) => {
                setUbicacionId(Number(e.target.value))
                setDestinoId(null)
                setMarcado(null)
              }}
              aria-label="Ubicación del mapa"
              className="h-11 rounded-xl"
            >
              {todas.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre}
                </option>
              ))}
            </Selector>
          )
        }
      />
      {mapa.isPending && <Cargando />}
      {mapa.error && <MensajeError error={mapa.error} />}
      {mapa.data && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="flex flex-col gap-4">
            <Tarjeta className="p-4">
              <div className="relative">
                <Buscador valor={texto} onCambiar={setTexto} placeholder="¿Qué buscas? Ej: perno hexagonal" aria-label="Buscar en el mapa" />
                {texto.trim() !== '' && (
                  <ul className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl border border-borde bg-superficie shadow-lg" aria-label="Resultados">
                    {resultados.length === 0 && <li className="px-4 py-3 text-sm text-tinta-suave">Ningún producto ubicado en el mapa coincide.</li>}
                    {resultados.map((r) => (
                      <li key={r.productoId}>
                        <button type="button" onClick={() => elegir(r)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-beige">
                          <span className="size-3 shrink-0 rounded-full" style={{ background: INFO_PASILLO[r.pasillo].color }} aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold">{r.nombre}</span>
                            <span className="text-xs text-tinta-suave">{textoLugar(r.pasillo, r.estante, r.nivel)}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Tarjeta>
            <Tarjeta className="p-3 sm:p-5">
              <div className="mb-3 flex justify-end">
                <div className="inline-flex rounded-xl border border-borde bg-crema p-1" role="group" aria-label="Cómo ver el mapa">
                  {(
                    [
                      ['3d', 'Ver en 3D', Box],
                      ['plano', 'Ver plano', IconoPlano],
                    ] as const
                  ).map(([valor, etiqueta, Icono]) => (
                    <button
                      key={valor}
                      type="button"
                      aria-pressed={vista === valor}
                      onClick={() => {
                        setVista(valor)
                        guardarVista(valor)
                      }}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors',
                        vista === valor ? 'bg-superficie text-tinta shadow-xs' : 'text-tinta-suave hover:text-tinta',
                      )}
                    >
                      <Icono className="size-4" aria-hidden />
                      {etiqueta}
                    </button>
                  ))}
                </div>
              </div>
              {vista === '3d' ? (
                <PlanoAlmacen3D
                  productos={productos}
                  destino={lugarDestino}
                  marcado={marcado}
                  alElegirEstante={(pasillo, estante) => setMarcado({ pasillo, estante })}
                />
              ) : (
                <PlanoAlmacen
                  productos={productos}
                  destino={lugarDestino}
                  marcado={marcado}
                  alElegirEstante={(pasillo, estante) => setMarcado({ pasillo, estante })}
                />
              )}
              <Leyenda />
            </Tarjeta>
          </div>

          <div className="flex flex-col gap-4">
            <ComoLlegar destino={destino} />
            {marcado && <ContenidoEstante lugar={marcado} productos={enEstante} alElegir={elegir} />}
            {puedeUbicar && (
              <UbicarProducto ubicacionId={mapa.data.ubicacionId} marcado={marcado} alUbicar={(id) => setDestinoId(id)} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Leyenda() {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-tinta-suave">
      {PASILLOS.map((p) => (
        <span key={p} className="flex items-center gap-1.5">
          <span className="size-3.5 rounded" style={{ background: INFO_PASILLO[p].color }} aria-hidden />
          Pasillo {INFO_PASILLO[p].nombre.toLowerCase()} ({INFO_PASILLO[p].lado})
        </span>
      ))}
      <span>Cada estante: arriba, al medio y abajo.</span>
    </div>
  )
}

/** Lugar del producto y los pasos desde la puerta. */
function ComoLlegar({ destino }: { destino: LugarEnMapa | null }) {
  if (!destino) {
    return (
      <Tarjeta className="p-5">
        <div className="flex items-start gap-3">
          <MapPin className="mt-0.5 size-6 shrink-0 text-marca-texto" aria-hidden />
          <div>
            <p className="font-bold">¿Qué estás buscando?</p>
            <p className="mt-1 text-sm text-tinta-suave">Escribe el nombre en el buscador o toca un estante del mapa para ver lo que tiene.</p>
          </div>
        </div>
      </Tarjeta>
    )
  }
  const info = INFO_PASILLO[destino.pasillo]
  const pasos = instrucciones(destino.pasillo, destino.estante, destino.nivel, destino.nombre)
  return (
    <Tarjeta className="overflow-hidden" data-testid="como-llegar">
      <div className="p-5" style={{ borderTop: `8px solid ${info.color}` }}>
        <p className="text-xs font-bold tracking-wider text-tinta-suave uppercase">Cómo llegar</p>
        <p className="mt-1 text-lg leading-tight font-bold">{destino.nombre}</p>
        <p className="text-sm text-tinta-suave">
          {destino.codigo} · hay {cantidadConUnidad(destino.cantidad, destino.unidadBase)}
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Dato titulo="Pasillo">
            <span className="rounded-full px-2.5 py-0.5 font-black" style={{ background: info.color, color: info.texto }}>
              {info.nombre}
            </span>
          </Dato>
          <Dato titulo="Estante">
            <span className="text-2xl font-black">{destino.estante}</span>
          </Dato>
          <Dato titulo="Nivel">
            <NivelVisual nivel={destino.nivel} />
          </Dato>
        </div>
      </div>
      <ol className="flex flex-col border-t border-borde" aria-label="Pasos para llegar">
        {pasos.map((paso, i) => {
          const Icono = ICONOS[paso.icono]
          const ultimo = i === pasos.length - 1
          return (
            <li key={i} className={cn('flex items-start gap-3 border-b border-borde px-5 py-3 last:border-b-0', ultimo && 'bg-marca-claro font-bold')}>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-tinta text-sm font-bold text-crema">{i + 1}</span>
              <Icono className="mt-1 size-5 shrink-0 text-tinta-suave" aria-hidden />
              <span className="pt-0.5">{paso.texto}</span>
            </li>
          )
        })}
      </ol>
    </Tarjeta>
  )
}

function Dato({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl bg-crema p-2">
      <span className="text-xs text-tinta-suave">{titulo}</span>
      <span className="flex min-h-8 items-center">{children}</span>
    </div>
  )
}

/** Tres rayitas como un estante: se pinta la del nivel. */
function NivelVisual({ nivel }: { nivel: number }) {
  return (
    <span className="flex items-center gap-2" aria-label={`Nivel: ${nombreNivel(nivel)}`}>
      <span className="flex w-7 flex-col gap-0.5" aria-hidden>
        {[3, 2, 1].map((n) => (
          <span key={n} className={cn('h-1.5 rounded-full', n === nivel ? 'bg-marca' : 'bg-borde-fuerte')} />
        ))}
      </span>
      <span className="text-sm font-bold">{nombreNivel(nivel)}</span>
    </span>
  )
}

function ContenidoEstante({ lugar, productos, alElegir }: { lugar: Lugar; productos: LugarEnMapa[]; alElegir: (l: LugarEnMapa) => void }) {
  const info = INFO_PASILLO[lugar.pasillo]
  return (
    <Tarjeta data-testid="contenido-estante">
      <TituloTarjeta
        titulo={`Pasillo ${info.nombre.toLowerCase()} · estante ${lugar.estante}`}
        icono={<span className="size-3.5 rounded" style={{ background: info.color }} aria-hidden />}
      />
      {productos.length === 0 && <p className="px-5 py-4 text-sm text-tinta-suave">Este estante está vacío en el mapa.</p>}
      {[3, 2, 1].map((nivel) => {
        const delNivel = productos.filter((p) => p.nivel === nivel)
        if (delNivel.length === 0) return null
        return (
          <div key={nivel} className="border-t border-borde px-5 py-3 first:border-t-0">
            <p className="mb-1 text-xs font-bold tracking-wider text-tinta-suave uppercase">{nombreNivel(nivel)}</p>
            <ul className="flex flex-col gap-1">
              {delNivel.map((p) => (
                <li key={p.productoId}>
                  <button type="button" onClick={() => alElegir(p)} className="w-full rounded-lg px-2 py-1 text-left text-sm hover:bg-beige">
                    <span className="font-semibold">{p.nombre}</span>
                    <span className="text-tinta-suave"> · {cantidadConUnidad(p.cantidad, p.unidadBase)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </Tarjeta>
  )
}

const esquemaUbicar = z.object({
  producto: z
    .custom<ProductoResponse | null>()
    .refine((p) => p !== null, 'Elige el producto')
    .transform((p) => p as ProductoResponse),
  pasillo: z.enum(['ROJO', 'AZUL', 'VERDE', 'NARANJA'], { message: 'Elige el pasillo' }),
  estante: z.number({ message: 'Elige el estante' }).int().min(1).max(ESTANTES),
  nivel: z.number({ message: 'Elige el nivel' }).int().min(1).max(3),
})
type EntradaUbicar = z.input<typeof esquemaUbicar>
type DatosUbicar = z.output<typeof esquemaUbicar>

/** Ubicar (o mover) un producto: se elige el producto y se toca el estante en el mapa o en los botones. */
function UbicarProducto({ ubicacionId, marcado, alUbicar }: { ubicacionId: number; marcado: Lugar | null; alUbicar: (productoId: number) => void }) {
  const queryClient = useQueryClient()
  const { avisar } = useAvisos()
  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<EntradaUbicar, unknown, DatosUbicar>({
    resolver: zodResolver(esquemaUbicar),
    defaultValues: { producto: null, pasillo: undefined, estante: undefined, nivel: undefined },
  })
  const valores = useWatch({ control })
  const [ultimoMarcado, setUltimoMarcado] = useState<Lugar | null>(null)
  // Tocar un estante en el mapa lo elige aqui
  if (marcado !== ultimoMarcado) {
    setUltimoMarcado(marcado)
    if (marcado) {
      setValue('pasillo', marcado.pasillo, { shouldValidate: false })
      setValue('estante', marcado.estante, { shouldValidate: false })
    }
  }
  const guardar = useMutation({
    mutationFn: (d: DatosUbicar) =>
      inventarioApi.definirUbicacionFisica({
        productoId: d.producto.id,
        ubicacionId,
        pasillo: d.pasillo,
        estante: d.estante,
        nivel: d.nivel,
      }),
    onSuccess: (s) => {
      avisar(`${s.productoNombre}: ${s.ubicacionFisica}`)
      void queryClient.invalidateQueries({ queryKey: ['inventario'] })
      alUbicar(s.productoId)
      reset({ producto: null, pasillo: undefined, estante: undefined, nivel: undefined })
    },
  })
  const boton = (activo: boolean) =>
    cn('rounded-lg border-2 px-3 py-1.5 text-sm font-bold transition-colors', activo ? 'border-tinta bg-tinta text-crema' : 'border-borde hover:border-tinta')

  return (
    <Tarjeta data-testid="ubicar-producto">
      <TituloTarjeta titulo="Ubicar un producto" icono={<MapPin className="size-4" aria-hidden />} />
      <form className="flex flex-col gap-4 p-5" onSubmit={(e) => void handleSubmit((d) => guardar.mutate(d))(e)}>
        <Controller
          control={control}
          name="producto"
          render={({ field }) => <SelectorProducto valor={field.value} onElegir={field.onChange} error={errors.producto?.message} />}
        />
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Pasillo (o toca el estante en el mapa)</legend>
          <div className="flex flex-wrap gap-2">
            {PASILLOS.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={valores.pasillo === p}
                onClick={() => setValue('pasillo', p as PasilloAlmacen, { shouldValidate: true })}
                className={cn('rounded-lg border-2 px-3 py-1.5 text-sm font-bold', valores.pasillo === p ? 'border-tinta' : 'border-transparent')}
                style={{ background: INFO_PASILLO[p].color, color: INFO_PASILLO[p].texto }}
              >
                {INFO_PASILLO[p].nombre}
              </button>
            ))}
          </div>
          {errors.pasillo && <p className="mt-1 text-sm text-peligro">{errors.pasillo.message}</p>}
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Estante (1 = el más cerca de la entrada)</legend>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: ESTANTES }, (_, i) => i + 1).map((e) => (
              <button key={e} type="button" aria-pressed={valores.estante === e} aria-label={`Estante ${e}`} onClick={() => setValue('estante', e, { shouldValidate: true })} className={boton(valores.estante === e)}>
                {e}
              </button>
            ))}
          </div>
          {errors.estante && <p className="mt-1 text-sm text-peligro">{errors.estante.message}</p>}
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Nivel</legend>
          <div className="flex flex-wrap gap-2">
            {[3, 2, 1].map((n) => (
              <button key={n} type="button" aria-pressed={valores.nivel === n} onClick={() => setValue('nivel', n, { shouldValidate: true })} className={boton(valores.nivel === n)}>
                {nombreNivel(n)}
              </button>
            ))}
          </div>
          {errors.nivel && <p className="mt-1 text-sm text-peligro">{errors.nivel.message}</p>}
        </fieldset>
        {guardar.error && <MensajeError error={guardar.error} />}
        <Boton type="submit" icono={<Save className="size-4" />} cargando={guardar.isPending}>
          Guardar ubicación
        </Boton>
      </form>
    </Tarjeta>
  )
}
