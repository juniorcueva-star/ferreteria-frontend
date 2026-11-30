import { ArrowRight, Check, Compass, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useUsuario } from '@/auth/contexto'
import { cn } from '@/componentes/ui/cn'
import { Tarjeta } from '@/componentes/ui/Tarjeta'
import { avance, guardarHechos, guiaOculta, leerHechos, ocultarGuia, pasosPara } from '@/logica/guia'

/** Evento para que la tarjeta del inicio y la ventana de ayuda muestren siempre lo mismo. */
const EVENTO = 'ferreteria:guia'

/** Estado de la guia del usuario conectado: pasos, lo hecho y si la oculto. */
function useGuia() {
  const usuario = useUsuario()
  const pasos = pasosPara(usuario.rol)
  const [hechos, setHechos] = useState(() => leerHechos(usuario.id))
  const [oculta, setOculta] = useState(() => guiaOculta(usuario.id))
  useEffect(() => {
    const releer = () => {
      setHechos(leerHechos(usuario.id))
      setOculta(guiaOculta(usuario.id))
    }
    window.addEventListener(EVENTO, releer)
    return () => window.removeEventListener(EVENTO, releer)
  }, [usuario.id])
  const alternar = (id: string) => {
    const nuevos = new Set(hechos)
    if (nuevos.has(id)) nuevos.delete(id)
    else nuevos.add(id)
    guardarHechos(usuario.id, nuevos)
    window.dispatchEvent(new Event(EVENTO))
  }
  const cambiarOculta = (valor: boolean) => {
    ocultarGuia(usuario.id, valor)
    window.dispatchEvent(new Event(EVENTO))
  }
  const { hechos: cuenta, total, completa } = avance(pasos, hechos)
  return { pasos, hechos, alternar, oculta, cambiarOculta, cuenta, total, completa }
}

/** Lista de pasos con su casilla y el enlace a la pantalla. */
function ListaPasos({ guia, alIr }: { guia: ReturnType<typeof useGuia>; alIr?: () => void }) {
  return (
    <ol className="flex flex-col gap-2" aria-label="Pasos">
      {guia.pasos.map((paso, i) => {
        const hecho = guia.hechos.has(paso.id)
        return (
          <li key={paso.id} className={cn('flex items-start gap-3 rounded-xl border p-3', hecho ? 'border-exito/40 bg-exito-claro' : 'border-borde')}>
            <button
              type="button"
              onClick={() => guia.alternar(paso.id)}
              aria-pressed={hecho}
              aria-label={hecho ? `Desmarcar: ${paso.titulo}` : `Marcar como hecho: ${paso.titulo}`}
              className={cn(
                'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold',
                hecho ? 'border-exito bg-exito text-superficie' : 'border-borde-fuerte text-tinta-suave hover:border-tinta',
              )}
            >
              {hecho ? <Check className="size-4" aria-hidden /> : i + 1}
            </button>
            <div className="min-w-0 flex-1">
              <p className={cn('font-semibold', hecho && 'text-tinta-suave line-through')}>{paso.titulo}</p>
              <p className="mt-0.5 text-sm text-tinta-suave">{paso.detalle}</p>
            </div>
            <Link to={paso.ruta} onClick={alIr} className="flex shrink-0 items-center gap-1 self-center rounded-lg px-2 py-1 text-sm font-semibold text-marca-texto hover:bg-marca-claro">
              {paso.accion}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </li>
        )
      })}
    </ol>
  )
}

function BarraAvance({ hechos, total }: { hechos: number; total: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-beige" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={hechos} aria-label="Avance de la guía">
        <div className="h-full rounded-full bg-marca transition-all" style={{ width: `${total ? (hechos / total) * 100 : 0}%` }} />
      </div>
      <span className="text-sm font-semibold tabular-nums text-tinta-suave">
        {hechos} de {total}
      </span>
    </div>
  )
}

/** Tarjeta del inicio: aparece hasta completar la guia o hasta que la persona la oculte. */
export function TarjetaPrimerosPasos() {
  const guia = useGuia()
  if (guia.oculta || guia.completa || guia.total === 0) return null
  return (
    <Tarjeta className="mb-6 p-5" data-testid="guia-primeros-pasos">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-marca text-sobre-marca">
            <Compass className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="font-bold">Primeros pasos</h2>
            <p className="text-sm text-tinta-suave">Lo básico para empezar. Marca cada paso cuando lo hagas.</p>
          </div>
        </div>
        <button type="button" onClick={() => guia.cambiarOculta(true)} className="rounded-lg p-1.5 text-tinta-tenue hover:bg-beige hover:text-tinta" aria-label="Ocultar la guía">
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="mb-4">
        <BarraAvance hechos={guia.cuenta} total={guia.total} />
      </div>
      <ListaPasos guia={guia} />
    </Tarjeta>
  )
}

/** Contenido de la guia dentro de la ventana de ayuda (siempre disponible, aunque se haya ocultado del inicio). */
export function GuiaEnAyuda({ alIr }: { alIr: () => void }) {
  const guia = useGuia()
  return (
    <div className="flex flex-col gap-3" data-testid="guia-en-ayuda">
      <BarraAvance hechos={guia.cuenta} total={guia.total} />
      <ListaPasos guia={guia} alIr={alIr} />
      {guia.oculta && (
        <button type="button" onClick={() => guia.cambiarOculta(false)} className="self-start text-sm font-semibold text-marca-texto hover:underline">
          Volver a mostrar la guía en el inicio
        </button>
      )}
    </div>
  )
}
