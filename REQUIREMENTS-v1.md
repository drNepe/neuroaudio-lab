# NeuroAudio Lab — Requisitos del programa inicial (v1)

Programa local, casero y medible: generador de estímulos auditivos.
No es una app de “frecuencias sagradas”.

## Objetivo v1

Poder, en el navegador y sin backend:

1. Reproducir binaural real **400 / 410 Hz** (beat 10 Hz) con auriculares
2. Elegir **3 protocolos** (alfa / theta / beta) + modo binaural|monaural|isochronic
3. Ajustar carrier, beat, ruido, volumen, fades
4. **Validar** que L/R y Δf coinciden con lo pedido (informe PASS/FAIL)
5. **Preview / Play sesión** en el propio lab (sin exportar archivos)

## Alcance incluido

| Módulo | Entrega |
|--------|---------|
| Protocolos | `alpha-relax-v1`, `theta-meditate-v1`, `beta-focus-v1`, `fixed-alpha-10-v1` |
| Modos | binaural, monaural, isochronic |
| DSP | senoides phase-continuous, fade, pink/brown noise, headroom |
| Runtime | Web Audio play/stop + OfflineAudioContext render (solo validación) |
| UI | lab controls, disclaimer, meters Δf/tiempo, acknowledge auriculares |
| Validación | picos espectrales L/R (Goertzel), peak, L≠R / L==R según modo |
| Docs | README de uso + disclaimer de evidencia |

## Fuera de v1 (después)

- Export WAV / JSON sidecar
- EEG / biofeedback
- MP3, móvil nativo, Electron
- Música/ambiente complejos (lluvia procedural avanzada)
- Claims conductuales, “focus levels”, UI wellness
- Backend, cuentas, cloud

## Criterios de aceptación

- [ ] Play binaural: canal L ≈ carrier, R ≈ carrier+beat (medible)
- [ ] Sin confirmar auriculares no se puede dar Play en modo binaural
- [ ] Los 3 protocolos cargan y muestran timeline de beats
- [ ] Validate reporta PASS/FAIL en el waveform
- [ ] Disclaimer visible siempre
- [ ] `npm run build` sin errores

## Stack

Vite · React · TypeScript · Web Audio API · sin backend

## Cómo correr

```bash
npm install
npm run dev
```

Auriculares cableados recomendados. Volumen moderado.
