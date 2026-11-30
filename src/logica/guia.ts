import type { Rol } from '@/api/tipos'

/**
 * Guia de primeros pasos: lo minimo que cada rol hace para empezar a usar el sistema, en orden y con el enlace a la
 * pantalla. Cada persona marca lo que ya hizo; el avance se recuerda en este navegador para su usuario.
 */
export interface PasoGuia {
  id: string
  titulo: string
  detalle: string
  ruta: string
  /** Texto del enlace (Ej: "Ir a Caja") */
  accion: string
}

export const PASOS: Record<Rol, PasoGuia[]> = {
  ADMIN: [
    { id: 'empresa', titulo: 'Revisa los datos de tu empresa', detalle: 'RUC, dirección, teléfono y lema salen en las boletas y en las cotizaciones.', ruta: '/configuracion', accion: 'Ir a Configuración' },
    { id: 'usuarios', titulo: 'Crea los usuarios de tu equipo', detalle: 'Un usuario por persona: vendedores en cada tienda y el almacenero en el almacén.', ruta: '/usuarios', accion: 'Ir a Usuarios' },
    { id: 'productos', titulo: 'Carga tus productos', detalle: 'Usa "Importar Excel" para cargar muchos a la vez o "Nuevo producto" para uno por uno.', ruta: '/productos', accion: 'Ir a Productos' },
    { id: 'stock', titulo: 'Registra la mercadería que tienes', detalle: 'Con una compra o con el inventario físico se carga el stock de cada ubicación.', ruta: '/compras/nueva', accion: 'Registrar una compra' },
    { id: 'precios', titulo: 'Imprime la lista de precios y las etiquetas', detalle: 'La lista se manda por WhatsApp; las etiquetas con código de barras van en los estantes.', ruta: '/productos', accion: 'Ir a Productos' },
    { id: 'reportes', titulo: 'Mira cómo te va', detalle: 'Ventas por tienda, lo más vendido, deudores y el pedido sugerido para comprar.', ruta: '/reportes', accion: 'Ir a Reportes' },
  ],
  VENDEDOR: [
    { id: 'caja', titulo: 'Abre tu caja', detalle: 'Cuenta el efectivo con el que empiezas el turno. Sin caja abierta no se puede vender.', ruta: '/caja', accion: 'Ir a Caja' },
    { id: 'venta', titulo: 'Haz tu primera venta', detalle: 'Busca el producto o escanea su código, elige la presentación y cobra.', ruta: '/ventas', accion: 'Ir a Ventas' },
    { id: 'cliente', titulo: 'Registra a un cliente', detalle: 'Con su DNI o RUC sale en la boleta y se le puede vender al crédito (fiado).', ruta: '/clientes', accion: 'Ir a Clientes' },
    { id: 'cotizacion', titulo: 'Arma una cotización', detalle: 'Se imprime o se manda por WhatsApp, y luego se convierte en venta.', ruta: '/cotizaciones/nueva', accion: 'Nueva cotización' },
    { id: 'reposicion', titulo: 'Pide mercadería al almacén', detalle: 'Cuando algo se acaba en tu tienda, el almacén recibe tu pedido.', ruta: '/reposicion', accion: 'Ir a Reposición' },
    { id: 'cierre', titulo: 'Cierra tu caja al terminar', detalle: 'El sistema calcula cuánto debería haber y te muestra la diferencia.', ruta: '/caja', accion: 'Ir a Caja' },
  ],
  ALMACENERO: [
    { id: 'inventario', titulo: 'Revisa el inventario', detalle: 'Mira el stock del almacén y lo que llegó a su mínimo.', ruta: '/inventario', accion: 'Ir a Inventario' },
    { id: 'mapa', titulo: 'Ubica los productos en el mapa', detalle: 'Elige pasillo de color, estante y nivel: así cualquiera los encuentra desde la puerta.', ruta: '/mapa-almacen', accion: 'Ir al mapa' },
    { id: 'compra', titulo: 'Registra una compra', detalle: 'Lo que llega del proveedor entra al stock con su costo.', ruta: '/compras/nueva', accion: 'Registrar una compra' },
    { id: 'reposicion', titulo: 'Atiende los pedidos de las tiendas', detalle: 'Cada pedido se convierte en un traslado al atenderlo.', ruta: '/reposicion', accion: 'Ir a Reposición' },
    { id: 'traslado', titulo: 'Envía un traslado', detalle: 'Manda mercadería a una tienda; la tienda la recibe en el sistema.', ruta: '/movimientos/traslados/nuevo', accion: 'Nuevo traslado' },
    { id: 'conteo', titulo: 'Haz un inventario físico', detalle: 'Cuenta lo que hay en los estantes y el sistema ajusta las diferencias.', ruta: '/inventario/conteo', accion: 'Ir a Inventario físico' },
  ],
}

export function pasosPara(rol: Rol): PasoGuia[] {
  return PASOS[rol] ?? []
}

const claveHechos = (usuarioId: number) => `ferreteria.guia.hechos.${usuarioId}`
const claveOculta = (usuarioId: number) => `ferreteria.guia.oculta.${usuarioId}`

export function leerHechos(usuarioId: number): Set<string> {
  try {
    const valor: unknown = JSON.parse(localStorage.getItem(claveHechos(usuarioId)) ?? '[]')
    return new Set(Array.isArray(valor) ? valor.filter((v): v is string => typeof v === 'string') : [])
  } catch {
    return new Set()
  }
}

export function guardarHechos(usuarioId: number, hechos: Set<string>): void {
  try {
    localStorage.setItem(claveHechos(usuarioId), JSON.stringify([...hechos]))
  } catch {
    // Sin almacenamiento: el avance dura hasta recargar
  }
}

export function guiaOculta(usuarioId: number): boolean {
  try {
    return localStorage.getItem(claveOculta(usuarioId)) === 'si'
  } catch {
    return false
  }
}

export function ocultarGuia(usuarioId: number, oculta: boolean): void {
  try {
    if (oculta) localStorage.setItem(claveOculta(usuarioId), 'si')
    else localStorage.removeItem(claveOculta(usuarioId))
  } catch {
    // Sin almacenamiento
  }
}

export function avance(pasos: PasoGuia[], hechos: Set<string>): { hechos: number; total: number; completa: boolean } {
  const n = pasos.filter((p) => hechos.has(p.id)).length
  return { hechos: n, total: pasos.length, completa: pasos.length > 0 && n === pasos.length }
}
