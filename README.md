# NeuroAudio Lab

![NeuroAudio Lab — laboratorio local de estímulos auditivos binaural, monaural e isocrónico](docs/banner.png)

Laboratorio local en el navegador para generar y escuchar estímulos auditivos: binaural, monaural e isocrónico. Todo corre en tu máquina, sin servidores ni cuentas.

Lo construí porque me interesa este tipo de exploración auditiva desde hace tiempo: entender qué hace el sonido a nivel físico, qué está respaldado por estudios y qué no. No es un producto de meditación ni de frecuencias “sagradas”. Es una herramienta honesta que quise compartir por convicción personal y por gusto.

**Creado en México · Sonora · BenderLab5**

---

## Qué hace

- Reproduce estímulos con parámetros concretos (carrier, Δf, modo, ruido, volumen).
- Modos: **binaural** (L/R distintos, auriculares), **monaural** e **isocrónico**.
- Tres presets recomendados con ficha y referencias: Alfa 10 Hz, Theta 6 Hz, Gamma 40 Hz (isocrónico).
- Medidores y validación en vivo: comprueba si L/R y Δf coinciden con lo configurado (informe PASS/FAIL).
- Guarda configuraciones personales en el navegador (`localStorage`).

## Qué no hace

- No promete meditación, enfoque, sanación ni “sincronizar hemisferios”.
- No usa 432 Hz, 528 Hz ni claims de frecuencias sagradas.
- No es dispositivo médico ni sustituto de consejo profesional.

---

## Cómo empezar

Requisitos: Node.js 18+ y npm.

```bash
npm install
npm run dev
```

Abre la URL que muestra Vite (por defecto `http://localhost:5173`).

En Windows también puedes usar `iniciar-lab.bat`: instala dependencias si faltan, arranca Vite y abre el navegador.

**Uso básico**

1. Marca “Uso auriculares” (obligatorio en modo binaural).
2. Elige un preset o ajusta carrier, Δf y modo en el panel Protocolo.
3. Pulsa **Play** o **Play sesión**.
4. Revisa la consola de validación LIVE para ver PASS o FAIL.

Volumen moderado. Preferible auriculares con cable en binaural.

---

## Presets y cómo usamos la literatura

Los nombres Alfa, Theta y Gamma describen la **banda EEG asociada al Δf**, no un estado mental garantizado. Cada preset del catálogo enlaza referencias reales y explica qué respaldan y qué no.

### Alfa 10 Hz · binaural (400 / 410 Hz)

**Para qué sirve en el lab:** estímulo dicótico clásico, Δf = 10 Hz, auditable con auriculares.

**Referencias y uso:**

| Referencia | Qué aporta al diseño |
|------------|----------------------|
| Oster (1973), *Scientific American* | Marco del percepto binaural y su interés neural. [DOI](https://doi.org/10.1038/scientificamerican1073-94) |
| Licklider et al. (1950), JASA | Carriers ~400–500 Hz y Δf bajo ~30 Hz favorecen percepción del beat. |
| Perrott & Nelson (1969), JASA | Umbrales de Δf; arriba de ~30 Hz suele oírse dos tonos. |
| Orozco Pérez et al. (2020), eNeuro | FFR al carrier y ASSR al beat con parámetros similares (~400 Hz). [DOI](https://doi.org/10.1523/ENEURO.0232-19.2020) |
| Ingendoh et al. (2023), PLOS ONE | Cautela: entrainment conductual inconsistente en revisión sistemática. [DOI](https://doi.org/10.1371/journal.pone.0286023) |

### Theta 6 Hz · binaural (400 / 406 Hz)

Misma física binaural; Δf en banda theta (~4–8 Hz). Referencias de percepción (Oster; Licklider) y respuestas corticales a ilusiones binaurales (Pratt et al., 2009). [DOI](https://doi.org/10.1016/j.clinph.2009.06.014)

No afirmamos meditación automática ni somnolencia controlada.

### Gamma 40 Hz · isocrónico (AM a 40 Hz, L = R)

A 40 Hz el beat binaural dicótico se percibe mal; por eso usamos modulación isocrónica, no binaural 400/440.

| Referencia | Qué aporta al diseño |
|------------|----------------------|
| Literatura ASSR (p. ej. Picton et al.) | 40 Hz es tasa clásica para respuesta steady-state en EEG/MEG. |
| Schwarz & Taylor (2005), Clin Neurophysiol | ASSR a beats; binaural 40 Hz más débil que beats acústicos. [DOI](https://doi.org/10.1016/j.clinph.2004.09.014) |
| Orozco Pérez et al. (2020) | Monaural/isocrónico suele elicitar ASSR más robusto que binaural en comparaciones. |

No afirmamos mejora cognitiva ni tratamiento médico.

### Configuraciones guardadas por el usuario

Si guardas parámetros a mano, el motor usa la misma física, pero **no heredan** la ficha científica de los presets. Son snapshots locales tuyos.

---

## Tres capas de evidencia (importante)

1. **Física del estímulo** — sólida: el binaural es un percepto real con L≠R (Dove 1839; Oster 1973).
2. **Respuesta neural** — parcial: FFR/ASSR bajo condiciones controladas (EEG/MEG).
3. **Efecto psicológico** — mixta: relajación, atención, humor; no garantizado (Ingendoh et al., 2023).

Este software se centra en entregar bien la capa 1 y citar con honestidad la 2. Nunca vende la 3 como hecho.

---

## Stack

React, TypeScript, Vite, Web Audio API. Sin backend.

---

## Documentación extendida

Ver [README.html](README.html) para la misma información en formato página estática, con más detalle sobre alcance y referencias.

---

## Aviso

Herramienta educativa y experimental. Si tienes epilepsia, tinnitus severo, implantes cocleares o sensibilidad auditiva, consulta a un profesional antes de usar estímulos repetitivos.

---

## Licencia

Open Source. Uso bajo tu responsabilidad.

Autor y colaborador: **BenderLab5**
