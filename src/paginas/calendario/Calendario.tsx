import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { AlertTriangle, CalendarClock, ChevronLeft, ChevronRight, MessageCircle, PhoneCall, Truck, Wallet, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { calendarioApi } from '@/api/calendario'
import type { EventoAgenda, TipoEventoAgenda } from '@/api/tipos'
import { fiadoApi } from '@/api/ventas'
import { ModalEnlaceWhatsapp } from '@/componentes/formularios/ModalEnlaceWhatsapp'
import { Boton } from '@/componentes/ui/Boton'
import { cn } from '@/componentes/ui/cn'
import { EncabezadoPagina } from '@/componentes/ui/EncabezadoPagina'
import { Cargando, MensajeError } from '@/componentes/ui/Estados'
import { Tarjeta, TituloTarjeta } from '@/componentes/ui/Tarjeta'
import { useUbicacion } from '@/contexto/ubicacion'
import {
  detalleCorto,
  DIAS_SEMANA,
  INFO_TIPO,
  inicioDeMes,
  mismoMes,
  nombreDia,
  nombreMes,
  numeroDia,
  porDia,
  resumen,
  semanasDelMes,
  textoAtraso,
  textoCorto,
  textoLargo,
  textoSinFecha,
} from '@/logica/calendario'
import { hoyLima, soles } from '@/logica/formato'
import { ModalFechaEntrega } from './ModalFechaEntrega'

const ICONO: Record<TipoEventoAgenda, LucideIcon> = { COBRANZA: Wallet, ENTREGA: Truck, COTIZACION: PhoneCall }
/** En el cuadro del mes caben 2 tareas por dia; el resto se ve al tocar el dia. */
const VISIBLES_POR_DIA = 2

function primeraMayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/**
 * Calendario de cobranzas y entregas (parte 6): que hay que cobrar, entregar y llamar cada dia. Un toque en el dia
 * muestra sus tareas con el boton para resolverlas (cobrar, recordar por WhatsApp, cambiar la fecha o ver la
 * cotizacion). Arriba se avisa lo atrasado.
 */
export default function Calendario() {
  const { seleccionadaId } = useUbicacion()
  const hoyLocal = hoyLima()
  const [mes, setMes] = useState(() => inicioDeMes(hoyLocal))
  const [dia, setDia] = useState(hoyLocal)
  const [recordando, setRecordando] = useState<EventoAgenda | null>(null)
  const [reprogramando, setReprogramando] = useState<EventoAgenda | null>(null)

  const semanas = semanasDelMes(mes)
  const desde = semanas[0]?.[0] ?? mes
  const hasta = semanas[semanas.length - 1]?.[6] ?? mes
  const agenda = useQuery({
    queryKey: ['calendario', desde, hasta, seleccionadaId],
    queryFn: () => calendarioApi.consultar({ desde, hasta, ubicacionId: seleccionadaId ?? undefined }),
    placeholderData: keepPreviousData,
  })
  const hoy = agenda.data?.hoy ?? hoyLocal
  const eventos = agenda.data?.eventos ?? []
  const dias = porDia(eventos)
  const delMes = resumen(eventos.filter((e) => mismoMes(e.fecha, mes)))
  const delDia = dias.get(dia) ?? []
  const atrasados = agenda.data?.atrasados ?? []
  const sinFecha = agenda.data ? textoSinFecha(agenda.data.cobranzasSinFecha, agenda.data.entregasSinFecha) : null

  const irAMes = (cambio: number) => {
    const nuevo = inicioDeMes(mes, cambio)
    setMes(nuevo)
    setDia(mismoMes(nuevo, hoy) ? hoy : nuevo)
  }

  return (
    <div>
      <EncabezadoPagina
        titulo="Calendario"
        subtitulo="Qué hay que cobrar, entregar y llamar cada día. Toca un día para ver sus tareas."
      />

      {atrasados.length > 0 && (
        <Tarjeta className="mb-5 border-peligro/40" data-testid="atrasados">
          <TituloTarjeta titulo={`Atrasado (${atrasados.length})`} icono={<AlertTriangle className="size-4 text-peligro" aria-hidden />} />
          <ul className="divide-y divide-borde">
            {atrasados.map((e) => (
              <Tarea key={`${e.tipo}-${e.id}`} evento={e} hoy={hoy} onRecordar={setRecordando} onReprogramar={setReprogramando} />
            ))}
          </ul>
        </Tarjeta>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <Tarjeta className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-borde px-3 py-4 sm:px-5">
            <div className="flex min-w-0 items-center gap-1 sm:gap-2">
              <Boton variante="secundario" tamano="sm" icono={<ChevronLeft className="size-4" />} onClick={() => irAMes(-1)} aria-label="Mes anterior" />
              <h2 className="min-w-0 flex-1 text-center text-base font-bold text-tinta sm:min-w-48 sm:text-lg" data-testid="mes-calendario">
                {primeraMayuscula(nombreMes(mes))}
              </h2>
              <Boton variante="secundario" tamano="sm" icono={<ChevronRight className="size-4" />} onClick={() => irAMes(1)} aria-label="Mes siguiente" />
              <Boton
                variante="fantasma"
                tamano="sm"
                onClick={() => {
                  setMes(inicioDeMes(hoy))
                  setDia(hoy)
                }}
              >
                Hoy
              </Boton>
            </div>
            <ul className="flex flex-wrap gap-3 text-xs text-tinta-suave" aria-label="Leyenda">
              {(Object.keys(INFO_TIPO) as TipoEventoAgenda[]).map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <span className={cn('size-2.5 rounded-full', INFO_TIPO[t].punto)} aria-hidden />
                  {INFO_TIPO[t].leyenda}
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-3 gap-3 border-b border-borde px-3 py-3 text-sm sm:px-5" data-testid="resumen-mes">
            <p>
              <span className="block text-xs text-tinta-tenue">Por cobrar este mes</span>
              <span className="font-mono font-bold text-peligro">{soles(delMes.porCobrar)}</span>
              <span className="text-tinta-suave"> · {delMes.cobranzas === 1 ? '1 fiado' : `${delMes.cobranzas} fiados`}</span>
            </p>
            <p>
              <span className="block text-xs text-tinta-tenue">Entregas</span>
              <span className="font-bold text-tinta">{delMes.entregas}</span>
            </p>
            <p>
              <span className="block text-xs text-tinta-tenue">Cotizaciones por vencer</span>
              <span className="font-bold text-tinta">{delMes.cotizaciones}</span>
            </p>
          </div>

          {agenda.isError && <MensajeError error={agenda.error} className="m-5" />}
          <div className="p-3 sm:p-4">
            <div className="grid grid-cols-7 gap-1 pb-1 text-center text-xs font-bold tracking-wide text-tinta-tenue uppercase">
              {DIAS_SEMANA.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1" role="group" aria-label={`Días de ${nombreMes(mes)}`}>
              {semanas.flat().map((d) => {
                const tareas = dias.get(d) ?? []
                const esHoy = d === hoy
                const elegido = d === dia
                const fuera = !mismoMes(d, mes)
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={elegido}
                    aria-current={esHoy ? 'date' : undefined}
                    aria-label={`${nombreDia(d)}${esHoy ? ' (hoy)' : ''}: ${tareas.length === 0 ? 'sin tareas' : tareas.length === 1 ? '1 tarea' : `${tareas.length} tareas`}`}
                    onClick={() => {
                      // Un dia del mes anterior o siguiente lleva a ese mes
                      if (fuera) setMes(inicioDeMes(d))
                      setDia(d)
                    }}
                    data-testid={`dia-${d}`}
                    className={cn(
                      'flex min-h-16 flex-col gap-1 rounded-xl border p-1.5 text-left transition-colors sm:min-h-24 sm:p-2',
                      elegido ? 'border-marca bg-marca-claro/60' : 'border-transparent hover:border-borde hover:bg-crema',
                      fuera && 'opacity-45',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-7 items-center justify-center rounded-full text-sm font-bold',
                        esHoy ? 'bg-marca text-sobre-marca' : 'text-tinta',
                      )}
                    >
                      {numeroDia(d)}
                    </span>
                    {/* En pantallas chicas solo puntos de color; en grandes, el texto corto */}
                    <span className="flex flex-wrap gap-1 sm:hidden" aria-hidden>
                      {tareas.map((t) => (
                        <span key={`${t.tipo}-${t.id}`} className={cn('size-2 rounded-full', INFO_TIPO[t.tipo].punto)} />
                      ))}
                    </span>
                    <span className="hidden flex-col gap-1 sm:flex" aria-hidden>
                      {tareas.slice(0, VISIBLES_POR_DIA).map((t) => (
                        <span key={`${t.tipo}-${t.id}`} className={cn('rounded-md px-1.5 py-0.5 text-[11px] leading-tight font-semibold', INFO_TIPO[t.tipo].clases)} title={textoCorto(t)}>
                          <span className="block">{INFO_TIPO[t.tipo].etiqueta}</span>
                          <span className="block truncate font-normal">{detalleCorto(t)}</span>
                        </span>
                      ))}
                      {tareas.length > VISIBLES_POR_DIA && (
                        <span className="px-1 text-[11px] font-semibold text-tinta-suave">+{tareas.length - VISIBLES_POR_DIA} más</span>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
          {sinFecha && (
            <p className="flex items-center gap-2 border-t border-borde px-5 py-3 text-xs text-tinta-suave" data-testid="sin-fecha">
              <CalendarClock className="size-4 shrink-0" aria-hidden />
              {sinFecha}. Ponles fecha al vender al crédito o al registrar el encargo.
            </p>
          )}
        </Tarjeta>

        <Tarjeta className="min-w-0 self-start" data-testid="tareas-del-dia">
          <TituloTarjeta titulo={`${primeraMayuscula(nombreDia(dia))}${dia === hoy ? ' · hoy' : ''}`} />
          {agenda.isPending ? (
            <Cargando />
          ) : delDia.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-tinta-suave">Nada pendiente este día.</p>
          ) : (
            <ul className="divide-y divide-borde">
              {delDia.map((e) => (
                <Tarea key={`${e.tipo}-${e.id}`} evento={e} hoy={hoy} onRecordar={setRecordando} onReprogramar={setReprogramando} />
              ))}
            </ul>
          )}
        </Tarjeta>
      </div>

      {recordando && recordando.clienteId !== null && (
        <ModalEnlaceWhatsapp
          titulo={`Recordar deuda a ${recordando.clienteNombre ?? 'cliente'}`}
          descripcion="Se abre WhatsApp con sus ventas pendientes, sus vencimientos y el total."
          telefonoInicial={recordando.clienteTelefono}
          generar={(telefono) => fiadoApi.recordatorioWhatsapp(recordando.clienteId ?? 0, telefono)}
          onCerrar={() => setRecordando(null)}
        />
      )}
      {reprogramando && <ModalFechaEntrega evento={reprogramando} hoy={hoy} onCerrar={() => setReprogramando(null)} />}
    </div>
  )
}

/** Una tarea con su boton para resolverla. */
function Tarea({
  evento,
  hoy,
  onRecordar,
  onReprogramar,
}: {
  evento: EventoAgenda
  hoy: string
  onRecordar: (e: EventoAgenda) => void
  onReprogramar: (e: EventoAgenda) => void
}) {
  const Icono = ICONO[evento.tipo]
  const enlace = 'inline-flex items-center rounded-lg px-2.5 py-1.5 text-xs font-semibold text-marca-texto hover:bg-crema hover:underline'
  return (
    <li className="flex gap-3 px-5 py-4" data-testid={`tarea-${evento.tipo}-${evento.id}`}>
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', INFO_TIPO[evento.tipo].clases)}>
        <Icono className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-tinta">{textoLargo(evento)}</p>
        <p className="mt-0.5 text-xs text-tinta-suave">
          {evento.ubicacionNombre}
          {evento.clienteTelefono && ` · ${evento.clienteTelefono}`}
          {evento.atrasado && <span className="font-semibold text-peligro"> · {evento.tipo === 'COBRANZA' ? 'Venció' : 'Se prometió'} {textoAtraso(evento.fecha, hoy)}</span>}
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          {evento.tipo === 'COBRANZA' && (
            <>
              <Link to={`/ventas/${evento.id}`} className={enlace}>
                Ver venta y cobrar
              </Link>
              {evento.clienteId !== null && (
                <Boton variante="fantasma" tamano="sm" icono={<MessageCircle className="size-4" />} onClick={() => onRecordar(evento)}>
                  Recordar por WhatsApp
                </Boton>
              )}
            </>
          )}
          {evento.tipo === 'ENTREGA' && (
            <>
              <Link to="/encargos" className={enlace}>
                Ver encargos
              </Link>
              <Boton variante="fantasma" tamano="sm" icono={<CalendarClock className="size-4" />} onClick={() => onReprogramar(evento)}>
                Cambiar fecha
              </Boton>
            </>
          )}
          {evento.tipo === 'COTIZACION' && (
            <Link to={`/cotizaciones/${evento.id}`} className={enlace}>
              Ver cotización
            </Link>
          )}
        </div>
      </div>
    </li>
  )
}
