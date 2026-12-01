import { describe, expect, it } from 'vitest'
import { conLetras, MENSAJE_CODIGO, MENSAJE_INVISIBLES, problemaTexto, textoObligatorio, textoOpcional } from './validaciones'

describe('textos seguros (igual que TextoSeguro del backend)', () => {
  it('acepta los símbolos normales de una ferretería', () => {
    for (const texto of ['Perno hexagonal 3/8" x 2"', 'Alambre N° 16', 'Tubo Ø 1/2', 'Descuento 25% (caja)', 'A&B S.A.C.', 'Menor < 5 kg', 'Ñandú']) {
      expect(problemaTexto(texto), texto).toBeNull()
    }
  })

  it('rechaza etiquetas, scripts y caracteres invisibles', () => {
    for (const texto of ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', 'hola </b>', '<!-- x -->', 'javascript:alert(1)']) {
      expect(problemaTexto(texto), texto).toBe(MENSAJE_CODIGO)
    }
    expect(problemaTexto('Ana\u0000Lopez')).toBe(MENSAJE_INVISIBLES)
  })

  it('los campos de texto de los formularios usan la regla', () => {
    expect(textoOpcional(50).safeParse('<b>hola</b>').success).toBe(false)
    expect(textoObligatorio(50).safeParse('Entregar en obra').success).toBe(true)
    const nombre = conLetras(80).safeParse('<img src=x onerror=alert(1)>')
    expect(nombre.success).toBe(false)
    expect(nombre.error?.issues[0]?.message).toBe(MENSAJE_CODIGO)
    // Recorta los espacios como antes
    expect(textoOpcional(50).parse('  hola  ')).toBe('hola')
  })
})
