import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { encargosApi } from '@/api/encargos'
import type { EventoAgenda } from '@/api/tipos'
import { Boton } from '@/componentes/ui/Boton'
import { CampoTexto } from '@/componentes/ui/Campo'
import { MensajeError } from '@/componentes/ui/Estados'
import { Modal } from '@/componentes/ui/Modal'
import { useAvisos } from '@/componentes/ui/notificaciones'

function crearEsquema(hoy: string) {
  return z.object({
    fecha: z.string().min(1, 'Elija el nuevo día').refine((v) => v >= hoy, 'La fecha de entrega no puede ser anterior a hoy'),
  })
}

type Datos = z.infer<ReturnType<typeof crearEsquema>>

/** Cambia el dia prometido de un encargo pendiente (Ej: el proveedor se atraso). */
export function ModalFechaEntrega({ evento, hoy, onCerrar }: { evento: EventoAgenda; hoy: string; onCerrar: () => void }) {
  const queryClient = useQueryClient()
  const { avisar } = useAvisos()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Datos>({ resolver: zodResolver(crearEsquema(hoy)), defaultValues: { fecha: evento.fecha < hoy ? hoy : evento.fecha } })
  const guardar = useMutation({
    mutationFn: (d: Datos) => encargosApi.cambiarFechaEntrega(evento.id, d.fecha),
    onSuccess: (e) => {
      avisar(`Encargo ${e.codigo}: nueva fecha de entrega guardada`)
      void queryClient.invalidateQueries({ queryKey: ['calendario'] })
      void queryClient.invalidateQueries({ queryKey: ['encargos'] })
      onCerrar()
    },
  })
  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      titulo={`Cambiar fecha de ${evento.codigo}`}
      descripcion={evento.descripcion ?? undefined}
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>
            Cancelar
          </Boton>
          <Boton onClick={handleSubmit((d) => guardar.mutate(d))} cargando={guardar.isPending}>
            Guardar fecha
          </Boton>
        </>
      }
    >
      <form className="grid gap-4" onSubmit={handleSubmit((d) => guardar.mutate(d))} noValidate>
        {guardar.error && <MensajeError error={guardar.error} />}
        <CampoTexto
          etiqueta="Nueva fecha de entrega"
          type="date"
          min={hoy}
          obligatorio
          ayuda="Avísale al cliente el nuevo día."
          error={errors.fecha?.message}
          {...register('fecha')}
        />
      </form>
    </Modal>
  )
}
