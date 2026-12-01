import { expect, test } from '@playwright/test'
import { hoyEnLima, iniciarSesion, postApi, sufijoUnico, tokenApi, URL_API } from './ayudantes.ts'

/**
 * Parte 6: calendario de cobranzas y entregas. Un fiado con vencimiento y un encargo con fecha prometida aparecen en
 * su dia; el encargo se cambia de dia desde el calendario.
 */
interface Creado {
  id: number
  codigo: string
}

function sumarDias(iso: string, dias: number): string {
  const [a = 1970, m = 1, d = 1] = iso.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10)
}

test('El vendedor ve en el calendario lo que debe cobrar y entregar, y cambia la fecha de un encargo', async ({ page, request }) => {
  const sufijo = sufijoUnico()
  const admin = await tokenApi(request, 'admin')
  const producto = await postApi<Creado & { presentaciones: { id: number }[] }>(request, admin, '/productos', {
    codigo: `CAL-${sufijo}`,
    nombre: `Cemento calendario ${sufijo}`,
    categoriaId: 5,
    unidadBase: 'UNIDAD',
    presentaciones: [{ nombre: 'Bolsa', factor: 1, precioVenta: 30 }],
  })
  await postApi(request, admin, '/inventario/inicial', { ubicacionId: 2, detalles: [{ productoId: producto.id, cantidad: 10 }] })

  const vendedor = await tokenApi(request, 'vendedor1')
  const auth = { Authorization: `Bearer ${vendedor}` }
  const cliente = await postApi<Creado>(request, vendedor, '/clientes', { nombre: 'Rosa Calendario', telefono: '912345678' })
  await request.post(`${URL_API}/cajas/abrir`, { data: { montoApertura: 0 }, headers: auth })
  const hoy = hoyEnLima()
  const vence = sumarDias(hoy, 3)
  const venta = await postApi<Creado>(request, vendedor, '/ventas', {
    condicion: 'CREDITO',
    clienteId: cliente.id,
    fechaVencimiento: vence,
    detalles: [{ presentacionId: producto.presentaciones[0]?.id, cantidad: 2 }],
    pagos: [],
  })
  const encargo = await postApi<Creado>(request, vendedor, '/encargos', {
    clienteId: cliente.id,
    presentacionId: producto.presentaciones[0]?.id,
    cantidad: 5,
    precioUnitario: 33,
    fechaEntrega: sumarDias(hoy, 1),
  })

  await iniciarSesion(page, 'vendedor1')
  await page.getByRole('navigation', { name: 'Menú principal' }).getByRole('link', { name: 'Calendario' }).click()
  await expect(page.getByRole('heading', { name: 'Calendario', level: 1 })).toBeVisible()

  // Mañana: la entrega; se pasa a dentro de 2 dias (si mañana es de otro mes, el calendario cambia de mes)
  await page.getByTestId(`dia-${sumarDias(hoy, 1)}`).click()
  const entrega = page.getByTestId(`tarea-ENTREGA-${encargo.id}`)
  await expect(entrega).toContainText(`5 Bolsa de Cemento calendario ${sufijo}`)
  await entrega.getByRole('button', { name: 'Cambiar fecha' }).click()
  const modal = page.getByRole('dialog', { name: `Cambiar fecha de ${encargo.codigo}` })
  await modal.getByLabel('Nueva fecha de entrega').fill(sumarDias(hoy, 2))
  await modal.getByRole('button', { name: 'Guardar fecha' }).click()
  await expect(modal).toBeHidden()
  await expect(entrega).toBeHidden()
  await page.getByTestId(`dia-${sumarDias(hoy, 2)}`).click()
  await expect(page.getByTestId(`tarea-ENTREGA-${encargo.id}`)).toBeVisible()

  // El dia del vencimiento muestra la cobranza con su boton de WhatsApp (los dias se recorren hacia adelante)
  await page.getByTestId(`dia-${vence}`).click()
  const cobranza = page.getByTestId(`tarea-COBRANZA-${venta.id}`)
  await expect(cobranza).toContainText('Rosa Calendario')
  await expect(cobranza.getByRole('button', { name: 'Recordar por WhatsApp' })).toBeVisible()
  await expect(cobranza.getByRole('link', { name: 'Ver venta y cobrar' })).toHaveAttribute('href', `/ventas/${venta.id}`)

  // Deja todo limpio: anula el encargo, paga el fiado (para no llenar la lista de deudas) y cierra la caja
  await request.post(`${URL_API}/encargos/${encargo.id}/anular`, { data: { motivo: 'Prueba e2e del calendario' }, headers: auth })
  await postApi(request, vendedor, `/fiado/ventas/${venta.id}/abonos`, { pagos: [{ metodoPago: 'EFECTIVO', monto: 60 }] })
  const actual = (await (await request.get(`${URL_API}/cajas/actual`, { headers: auth })).json()) as {
    id: number
    resumen: { efectivoEsperado: number }
  }
  await request.post(`${URL_API}/cajas/${actual.id}/cerrar`, { data: { efectivoContado: actual.resumen.efectivoEsperado }, headers: auth })
})
