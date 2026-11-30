import { afterEach, describe, expect, it, vi } from 'vitest'
import { aplicarTema, CLAVE_TEMA, guardarTema, otroTema, temaGuardado, temaInicial } from './tema'

function sistemaOscuro(oscuro: boolean) {
  vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: oscuro && consulta.includes('dark') }))
}

describe('tema claro u oscuro', () => {
  afterEach(() => {
    localStorage.clear()
    vi.unstubAllGlobals()
    delete document.documentElement.dataset.tema
  })

  it('sin elección guardada usa el tema del sistema', () => {
    sistemaOscuro(true)
    expect(temaInicial()).toBe('oscuro')
    sistemaOscuro(false)
    expect(temaInicial()).toBe('claro')
  })

  it('lo elegido gana al sistema y se recuerda; un valor dañado se ignora', () => {
    sistemaOscuro(true)
    guardarTema('claro')
    expect(temaGuardado()).toBe('claro')
    expect(temaInicial()).toBe('claro')
    localStorage.setItem(CLAVE_TEMA, 'morado')
    expect(temaGuardado()).toBeNull()
  })

  it('se aplica en el documento y alterna entre los dos', () => {
    aplicarTema('oscuro')
    expect(document.documentElement.dataset.tema).toBe('oscuro')
    expect(otroTema('oscuro')).toBe('claro')
    expect(otroTema('claro')).toBe('oscuro')
  })
})
