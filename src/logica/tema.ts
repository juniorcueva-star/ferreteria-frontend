/**
 * Tema de la pantalla: claro u oscuro. Si la persona no eligio, se usa el del sistema (Windows, celular). La
 * eleccion se recuerda en este navegador. El tema se aplica con el atributo data-tema de <html> (ver index.css).
 */
export type Tema = 'claro' | 'oscuro'

export const CLAVE_TEMA = 'ferreteria.tema'

export function temaGuardado(): Tema | null {
  try {
    const valor = localStorage.getItem(CLAVE_TEMA)
    return valor === 'claro' || valor === 'oscuro' ? valor : null
  } catch {
    return null
  }
}

export function temaDelSistema(): Tema {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro'
}

export function temaInicial(): Tema {
  return temaGuardado() ?? temaDelSistema()
}

export function aplicarTema(tema: Tema): void {
  document.documentElement.dataset.tema = tema
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'oscuro' ? '#0a0a0a' : '#111111')
}

export function guardarTema(tema: Tema): void {
  try {
    localStorage.setItem(CLAVE_TEMA, tema)
  } catch {
    // Sin almacenamiento (ventana privada): el tema dura hasta recargar
  }
}

export function otroTema(tema: Tema): Tema {
  return tema === 'oscuro' ? 'claro' : 'oscuro'
}
