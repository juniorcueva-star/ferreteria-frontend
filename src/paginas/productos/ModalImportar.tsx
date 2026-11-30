import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { productosApi } from '@/api/catalogo'
import type { ImportacionResponse } from '@/api/tipos'
import { Boton } from '@/componentes/ui/Boton'
import { MensajeError } from '@/componentes/ui/Estados'
import { Insignia } from '@/componentes/ui/Insignia'
import { Modal } from '@/componentes/ui/Modal'
import { useAvisos } from '@/componentes/ui/notificaciones'
import { guardarArchivo } from '@/hooks/useDocumentoPdf'
import { nombreUnidad } from '@/logica/formato'
import { avisoImportado, problemaArchivo, puedeConfirmar, resumenImportacion } from '@/logica/importacion'

/** El campo de archivo entrega una lista (FileList); se usa el primero. */
function primerArchivo(valor: unknown): File | undefined {
  if (valor instanceof File) return valor
  if (typeof FileList !== 'undefined' && valor instanceof FileList) return valor[0]
  return undefined
}

const esquema = z.object({
  archivo: z.preprocess(
    primerArchivo,
    z
      .instanceof(File, { message: 'Elige el archivo de Excel con los productos' })
      .superRefine((archivo, ctx) => {
        const problema = problemaArchivo(archivo)
        if (problema) ctx.addIssue({ code: 'custom', message: problema })
      }),
  ),
})
type Entrada = z.input<typeof esquema>
type Datos = z.output<typeof esquema>

/**
 * Carga masiva de productos con la plantilla de Excel. Primero se revisa el archivo (vista previa con los errores por
 * fila) y solo despues se confirma; el servidor guarda todo o nada.
 */
export function ModalImportar({ onCerrar }: { onCerrar: () => void }) {
  const queryClient = useQueryClient()
  const { avisar } = useAvisos()
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<Entrada, unknown, Datos>({ resolver: zodResolver(esquema) })
  const elegido = primerArchivo(useWatch({ control, name: 'archivo' }))

  const plantilla = useMutation({
    mutationFn: productosApi.plantillaImportacion,
    onSuccess: (archivo) => guardarArchivo(archivo, 'plantilla-productos.xlsx'),
  })
  const revisar = useMutation({ mutationFn: (archivo: File) => productosApi.importar(archivo, false) })
  const importar = useMutation({
    mutationFn: (archivo: File) => productosApi.importar(archivo, true),
    onSuccess: (r) => {
      if (!r.guardado) return
      avisar(avisoImportado(r))
      void queryClient.invalidateQueries({ queryKey: ['productos'] })
      void queryClient.invalidateQueries({ queryKey: ['categorias'] })
      onCerrar()
    },
  })
  // Si al confirmar el servidor encontro errores (Ej: otro usuario creo un codigo), se muestran esos
  const resultado: ImportacionResponse | undefined = importar.data ?? revisar.data
  const listo = resultado !== undefined && puedeConfirmar(resultado)
  const campoArchivo = register('archivo', {
    onChange: () => {
      revisar.reset()
      importar.reset()
    },
  })

  return (
    <Modal
      abierto
      onCerrar={onCerrar}
      ancho="xl"
      titulo="Importar productos desde Excel"
      descripcion="Carga muchos productos a la vez con la plantilla. Primero revisas el archivo y nada se guarda hasta que confirmes."
      pie={
        <>
          <Boton variante="secundario" onClick={onCerrar}>
            Cancelar
          </Boton>
          {listo ? (
            <Boton icono={<CheckCircle2 className="size-4" />} cargando={importar.isPending} onClick={() => elegido && importar.mutate(elegido)}>
              Importar {resultado.productosNuevos === 1 ? '1 producto' : `${resultado.productosNuevos} productos`}
            </Boton>
          ) : (
            <Boton icono={<Upload className="size-4" />} cargando={revisar.isPending} onClick={() => void handleSubmit((d) => revisar.mutate(d.archivo))()}>
              Revisar archivo
            </Boton>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ol className="grid gap-3 text-sm sm:grid-cols-3">
          <li className="rounded-xl border border-borde p-3">
            <p className="font-bold">1. Descarga la plantilla</p>
            <p className="mt-1 text-tinta-suave">Trae instrucciones, un ejemplo y las presentaciones más usadas.</p>
            <Boton
              variante="secundario"
              tamano="sm"
              className="mt-2"
              icono={<Download className="size-4" />}
              cargando={plantilla.isPending}
              onClick={() => plantilla.mutate()}
            >
              Descargar plantilla
            </Boton>
          </li>
          <li className="rounded-xl border border-borde p-3">
            <p className="font-bold">2. Llena la hoja Productos</p>
            <p className="mt-1 text-tinta-suave">
              Una fila por forma de venta. Repite el código si el producto se vende por unidad, ciento, caja o rollo.
            </p>
          </li>
          <li className="rounded-xl border border-borde p-3">
            <p className="font-bold">3. Sube el archivo</p>
            <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-borde-fuerte px-3 py-2 text-tinta-suave hover:border-tinta">
              <FileSpreadsheet className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{elegido ? elegido.name : 'Elegir Excel (.xlsx)'}</span>
              <input type="file" accept=".xlsx" className="sr-only" aria-label="Archivo de Excel" {...campoArchivo} />
            </label>
          </li>
        </ol>
        {errors.archivo?.message && <p className="text-sm text-peligro" role="alert">{errors.archivo.message}</p>}
        {plantilla.error && <MensajeError error={plantilla.error} />}
        {(revisar.error ?? importar.error) && <MensajeError error={revisar.error ?? importar.error} />}
        {resultado && <VistaPrevia resultado={resultado} />}
      </div>
    </Modal>
  )
}

function VistaPrevia({ resultado }: { resultado: ImportacionResponse }) {
  const { errores, omitidos, productos, categoriasNuevas } = resultado
  return (
    <section aria-label="Vista previa" className="flex flex-col gap-3" data-testid="vista-previa">
      <div className="rounded-xl bg-crema p-3 text-sm">
        <p className="font-bold">
          {resultado.filas} filas leídas: {resumenImportacion(resultado)}
        </p>
        {categoriasNuevas.length > 0 && (
          <p className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-tinta-suave">Categorías nuevas:</span>
            {categoriasNuevas.map((c) => (
              <Insignia key={c} tono="marca">
                {c}
              </Insignia>
            ))}
          </p>
        )}
      </div>

      {errores.length > 0 && (
        <div className="rounded-xl border border-peligro/40 bg-peligro-claro p-3" role="alert">
          <p className="flex items-center gap-2 font-bold text-peligro">
            <AlertTriangle className="size-4" aria-hidden />
            {errores.length === 1 ? 'Hay 1 error' : `Hay ${errores.length} errores`}: corrige el Excel y vuelve a subirlo. No se guardó nada.
          </p>
          <div className="mt-2 max-h-56 overflow-auto rounded-lg bg-superficie">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-superficie text-left text-xs uppercase text-tinta-suave">
                <tr>
                  <th className="px-3 py-2">Fila</th>
                  <th className="px-3 py-2">Código</th>
                  <th className="px-3 py-2">Problema</th>
                </tr>
              </thead>
              <tbody>
                {errores.map((e, i) => (
                  <tr key={`${e.fila}-${i}`} className="border-t border-borde">
                    <td className="px-3 py-1.5 tabular-nums">{e.fila || '—'}</td>
                    <td className="px-3 py-1.5 font-mono text-xs">{e.codigo ?? '—'}</td>
                    <td className="px-3 py-1.5">{e.mensaje}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {omitidos.length > 0 && (
        <details className="rounded-xl border border-borde p-3 text-sm">
          <summary className="cursor-pointer font-bold">
            {omitidos.length === 1 ? '1 código ya existe' : `${omitidos.length} códigos ya existen`} y no se cambiarán
          </summary>
          <p className="mt-2 text-tinta-suave">
            {omitidos.slice(0, 30).map((o) => `${o.codigo} (fila ${o.fila})`).join(', ')}
            {omitidos.length > 30 ? '…' : ''}
          </p>
        </details>
      )}

      {productos.length > 0 && (
        <div className="max-h-72 overflow-auto rounded-xl border border-borde">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-superficie text-left text-xs uppercase text-tinta-suave">
              <tr>
                <th className="px-3 py-2">Código</th>
                <th className="px-3 py-2">Producto</th>
                <th className="px-3 py-2">Categoría</th>
                <th className="px-3 py-2">Se cuenta en</th>
                <th className="px-3 py-2">Presentaciones</th>
              </tr>
            </thead>
            <tbody>
              {productos.map((p) => (
                <tr key={p.codigo} className="border-t border-borde align-top">
                  <td className="px-3 py-1.5 font-mono text-xs">{p.codigo}</td>
                  <td className="px-3 py-1.5">
                    {p.nombre}
                    {p.marca && <span className="block text-xs text-tinta-suave">{p.marca}</span>}
                  </td>
                  <td className="px-3 py-1.5">{p.categoria}</td>
                  <td className="px-3 py-1.5">{nombreUnidad(p.unidadBase)}</td>
                  <td className="px-3 py-1.5">{p.presentaciones.join(' · ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {resultado.productosNuevos > productos.length && (
            <p className="border-t border-borde px-3 py-2 text-xs text-tinta-suave">
              Se muestran los primeros {productos.length} de {resultado.productosNuevos}.
            </p>
          )}
        </div>
      )}
    </section>
  )
}
