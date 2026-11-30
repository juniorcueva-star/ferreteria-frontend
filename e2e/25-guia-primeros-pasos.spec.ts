import { expect, test } from '@playwright/test'
import { iniciarSesion } from './ayudantes.ts'

test('La guía de primeros pasos guarda el avance, se oculta y se vuelve a abrir desde Ayuda', async ({ page }) => {
  await iniciarSesion(page, 'vendedor1')
  const guia = page.getByTestId('guia-primeros-pasos')
  await expect(guia).toBeVisible()
  await expect(guia.getByRole('progressbar', { name: 'Avance de la guía' })).toHaveAttribute('aria-valuenow', '0')
  await expect(guia).toContainText('0 de 6')

  // Marcar un paso: el avance se recuerda al recargar
  await guia.getByRole('button', { name: 'Marcar como hecho: Abre tu caja' }).click()
  await expect(guia).toContainText('1 de 6')
  await page.reload()
  await expect(guia).toContainText('1 de 6')
  await expect(guia.getByRole('button', { name: 'Desmarcar: Abre tu caja' })).toHaveAttribute('aria-pressed', 'true')

  // Ocultarla del inicio y volver a mostrarla desde Ayuda
  await guia.getByRole('button', { name: 'Ocultar la guía' }).click()
  await expect(guia).toBeHidden()
  await page.reload()
  await expect(guia).toBeHidden()
  await page.getByRole('button', { name: 'Ayuda', exact: true }).click()
  const ayuda = page.getByRole('dialog', { name: 'Ayuda rápida' })
  await expect(ayuda.getByTestId('guia-en-ayuda')).toContainText('1 de 6')
  await ayuda.getByRole('button', { name: 'Volver a mostrar la guía en el inicio' }).click()
  await ayuda.getByRole('button', { name: 'Cerrar' }).first().click()
  await expect(guia).toBeVisible()

  // Cada paso lleva a su pantalla
  await guia.getByRole('link', { name: 'Ir a Clientes' }).click()
  await expect(page).toHaveURL(/\/clientes$/)
})
