import { expect, test, type Page } from '@playwright/test'
import { elegirProducto, iniciarSesion } from './ayudantes.ts'

/** Mueve el martillo de demostracion a un estante desde el formulario del mapa. */
async function ubicarMartillo(page: Page, pasillo: string, estante: number, nivel: string) {
  const ubicar = page.getByTestId('ubicar-producto')
  await elegirProducto(page, 'Producto', 'MAR-0016', 'Martillo de una 16 oz')
  await ubicar.getByRole('button', { name: pasillo, exact: true }).click()
  await ubicar.getByRole('button', { name: `Estante ${estante}`, exact: true }).click()
  await ubicar.getByRole('button', { name: nivel, exact: true }).click()
  await ubicar.getByRole('button', { name: 'Guardar ubicación' }).click()
}

test('El mapa del almacén guía desde la puerta hasta el producto y el almacenero lo cambia de estante', async ({ page }) => {
  await iniciarSesion(page, 'almacen1')
  await page.getByRole('link', { name: 'Mapa del almacén' }).click()
  await expect(page.getByTestId('plano-almacen')).toBeVisible()

  // Buscar: el camino se dibuja y los pasos dicen hacia dónde ir
  await page.getByLabel('Buscar en el mapa').fill('candado bronce')
  await page.getByRole('button', { name: /Candado de bronce 40 mm/ }).click()
  const pasos = page.getByTestId('como-llegar')
  await expect(pasos).toContainText('Candado de bronce 40 mm')
  await expect(pasos).toContainText('Gira a la izquierda y llega al pasillo AZUL (el primero a tu izquierda).')
  await expect(pasos).toContainText('hasta el número 4')
  await expect(pasos).toContainText('Mira arriba')
  await expect(page.getByTestId('ruta-almacen')).toBeVisible()
  // Se ve en 3D por defecto, con el muñequito caminando; el plano de siempre sigue a un toque y se recuerda
  await expect(page.getByTestId('plano-almacen')).toHaveAttribute('data-vista', '3d')
  await expect(page.getByTestId('caminante')).toBeAttached()
  await page.getByRole('button', { name: 'Ver plano' }).click()
  await expect(page.getByTestId('plano-almacen')).toHaveAttribute('data-vista', 'plano')
  await expect(page.getByTestId('ruta-almacen')).toBeVisible()
  await page.reload()
  await expect(page.getByTestId('plano-almacen')).toHaveAttribute('data-vista', 'plano')
  await page.getByRole('button', { name: 'Ver en 3D' }).click()
  await expect(page.getByTestId('plano-almacen')).toHaveAttribute('data-vista', '3d')

  // Tocar un estante muestra lo que tiene por nivel
  // En 3D el estante de adelante tapa parte del de atrás: se toca su número, sobre el techo, como lo haría una persona
  await page.getByTestId('estante-AZUL-2').getByText('2', { exact: true }).click()
  await expect(page.getByTestId('contenido-estante')).toContainText('Martillo de una 16 oz')

  // Mover el martillo: el mapa y los pasos cambian; luego vuelve a su lugar
  await ubicarMartillo(page, 'Naranja', 5, 'Abajo')
  await expect(page.getByText('Martillo de una 16 oz: Pasillo Naranja, estante 5, abajo')).toBeVisible()
  await expect(pasos).toContainText('Martillo de una 16 oz')
  await expect(pasos).toContainText('Gira a la derecha, pasa el pasillo verde y llega al pasillo NARANJA (el segundo a tu derecha).')
  await expect(pasos).toContainText('Mira abajo')
  await ubicarMartillo(page, 'Azul', 2, 'Al medio')
  await expect(page.getByText('Martillo de una 16 oz: Pasillo Azul, estante 2, al medio')).toBeVisible()
})

test('El vendedor ve el mapa del almacén pero no puede cambiar las ubicaciones', async ({ page }) => {
  await iniciarSesion(page, 'vendedor1')
  await page.goto('/mapa-almacen')
  await page.getByRole('combobox', { name: 'Ubicación del mapa' }).selectOption({ label: 'Almacen Central' })
  await expect(page.getByTestId('plano-almacen')).toBeVisible()
  await page.getByLabel('Buscar en el mapa').fill('pintura')
  await page.getByRole('button', { name: /Pintura latex blanco/ }).click()
  await expect(page.getByTestId('como-llegar')).toContainText('pasillo NARANJA')
  await expect(page.getByTestId('ubicar-producto')).toHaveCount(0)
})
