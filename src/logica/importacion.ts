import type { ImportacionResponse } from '@/api/tipos'

/** El servidor acepta archivos de hasta 2 MB (sobra para miles de filas). */
export const TAMANO_MAXIMO = 2 * 1024 * 1024

/** Revisa el archivo antes de subirlo; devuelve el problema o null si se puede subir. */
export function problemaArchivo(archivo: { name: string; size: number }): string | null {
  if (!archivo.name.toLowerCase().endsWith('.xlsx')) return 'Elige un archivo de Excel (.xlsx). Usa la plantilla del sistema.'
  if (archivo.size === 0) return 'El archivo está vacío.'
  if (archivo.size > TAMANO_MAXIMO) return 'El archivo pesa más de 2 MB. Divídelo en varios archivos.'
  return null
}

/** Solo se confirma si la vista previa no tiene errores y hay al menos un producto nuevo. */
export function puedeConfirmar(r: ImportacionResponse): boolean {
  return r.errores.length === 0 && r.productosNuevos > 0
}

function plural(n: number, uno: string, varios: string): string {
  return `${n} ${n === 1 ? uno : varios}`
}

/** Frase corta con lo que hara (o hizo) la importacion. */
export function resumenImportacion(r: ImportacionResponse): string {
  const partes = [
    plural(r.productosNuevos, 'producto nuevo', 'productos nuevos'),
    plural(r.presentaciones, 'presentación', 'presentaciones'),
  ]
  if (r.categoriasNuevas.length > 0) partes.push(plural(r.categoriasNuevas.length, 'categoría nueva', 'categorías nuevas'))
  if (r.omitidos.length > 0) partes.push(plural(r.omitidos.length, 'ya existe y se omite', 'ya existen y se omiten'))
  return partes.join(' · ')
}

/** Aviso que se muestra al terminar de guardar. */
export function avisoImportado(r: ImportacionResponse): string {
  return r.productosNuevos === 1 ? '1 producto importado' : `${r.productosNuevos} productos importados`
}
