import { expect, test } from '@playwright/test'
import { iniciarSesion } from './ayudantes.ts'
import { excelProductos } from './excel.ts'

const TITULOS = ['Código *', 'Nombre *', 'Categoría *', 'Marca', 'Unidad base *', 'Tipo', 'Medida', 'Acabado', 'Descripción',
  'Presentación *', 'Equivale a *', 'Precio venta S/ *', 'Costo S/', 'Código de barras', 'Principal', 'Observaciones']

/** Fila de la plantilla: código, nombre, categoría, unidad base, presentación, factor y precio. */
function fila(codigo: string, nombre: string, unidad: string, presentacion: string, factor: number, precio: number) {
  return [codigo, nombre, 'Pernos', 'WUSTER', unidad, '', '', '', '', presentacion, factor, precio, null, null, null, null]
}

test('El dueño importa productos desde Excel: plantilla, vista previa con errores y guardado', async ({ page }) => {
  const codigo = `E2E-IMP-${Date.now()}`
  await iniciarSesion(page, 'admin')
  await page.goto('/productos')
  await page.getByRole('button', { name: 'Importar Excel' }).click()
  const modal = page.getByRole('dialog', { name: 'Importar productos desde Excel' })

  // 1. La plantilla se descarga como Excel
  const descarga = page.waitForEvent('download')
  await modal.getByRole('button', { name: 'Descargar plantilla' }).click()
  expect((await descarga).suggestedFilename()).toBe('plantilla-productos.xlsx')

  // 2. Un archivo con errores muestra la fila y el motivo, y no deja importar
  await modal.getByLabel('Archivo de Excel').setInputFiles({
    name: 'con-errores.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: excelProductos([TITULOS, fila(`${codigo}-MAL`, 'Remache de prueba', 'CAJA', 'Unidad', 1, 0.2)]),
  })
  await modal.getByRole('button', { name: 'Revisar archivo' }).click()
  const vista = modal.getByTestId('vista-previa')
  await expect(vista.getByRole('alert')).toContainText('Hay 1 error')
  await expect(vista).toContainText('Unidad base "CAJA" no válida')
  await expect(modal.getByRole('button', { name: /^Importar \d/ })).toHaveCount(0)

  // 3. Corregido: vista previa con las presentaciones y luego se guarda
  await modal.getByLabel('Archivo de Excel').setInputFiles({
    name: 'productos.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: excelProductos([
      TITULOS,
      fila(codigo, 'Remache pop de prueba 1/8 x 1/2', 'UNIDAD', 'Unidad', 1, 0.15),
      fila(codigo, 'Remache pop de prueba 1/8 x 1/2', 'UNIDAD', 'Caja x100', 100, 12),
    ]),
  })
  await modal.getByRole('button', { name: 'Revisar archivo' }).click()
  await expect(vista).toContainText('2 filas leídas: 1 producto nuevo · 2 presentaciones')
  await expect(vista).toContainText('Unidad S/ 0.15 · Caja x100 S/ 12.00')
  await modal.getByRole('button', { name: 'Importar 1 producto' }).click()
  await expect(page.getByText('1 producto importado')).toBeVisible()
  await expect(modal).toBeHidden()

  // 4. Ya aparece en el listado
  await page.getByLabel('Buscar producto').fill(codigo)
  await expect(page.getByText('Remache pop de prueba 1/8 x 1/2')).toBeVisible()
})
