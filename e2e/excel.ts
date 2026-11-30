import { crc32 } from 'node:zlib'

/**
 * Excel (.xlsx) minimo para las pruebas: una hoja "Productos" con textos. Un .xlsx es un ZIP con unos XML; aqui se
 * arma sin comprimir para no depender de librerias.
 */
export function excelProductos(filas: (string | number | null)[][]): Buffer {
  const escapar = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const columna = (i: number) => String.fromCharCode(65 + i)
  const filasXml = filas
    .map((fila, r) => {
      const celdas = fila
        .map((v, c) => {
          if (v === null || v === '') return ''
          const ref = `${columna(c)}${r + 1}`
          return typeof v === 'number'
            ? `<c r="${ref}"><v>${v}</v></c>`
            : `<c r="${ref}" t="inlineStr"><is><t>${escapar(v)}</t></is></c>`
        })
        .join('')
      return `<row r="${r + 1}">${celdas}</row>`
    })
    .join('')
  const archivos: [string, string][] = [
    [
      '[Content_Types].xml',
      '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    ],
    [
      '_rels/.rels',
      '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    ],
    [
      'xl/workbook.xml',
      '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Productos" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ],
    [
      'xl/_rels/workbook.xml.rels',
      '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    ],
    [
      'xl/worksheets/sheet1.xml',
      `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${filasXml}</sheetData></worksheet>`,
    ],
  ]
  return zip(archivos.map(([nombre, texto]) => [nombre, Buffer.from(texto, 'utf8')]))
}

/** ZIP sin compresion (metodo "stored"). */
function zip(archivos: [string, Buffer][]): Buffer {
  const locales: Buffer[] = []
  const central: Buffer[] = []
  let desplazamiento = 0
  for (const [nombre, datos] of archivos) {
    const nombreBytes = Buffer.from(nombre, 'utf8')
    const crc = crc32(datos)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(datos.length, 18)
    local.writeUInt32LE(datos.length, 22)
    local.writeUInt16LE(nombreBytes.length, 26)
    locales.push(local, nombreBytes, datos)

    const entrada = Buffer.alloc(46)
    entrada.writeUInt32LE(0x02014b50, 0)
    entrada.writeUInt16LE(20, 4)
    entrada.writeUInt16LE(20, 6)
    entrada.writeUInt32LE(crc, 16)
    entrada.writeUInt32LE(datos.length, 20)
    entrada.writeUInt32LE(datos.length, 24)
    entrada.writeUInt16LE(nombreBytes.length, 28)
    entrada.writeUInt32LE(desplazamiento, 42)
    central.push(entrada, nombreBytes)
    desplazamiento += 30 + nombreBytes.length + datos.length
  }
  const tamanoCentral = central.reduce((t, b) => t + b.length, 0)
  const fin = Buffer.alloc(22)
  fin.writeUInt32LE(0x06054b50, 0)
  fin.writeUInt16LE(archivos.length, 8)
  fin.writeUInt16LE(archivos.length, 10)
  fin.writeUInt32LE(tamanoCentral, 12)
  fin.writeUInt32LE(desplazamiento, 16)
  return Buffer.concat([...locales, ...central, fin])
}
