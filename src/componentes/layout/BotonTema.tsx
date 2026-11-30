import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { aplicarTema, guardarTema, otroTema, temaInicial, type Tema } from '@/logica/tema'

/** Cambia entre el tema claro y el oscuro (el oscuro cansa menos la vista en la noche o con poca luz). */
export function BotonTema() {
  const [tema, setTema] = useState<Tema>(() => document.documentElement.dataset.tema === 'oscuro' ? 'oscuro' : temaInicial())
  const siguiente = otroTema(tema)

  const cambiar = () => {
    aplicarTema(siguiente)
    guardarTema(siguiente)
    setTema(siguiente)
  }

  return (
    <button
      type="button"
      onClick={cambiar}
      className="rounded-lg p-2 text-tinta-suave hover:bg-beige hover:text-tinta"
      aria-label={siguiente === 'oscuro' ? 'Activar modo oscuro' : 'Activar modo claro'}
      title={siguiente === 'oscuro' ? 'Modo oscuro' : 'Modo claro'}
    >
      {tema === 'oscuro' ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
    </button>
  )
}
