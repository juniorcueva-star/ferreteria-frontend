import { http } from './cliente'
import type { AgendaResponse } from './tipos'

/** Calendario de cobranzas (fiados), entregas (encargos) y cotizaciones por vencer. ADMIN y VENDEDOR. */
export const calendarioApi = {
  consultar: (filtro: { desde: string; hasta: string; ubicacionId?: number }) =>
    http.get<AgendaResponse>('/calendario', { params: filtro }).then((r) => r.data),
}
