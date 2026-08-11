/** Tips rotativos del slot Aviso (máx. 10 por proceso). */

export type GuidePhase = 'ready' | 'play' | 'session' | 'preparing'

export type GuideContext = {
  volumePct: number
  mode: string
  needsHeadphones: boolean
  carrierHz: number
  beatHz: number
}

const MAX = 10

function take(list: string[]): string[] {
  return list.slice(0, MAX)
}

/** Antes de reproducir — guía y recomendaciones. */
function tipsReady(ctx: GuideContext): string[] {
  return take([
    'Elige un preset o revisa el protocolo; luego marca auriculares si usas binaural.',
    ctx.needsHeadphones
      ? 'Modo binaural: confirma «Uso auriculares» o el lab bloqueará Play.'
      : 'Modo actual no exige auriculares; en stereo de altavoz el beat se oye de otra forma.',
    'El volumen del lab se ajusta con el slider (0–100%). Si no oyes, revisa también el del sistema.',
    'Play = estímulo en vivo (carrier + Δf fijos). Play sesión = render ≤2 min del protocolo.',
    'Con binaural usa L y R separados; un solo altavoz fusiona y no genera el beat en el cerebro.',
    'Ajusta carrier y Δf en Protocolo solo con Stop — en reproducción el panel se bloquea.',
    'Medición LIVE se llena solo mientras hay audio; en reposo el scope queda plano.',
    'Lee «Ver bases científicas» en el preset: qué está demostrado y qué no afirma este lab.',
    'Ruido de fondo bajo ayuda a oír tonos puros; cierra apps que capturen el dispositivo de audio.',
    'Empieza con volumen ~50–70% y sube despacio: tonos sinusoidales se oyen con poca potencia.',
  ])
}

/** Play en vivo — ayuda mientras suena. */
function tipsPlay(ctx: GuideContext): string[] {
  return take([
    `Sonando · ${ctx.mode} · L≈${ctx.carrierHz} Hz · Δf ${ctx.beatHz.toFixed(1)} Hz.`,
    'Cambia volumen con el slider en vivo; no hace falta reiniciar el estímulo.',
    'Stop libera Play sesión. No puedes lanzar sesión mientras Play esté activo.',
    'Observa Waveform L/R: debe moverse; si está plano, el grafo de audio no está saliendo.',
    'Medición LIVE abajo: Picos y Δf se actualizan solos en esta corrida.',
    'El beat binaural es la diferencia |R−L|; no es un tono puro que el oído «localiza» solo.',
    'Si el AudioContext se suspende (browser), vuelve a pulsar Play tras un clic en la página.',
    'Si no oyes: volumen del lab, del sistema, mute del OS y cable de auriculares.',
    'Para barridos por segmentos del protocolo usa Play sesión, no este Play en vivo.',
    'Stop cuando termines de medir — deja el lab en idle para editar parámetros.',
  ])
}

/** Play sesión (render ≤2 min). */
function tipsSession(ctx: GuideContext): string[] {
  return take([
    'Sesión en curso: audio offline renderizado del protocolo (fades y segmentos).',
    'La duración está acotada a ≤2 min en esta versión del lab (validación de render).',
    'Stop corta la sesión. Play en vivo está bloqueado hasta que pares.',
    'Waveform y Medición LIVE siguen el buffer que se está reproduciendo.',
    'Los fades de protocolo se acortan en sesión corta para oír señal de inmediato.',
    `Parámetros fijos de este render · Δf ${ctx.beatHz.toFixed(1)} Hz · ${ctx.mode}.`,
    'Si oyes un click al final, es el corte natural al terminar el buffer o al pulsar Stop.',
    'Usa la Consola a la izquierda para ver timestamps de esta sesión.',
    'Al terminar sola (o con Stop), vuelve el estado idle y puedes cambiar presets.',
    'Repite con otro preset o Δf solo en stop — no re-renderices en caliente en v1.',
  ])
}

/** Preparando arranque (breve). */
function tipsPreparing(): string[] {
  return take([
    'Preparando audio… espera un instante.',
    'Abriendo AudioContext y ruteo estéreo L/R.',
    'Si tarda: el navegador puede pedir un gesto de usuario previo.',
  ])
}

export function getGuideTips(phase: GuidePhase, ctx: GuideContext): string[] {
  switch (phase) {
    case 'preparing':
      return tipsPreparing()
    case 'play':
      return tipsPlay(ctx)
    case 'session':
      return tipsSession(ctx)
    case 'ready':
    default:
      return tipsReady(ctx)
  }
}

export const GUIDE_ROTATE_MS = 10_000
