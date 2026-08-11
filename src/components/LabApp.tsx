import { useEffect, useMemo, useRef, useState } from 'react'
import { RealtimeEngine, type EngineStatus } from '../audio/realtimeEngine'
import { renderStimulus } from '../audio/renderOffline'
import {
  protocolDurationSec,
  validateRenderDurationSec,
  type NoiseType,
  type Protocol,
  type StimulusMode,
} from '../audio/types'
import {
  PROTOCOL_CATALOG,
  cloneProtocol,
  DEFAULT_RECOMMENDED_PRESET_ID,
  withMode,
  type RecommendedPreset,
} from '../protocols/catalog'
import {
  configsMatchState,
  createUserConfigId,
  displayPresetMatchesState,
  findMatchingDisplayPreset,
  getDisplayPresets,
  loadUserPresets,
  persistUserPresets,
  clearUserPresets,
  type CardSlotId,
  type UserSavedConfig,
} from '../protocols/userPresets'
import {
  formatReport,
  validateLiveSnapshot,
  type ValidationReport,
} from '../validate/checkBuffer'
import { getPresetEvidence } from '../protocols/presetEvidence'
import { attachLiquidGlass } from './attachLiquidGlass'
import { CrystalButton } from './CrystalButton'
import { IconHelp, IconPlay, IconReset, IconSave, IconStop } from './LabIcons'
import { LabIntroModal } from './LabIntroModal'
import { LabNumberInput } from './LabNumberInput'
import { LabSelect } from './LabSelect'
import { HeadphonesInstructionsModal } from './HeadphonesInstructionsModal'
import { Meters } from './Meters'
import { ParticleRange } from './ParticleRange'
import { PresetInfoModal } from './PresetInfoModal'
import { SaveConfigModal } from './SaveConfigModal'
import { DeleteConfigConfirmModal } from './DeleteConfigConfirmModal'
import { ResetLabConfirmModal } from './ResetLabConfirmModal'
import { UserConfigModal } from './UserConfigModal'
import { StatusGuide } from './StatusGuide'
import { LabFooter } from './LabFooter'
import { GlitchText } from './GlitchText'
import type { GuidePhase } from './transportGuides'
import { drawWaveformCanvas } from './waveformDraw'

const engine = new RealtimeEngine()

function previewMeterStatus(
  mode: StimulusMode,
  carrierHz: number,
  beatHz: number,
): EngineStatus {
  const fL = carrierHz
  const fR = mode === 'isochronic' ? carrierHz : carrierHz + beatHz
  return {
    playing: false,
    elapsedSec: 0,
    beatHz,
    carrierHz,
    fL,
    fR,
  }
}

const INTRO_SEEN_KEY = 'neuroaudio.intro.seenAt'
const INTRO_COOLDOWN_MS = 12 * 60 * 60 * 1000 // 12 h

function shouldAutoOpenIntro(): boolean {
  try {
    const raw = localStorage.getItem(INTRO_SEEN_KEY)
    if (!raw) return true
    const seenAt = Number(raw)
    if (!Number.isFinite(seenAt)) return true
    return Date.now() - seenAt >= INTRO_COOLDOWN_MS
  } catch {
    return true
  }
}

function markIntroSeen(): void {
  try {
    localStorage.setItem(INTRO_SEEN_KEY, String(Date.now()))
  } catch {
    /* ignore quota / private mode */
  }
}

const VALIDATE_IDLE = 'En reposo. La medición LIVE arranca al reproducir.'
const CONSOLE_MAX_LINES = 48
const DEFAULT_PROTOCOL = PROTOCOL_CATALOG[0]!

export function LabApp() {
  const [selectedId, setSelectedId] = useState(DEFAULT_PROTOCOL.id)
  const [mode, setMode] = useState<StimulusMode>(DEFAULT_PROTOCOL.mode)
  const [carrierHz, setCarrierHz] = useState(DEFAULT_PROTOCOL.carrierHz)
  const [beatOverride, setBeatOverride] = useState<number | null>(null)
  const [noiseType, setNoiseType] = useState<NoiseType>(DEFAULT_PROTOCOL.noise.type)
  const [noiseGainDb, setNoiseGainDb] = useState(DEFAULT_PROTOCOL.noise.gainDb)
  const [volume, setVolume] = useState(0.75)
  const [headphonesOk, setHeadphonesOk] = useState(false)
  const [headphonesModalOpen, setHeadphonesModalOpen] = useState(false)
  const [headphonesInstructionsSeen, setHeadphonesInstructionsSeen] = useState(false)
  const [headphonesGateNudge, setHeadphonesGateNudge] = useState(false)
  const [busy, setBusy] = useState('idle')
  const [report, setReport] = useState<ValidationReport | null>(null)
  const [reportText, setReportText] = useState(VALIDATE_IDLE)
  const [consoleText, setConsoleText] = useState('')
  const [statusAlert, setStatusAlert] = useState<string | null>(null)
  const [statusTick, setStatusTick] = useState(0)
  const [transportMode, setTransportMode] = useState<'idle' | 'preview' | 'session'>('idle')
  const [protocolOpen, setProtocolOpen] = useState(false)
  const [channelCount, setChannelCount] = useState(2)
  const [hoveredPresetId, setHoveredPresetId] = useState<string | null>(null)
  const [introOpen, setIntroOpen] = useState(shouldAutoOpenIntro)
  const [infoPresetId, setInfoPresetId] = useState<string | null>(null)
  const [userPresets, setUserPresets] = useState<UserSavedConfig[]>(() => loadUserPresets())
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false)
  const [editingConfigId, setEditingConfigId] = useState<string | null>(null)
  const [deleteConfirmConfigId, setDeleteConfirmConfigId] = useState<string | null>(null)
  const [activeDisplayPresetId, setActiveDisplayPresetId] = useState<string | null>(
    DEFAULT_RECOMMENDED_PRESET_ID,
  )
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const headphonesGateRef = useRef<HTMLLabelElement>(null)
  const headphonesInputRef = useRef<HTMLInputElement>(null)
  const headphonesNudgeTimerRef = useRef<number | null>(null)
  const liveOkRef = useRef<boolean | null>(null)

  function appendConsole(message: string) {
    const ts = new Date().toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
    setConsoleText((prev) => {
      const lines = (prev ? prev.split('\n') : []).slice(-(CONSOLE_MAX_LINES - 1))
      lines.push(`[${ts}] ${message}`)
      return lines.join('\n')
    })
  }

  const baseProtocol = useMemo(
    () => PROTOCOL_CATALOG.find((p) => p.id === selectedId) ?? PROTOCOL_CATALOG[0]!,
    [selectedId],
  )

  const protocol = useMemo(() => {
    let p = withMode(cloneProtocol(baseProtocol), mode)
    p = {
      ...p,
      carrierHz,
      noise: { type: noiseType, gainDb: noiseGainDb },
    }
    if (beatOverride != null) {
      p = {
        ...p,
        segments: [{ durationSec: protocolDurationSec(p), beatHz: beatOverride }],
        name: `${p.name} · beat ${beatOverride} Hz`,
      }
    }
    return p
  }, [baseProtocol, mode, carrierHz, noiseType, noiseGainDb, beatOverride])

  const beatHz = beatOverride ?? protocol.segments[0]!.beatHz
  const totalSec = protocolDurationSec(protocol)
  const matchState = useMemo(
    () => ({
      baseProtocolId: selectedId,
      mode,
      carrierHz,
      beatOverride,
      beatHz,
      noiseType,
      noiseGainDb,
      volume,
    }),
    [selectedId, mode, carrierHz, beatOverride, beatHz, noiseType, noiseGainDb, volume],
  )
  const displayPresets = useMemo(() => getDisplayPresets(userPresets), [userPresets])
  const matchedPreset = useMemo(
    () => findMatchingDisplayPreset(userPresets, matchState),
    [userPresets, matchState],
  )
  const matchedPresetId = matchedPreset?.id ?? null
  const preferredPreset = activeDisplayPresetId
    ? displayPresets.find((p) => p.id === activeDisplayPresetId)
    : null
  const isDefaultAlfaState =
    selectedId === DEFAULT_PROTOCOL.id &&
    mode === 'binaural' &&
    carrierHz === 400 &&
    beatOverride == null &&
    Math.abs(beatHz - 10) < 0.001
  const activePresetId =
    preferredPreset && displayPresetMatchesState(preferredPreset, userPresets, matchState)
      ? activeDisplayPresetId
      : matchedPresetId ?? (isDefaultAlfaState ? DEFAULT_RECOMMENDED_PRESET_ID : null)
  const matchingSavedConfig = useMemo(
    () => userPresets.find((c) => configsMatchState(c, matchState)) ?? null,
    [userPresets, matchState],
  )
  const catalogSelectValue = matchingSavedConfig
    ? `user:${matchingSavedConfig.id}`
    : selectedId
  const spotlightPresetId = hoveredPresetId ?? activePresetId
  const engineStatus = engine.getStatus()
  const meterStatus = engineStatus.playing
    ? engineStatus
    : previewMeterStatus(mode, carrierHz, beatHz)
  const needsHeadphones = mode === 'binaural'
  const beatMax = mode === 'binaural' ? 30 : 40
  const playLoading = busy === 'Play…'
  const sessionLoading = busy === 'Preparando sesión…'
  const transportPlaying = transportMode !== 'idle'
  const playActive = transportMode === 'preview'
  const sessionActive = transportMode === 'session'

  const guidePhase: GuidePhase =
    busy !== 'idle'
      ? 'preparing'
      : transportMode === 'preview'
        ? 'play'
        : transportMode === 'session'
          ? 'session'
          : 'ready'

  const guideCtx = useMemo(
    () => ({
      volumePct: Math.round(volume * 100),
      mode,
      needsHeadphones,
      carrierHz,
      beatHz,
    }),
    [mode, needsHeadphones, carrierHz, beatHz, volume],
  )

  useEffect(() => {
    const id = window.setInterval(() => setStatusTick((x) => x + 1), 200)
    return () => clearInterval(id)
  }, [])

  useEffect(() => attachLiquidGlass(document), [])

  useEffect(() => () => clearHeadphonesNudgeTimer(), [])

  useEffect(() => {
    if (transportMode !== 'idle' && !engine.isPlaying()) {
      setTransportMode('idle')
    }
  }, [statusTick, transportMode])

  useEffect(() => {
    engine.setVolume(volume)
  }, [volume])

  // Scope only runs while audio is active; idle = flat lines
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const paintIdle = () => {
      drawWaveformCanvas(canvas, {
        mode,
        carrierHz,
        beatHz,
        timeSec: 0,
        active: false,
      })
    }

    const paintLive = () => {
      const analyser = engine.readAnalyser()
      const st = engine.getStatus()
      drawWaveformCanvas(canvas, {
        mode: engine.getLiveMode(),
        carrierHz: st.carrierHz,
        beatHz: st.beatHz,
        timeSec: st.elapsedSec,
        active: true,
        liveL: analyser?.left,
        liveR: analyser?.right,
        sampleRate: analyser?.sampleRate ?? 44100,
      })
    }

    if (!engine.isPlaying()) {
      paintIdle()
      const wrap = canvas.parentElement
      if (!wrap) return
      const ro = new ResizeObserver(() => paintIdle())
      ro.observe(wrap)
      return () => ro.disconnect()
    }

    let raf = 0
    const loop = () => {
      if (!engine.isPlaying()) {
        paintIdle()
        return
      }
      paintLive()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [mode, carrierHz, beatHz, transportPlaying])

  // Live validation while Preview / Play session
  useEffect(() => {
    if (transportMode === 'idle') {
      liveOkRef.current = null
      return
    }

    const tick = () => {
      if (!engine.isPlaying()) return
      const analyser = engine.readAnalyser()
      if (!analyser) return
      const st = engine.getStatus()
      const v = validateLiveSnapshot(
        analyser.left,
        analyser.right,
        analyser.sampleRate,
        protocol,
        st.elapsedSec,
      )
      setReport(v)
      setReportText(formatReport(v, { live: true }))
      if (liveOkRef.current !== v.ok) {
        liveOkRef.current = v.ok
        appendConsole(v.ok ? 'Validate LIVE → PASS' : 'Validate LIVE → FAIL')
      }
    }

    const warmup = window.setTimeout(tick, 350)
    const id = window.setInterval(tick, 650)
    return () => {
      window.clearTimeout(warmup)
      window.clearInterval(id)
    }
  }, [transportMode, protocol])

  function invalidateValidation(
    message = 'Parámetros cambiaron — medición reiniciada.',
  ) {
    setReport(null)
    setReportText(VALIDATE_IDLE)
    liveOkRef.current = null
    appendConsole(message)
  }

  function onManualTweak() {
    setActiveDisplayPresetId(null)
    invalidateValidation()
  }

  function applyUserConfig(config: UserSavedConfig) {
    const p = PROTOCOL_CATALOG.find((x) => x.id === config.baseProtocolId)
    if (!p) return
    setSelectedId(config.baseProtocolId)
    setMode(config.mode)
    setCarrierHz(config.carrierHz)
    setNoiseType(config.noiseType)
    setNoiseGainDb(config.noiseGainDb)
    setBeatOverride(config.beatOverride)
    setVolume(config.volume)
    setActiveDisplayPresetId(config.cardSlotId ? `user-${config.id}` : null)
    setStatusAlert(null)
    invalidateValidation(`Configuración «${config.name}» cargada.`)
  }

  function openSaveModal(editingId: string | null = null) {
    setEditingConfigId(editingId)
    setSaveModalOpen(true)
  }

  function closeSaveModal() {
    setSaveModalOpen(false)
    setEditingConfigId(null)
  }

  function deleteUserConfig(id: string) {
    const removed = userPresets.find((c) => c.id === id)
    if (!removed) return
    const updated = userPresets.filter((c) => c.id !== id)
    setUserPresets(updated)
    persistUserPresets(updated)
    if (activeDisplayPresetId === `user-${id}`) {
      setActiveDisplayPresetId(null)
    }
    if (infoPresetId === `user-${id}`) {
      setInfoPresetId(null)
    }
    appendConsole(`Eliminada «${removed.name}».`)
  }

  function handleSaveConfig(payload: {
    name: string
    cardSlotId: CardSlotId | null
    editingId?: string
  }) {
    const snapshot = {
      name: payload.name,
      baseProtocolId: selectedId,
      mode,
      carrierHz,
      beatOverride,
      beatHz,
      noiseType,
      noiseGainDb,
      volume,
      cardSlotId: payload.cardSlotId,
    }

    let targetId = payload.editingId

    if (!targetId && payload.cardSlotId) {
      const occupant = userPresets.find((c) => c.cardSlotId === payload.cardSlotId)
      if (occupant) targetId = occupant.id
    }

    if (targetId) {
      const updated = userPresets.map((c) => {
        if (c.id === targetId) {
          return { ...c, ...snapshot }
        }
        if (payload.cardSlotId && c.cardSlotId === payload.cardSlotId && c.id !== targetId) {
          return { ...c, cardSlotId: null }
        }
        return c
      })
      setUserPresets(updated)
      persistUserPresets(updated)
      setActiveDisplayPresetId(payload.cardSlotId ? `user-${targetId}` : null)
      closeSaveModal()
      appendConsole(`Actualizada «${payload.name}».`)
      return
    }

    const next: UserSavedConfig = {
      id: createUserConfigId(),
      createdAt: Date.now(),
      ...snapshot,
    }
    const updated = userPresets
      .map((c) =>
        payload.cardSlotId && c.cardSlotId === payload.cardSlotId
          ? { ...c, cardSlotId: null }
          : c,
      )
      .concat(next)
    setUserPresets(updated)
    persistUserPresets(updated)
    setActiveDisplayPresetId(payload.cardSlotId ? `user-${next.id}` : null)
    closeSaveModal()
    appendConsole(
      payload.cardSlotId
        ? `Guardado «${payload.name}» en catálogo y tarjeta rápida.`
        : `Guardado «${payload.name}» en catálogo.`,
    )
  }

  function applyCatalogProtocol(id: string) {
    const p = PROTOCOL_CATALOG.find((x) => x.id === id)
    if (!p) return
    setSelectedId(id)
    setCarrierHz(p.carrierHz)
    setNoiseType(p.noise.type)
    setNoiseGainDb(p.noise.gainDb)
    setMode(p.mode)
    setBeatOverride(null)
    setActiveDisplayPresetId(null)
    invalidateValidation('Catálogo cambiado — medición reiniciada.')
  }

  function applyCatalogSelection(value: string) {
    if (value.startsWith('user:')) {
      const config = userPresets.find((c) => c.id === value.slice(5))
      if (config) applyUserConfig(config)
      return
    }
    applyCatalogProtocol(value)
  }

  function applyRecommended(rec: RecommendedPreset) {
    applyCatalogProtocol(rec.protocolId)
    setMode(rec.mode)
    setCarrierHz(rec.carrierHz)
    setBeatOverride(null)
    setActiveDisplayPresetId(rec.id)
    setStatusAlert(null)
    appendConsole(
      rec.mode === 'binaural'
        ? `Preset «${rec.title}» listo. Marca auriculares y Play.`
        : `Preset «${rec.title}» listo. Pulsa Play.`,
    )
  }

  function confirmFactoryReset() {
    engine.stop()
    setTransportMode('idle')
    clearUserPresets()
    setUserPresets([])
    setSelectedId(DEFAULT_PROTOCOL.id)
    setMode(DEFAULT_PROTOCOL.mode)
    setCarrierHz(DEFAULT_PROTOCOL.carrierHz)
    setBeatOverride(null)
    setNoiseType(DEFAULT_PROTOCOL.noise.type)
    setNoiseGainDb(DEFAULT_PROTOCOL.noise.gainDb)
    setVolume(0.75)
    setActiveDisplayPresetId(DEFAULT_RECOMMENDED_PRESET_ID)
    setHoveredPresetId(null)
    setInfoPresetId(null)
    setStatusAlert(null)
    setReport(null)
    setReportText(VALIDATE_IDLE)
    liveOkRef.current = null
    appendConsole('Laboratorio restaurado al estado inicial · Alfa 10 Hz.')
  }

  /** Cap long session fades so short Play/preview sessions are audible immediately. */
  function buildProtocolForRender(maxDurationSec?: number): Protocol {
    const p = cloneProtocol(protocol)
    if (maxDurationSec != null) {
      const cap = Math.min(2, Math.max(0.4, maxDurationSec * 0.05))
      if (maxDurationSec <= 180) {
        p.fadeInSec = Math.min(p.fadeInSec, cap)
        p.fadeOutSec = Math.min(p.fadeOutSec, cap)
      }
    }
    return p
  }

  function clearHeadphonesNudgeTimer() {
    if (headphonesNudgeTimerRef.current != null) {
      window.clearTimeout(headphonesNudgeTimerRef.current)
      headphonesNudgeTimerRef.current = null
    }
  }

  function nudgeHeadphonesGate() {
    clearHeadphonesNudgeTimer()
    setHeadphonesGateNudge(true)
    requestAnimationFrame(() => {
      headphonesGateRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
      headphonesInputRef.current?.focus({ preventScroll: true })
    })
    headphonesNudgeTimerRef.current = window.setTimeout(() => {
      setHeadphonesGateNudge(false)
      headphonesNudgeTimerRef.current = null
    }, 4200)
  }

  function handleHeadphonesModalConfirm() {
    setHeadphonesInstructionsSeen(true)
    setHeadphonesModalOpen(false)
    if (!headphonesOk) {
      nudgeHeadphonesGate()
    }
  }

  function gateHeadphones(): boolean {
    if (needsHeadphones && !headphonesOk) {
      setHeadphonesModalOpen(true)
      appendConsole('Bloqueado: confirma auriculares para modo binaural.')
      return false
    }
    return true
  }

  async function handlePlayProtocol() {
    if (!gateHeadphones()) return
    if (sessionActive) return
    setBusy('Preparando sesión…')
    setStatusAlert(null)
    try {
      const validateDur = validateRenderDurationSec(protocol)
      const p = buildProtocolForRender(validateDur)
      const rendered = renderStimulus(p, { maxDurationSec: validateDur })
      await engine.playRendered(
        rendered.left,
        rendered.right,
        rendered.sampleRate,
        p,
        volume,
      )
      setChannelCount(engine.getChannelCount())
      setTransportMode('session')
      liveOkRef.current = null
      appendConsole(
        `Play sesión · ~${Math.round(validateDur)} s · ${mode} · L=${carrierHz} Hz · Δf=${beatHz} Hz`,
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      appendConsole(`Error Play: ${msg}`)
      setStatusAlert(`Error de audio: ${msg}`)
    } finally {
      setBusy('idle')
    }
  }

  async function handleLivePreview() {
    if (!gateHeadphones()) return
    if (playActive) return
    setBusy('Play…')
    setStatusAlert(null)
    try {
      const beat = beatOverride ?? protocol.segments[0]!.beatHz
      await engine.playLivePreview({
        mode,
        carrierHz,
        beatHz: beat,
        noiseType,
        noiseGainDb,
        volume,
      })
      setChannelCount(engine.getChannelCount())
      setTransportMode('preview')
      liveOkRef.current = null
      appendConsole(
        `Play · ${mode} · L=${carrierHz} Hz · R=${carrierHz + beat} Hz · Δf=${beat} Hz`,
      )
      const ctxState = engine.getContextState()
      if (ctxState !== 'running') {
        setStatusAlert(
          `AudioContext está «${ctxState}». Pulsa de nuevo Play tras interactuar con la página.`,
        )
      }
    } catch (err) {
      setStatusAlert(
        `Error de audio: ${err instanceof Error ? err.message : String(err)}`,
      )
    } finally {
      setBusy('idle')
    }
  }

  function handleStop() {
    engine.stop()
    setTransportMode('idle')
    liveOkRef.current = null
    appendConsole('Stop')
    setStatusAlert(null)
  }

  return (
    <div className="lab">
      <header className="lab-header">
        <div>
          <p className="eyebrow">Laboratorio local · DSP</p>
          <h1 className="lab-title">
            <img
              className="lab-title__logo"
              src="/neuroaudio-logo.png"
              alt=""
              width={40}
              height={40}
              decoding="async"
            />
            <span className="lab-title__name">NeuroAudio Lab</span>
            <button
              type="button"
              className="lab-title__help"
              onClick={() => setIntroOpen(true)}
              aria-label="Abrir instrucciones de uso"
              title="Cómo empezar"
            >
              <IconHelp />
            </button>
          </h1>
        </div>
      </header>

      {introOpen ? (
        <LabIntroModal
          onClose={() => {
            markIntroSeen()
            setIntroOpen(false)
          }}
        />
      ) : null}

      <section
        className="panel presets"
        aria-label="Configuraciones recomendadas"
      >
        <div
          className={`preset-grid${spotlightPresetId ? ' has-spotlight' : ''}`}
          onMouseLeave={() => setHoveredPresetId(null)}
        >
          {displayPresets.map((rec) => (
            <button
              key={rec.id}
              type="button"
              className={[
                'preset-card',
                activePresetId === rec.id ? 'active' : '',
                spotlightPresetId === rec.id ? 'is-spotlight' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setInfoPresetId(rec.id)}
              onMouseEnter={() => setHoveredPresetId(rec.id)}
            >
              <span className="preset-card__crt" aria-hidden />
              <span className="preset-card__pulse" aria-hidden />
              <span className="preset-card__screen">
                <GlitchText
                  className="preset-badge"
                  active={spotlightPresetId === rec.id}
                >
                  {rec.badge}
                </GlitchText>
                <GlitchText
                  as="strong"
                  active={spotlightPresetId === rec.id}
                  caret={spotlightPresetId === rec.id}
                >
                  {rec.title}
                </GlitchText>
                <GlitchText
                  className="preset-meta"
                  active={spotlightPresetId === rec.id}
                >
                  {`${rec.carrierHz} Hz · Δf ${rec.beatHz} Hz · ${rec.mode}`}
                </GlitchText>
                <GlitchText
                  className="preset-blurb"
                  active={spotlightPresetId === rec.id}
                >
                  {rec.blurb}
                </GlitchText>
                <GlitchText
                  className="preset-cta"
                  active={spotlightPresetId === rec.id}
                >
                  {rec.source === 'user'
                    ? 'Ver configuración →'
                    : 'Ver bases científicas →'}
                </GlitchText>
              </span>
            </button>
          ))}
        </div>
      </section>

      {infoPresetId &&
        (() => {
          const display = displayPresets.find((r) => r.id === infoPresetId)
          if (!display) return null
          if (display.source === 'user') {
            const config = userPresets.find((c) => c.id === display.userConfigId)
            if (!config) return null
            return (
              <UserConfigModal
                preset={display}
                config={config}
                onClose={() => setInfoPresetId(null)}
                onApply={() => applyUserConfig(config)}
                onEdit={() => {
                  setInfoPresetId(null)
                  openSaveModal(config.id)
                }}
                onDelete={() => {
                  setInfoPresetId(null)
                  setDeleteConfirmConfigId(config.id)
                }}
              />
            )
          }
          const evidence = getPresetEvidence(display.slotId)
          if (!evidence) return null
          return (
            <PresetInfoModal
              preset={display}
              evidence={evidence}
              onClose={() => setInfoPresetId(null)}
              onApply={() => applyRecommended(display)}
            />
          )
        })()}

      {saveModalOpen ? (
        <SaveConfigModal
          existingConfigs={userPresets}
          editingConfig={userPresets.find((c) => c.id === editingConfigId) ?? null}
          onClose={closeSaveModal}
          onSave={handleSaveConfig}
        />
      ) : null}

      {deleteConfirmConfigId ? (
        <DeleteConfigConfirmModal
          configName={userPresets.find((c) => c.id === deleteConfirmConfigId)?.name ?? ''}
          onClose={() => setDeleteConfirmConfigId(null)}
          onConfirm={() => deleteUserConfig(deleteConfirmConfigId)}
        />
      ) : null}

      {resetConfirmOpen ? (
        <ResetLabConfirmModal
          savedCount={userPresets.length}
          onClose={() => setResetConfirmOpen(false)}
          onConfirm={confirmFactoryReset}
        />
      ) : null}

      <Meters
        status={meterStatus}
        totalSec={engineStatus.playing ? engine.totalDuration() : totalSec}
        channelCount={channelCount}
        mode={engineStatus.playing ? engine.getLiveMode() : mode}
        noiseType={noiseType}
        noiseGainDb={noiseGainDb}
      />

      <section
        className={[
          'panel',
          'protocol-panel',
          protocolOpen ? 'is-open' : 'is-collapsed',
        ].join(' ')}
      >
        <button
          type="button"
          className="protocol-panel__toggle"
          aria-expanded={protocolOpen}
          onClick={() => setProtocolOpen((open) => !open)}
        >
          <span className="protocol-panel__title">Protocolo</span>
          <span className="protocol-panel__summary">
            {protocol.name} · {mode} · {carrierHz} Hz · Δf {beatHz.toFixed(1)} Hz
          </span>
          <span className="protocol-panel__chevron" aria-hidden>
            {protocolOpen ? '▾' : '▸'}
          </span>
        </button>

        <p
          className={[
            'msg-slot',
            'msg-slot--protocol-lock',
            transportPlaying && 'is-visible',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {transportPlaying
            ? 'Reproduciendo — los cambios aplican al pulsar Play o Play sesión de nuevo.'
            : '\u00a0'}
        </p>

        <div className="protocol-panel__body">
          <div className="protocol-panel__actions">
            <CrystalButton
              className="crystal-btn--export"
              disabled={transportPlaying}
              onClick={() => openSaveModal()}
              icon={<IconSave />}
            >
              Guardar
            </CrystalButton>
            {matchingSavedConfig ? (
              <>
                <CrystalButton
                  className="crystal-btn--validate"
                  disabled={transportPlaying}
                  onClick={() => openSaveModal(matchingSavedConfig.id)}
                  icon={<IconSave />}
                >
                  Editar
                </CrystalButton>
                <CrystalButton
                  className="crystal-btn--stop"
                  disabled={transportPlaying}
                  onClick={() => setDeleteConfirmConfigId(matchingSavedConfig.id)}
                  icon={<IconStop />}
                >
                  Eliminar
                </CrystalButton>
              </>
            ) : null}
            <CrystalButton
              className="crystal-btn--session"
              disabled={transportPlaying}
              onClick={() => setResetConfirmOpen(true)}
              icon={<IconReset />}
            >
              Restaurar Alfa 10 Hz
            </CrystalButton>
          </div>
          <fieldset disabled={transportPlaying} className="protocol-panel__fields">
            <div className="grid-2">
              <div>
                <h2>Catálogo y modo</h2>
                <label>
                  Catálogo completo
                  <LabSelect
                    value={catalogSelectValue}
                    onChange={(e) => applyCatalogSelection(e.target.value)}
                  >
                    <optgroup label="Catálogo">
                      {PROTOCOL_CATALOG.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    {userPresets.length > 0 ? (
                      <optgroup label="Mis configuraciones">
                        {userPresets.map((c) => (
                          <option key={c.id} value={`user:${c.id}`}>
                            {c.name}
                            {c.cardSlotId ? ' · tarjeta' : ''}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                  </LabSelect>
                </label>

                <label>
                  Modo de estímulo
                  <LabSelect
                    value={mode}
                    onChange={(e) => {
                      setMode(e.target.value as StimulusMode)
                      onManualTweak()
                    }}
                  >
                    <option value="binaural">Binaural — L≠R (auriculares)</option>
                    <option value="monaural">Monaural — beat en el aire</option>
                    <option value="isochronic">Isochronic — pulsos AM</option>
                  </LabSelect>
                </label>

                <p className="notes msg-slot msg-slot--notes">{protocol.notes}</p>
                <ul className="segments msg-slot msg-slot--segments msg-slot--scroll">
                  {protocol.segments.map((s, i) => (
                    <li key={i}>
                      {(s.durationSec / 60).toFixed(1)} min → {s.beatHz} Hz
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2>Ajustes finos</h2>
                <label>
                  Carrier (Hz)
                  <LabNumberInput
                    min={200}
                    max={1000}
                    step={1}
                    value={carrierHz}
                    onChange={(v) => {
                      if (v !== '') {
                        setCarrierHz(v)
                        onManualTweak()
                      }
                    }}
                  />
                </label>
                <label>
                  Beat Δf (Hz) — vacío = segmentos del protocolo
                  <LabNumberInput
                    min={1}
                    max={beatMax}
                    step={0.1}
                    placeholder="auto"
                    value={beatOverride ?? ''}
                    onChange={(v) => {
                      setBeatOverride(v === '' ? null : v)
                      onManualTweak()
                    }}
                  />
                </label>
                <label>
                  Ruido de fondo
                  <LabSelect
                    value={noiseType}
                    onChange={(e) => {
                      setNoiseType(e.target.value as NoiseType)
                      onManualTweak()
                    }}
                  >
                    <option value="none">Ninguno</option>
                    <option value="pink">Rosa</option>
                    <option value="brown">Marrón</option>
                  </LabSelect>
                </label>
                <label className="range-field">
                  <span className="range-field__label">Nivel de ruido (dB vs tono)</span>
                  <div className="range-field__control">
                    <ParticleRange
                      variant="noise"
                      min={-30}
                      max={-6}
                      step={1}
                      value={noiseGainDb}
                      onChange={(v) => {
                        setNoiseGainDb(v)
                        onManualTweak()
                      }}
                      aria-label="Nivel de ruido de fondo"
                    />
                    <span className="range-field__value">{noiseGainDb} dB</span>
                  </div>
                </label>
              </div>
            </div>
          </fieldset>
        </div>
      </section>

      <div className="playback-row">
        <section className="panel transport">
          <div className="transport-main">
            <h2>Reproducir</h2>
            <div className="actions transport-actions">
            <CrystalButton
              className={[
                'crystal-btn--play',
                playLoading && 'is-loading',
                playActive && 'is-active',
              ]
                .filter(Boolean)
                .join(' ')}
              disabled={busy !== 'idle' || sessionActive}
              aria-pressed={playActive}
              onClick={() => void handleLivePreview()}
              icon={<IconPlay />}
            >
              Play
            </CrystalButton>
            <CrystalButton
              className={[
                'crystal-btn--session',
                sessionLoading && 'is-loading',
                sessionActive && 'is-active',
              ]
                .filter(Boolean)
                .join(' ')}
              disabled={busy !== 'idle' || playActive}
              aria-pressed={sessionActive}
              onClick={() => void handlePlayProtocol()}
              icon={<IconPlay />}
            >
              Play sesión (≤2 min)
            </CrystalButton>
            <CrystalButton
              shellClassName={transportPlaying ? 'crystal-btn-shell--armed' : undefined}
              className={['crystal-btn--stop', transportPlaying && 'is-armed']
                .filter(Boolean)
                .join(' ')}
              disabled={!transportPlaying || busy !== 'idle'}
              aria-pressed={false}
              onClick={handleStop}
              icon={<IconStop />}
            >
              Stop
            </CrystalButton>
            <span className="busy msg-slot msg-slot--busy" aria-live="polite">
              {busy !== 'idle' ? busy : '\u00a0'}
            </span>
          </div>

          <label
            ref={headphonesGateRef}
            className={[
              'check',
              'headphones-gate',
              headphonesGateNudge && 'headphones-gate--nudge',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <span className="headphones-gate__row">
              <input
                ref={headphonesInputRef}
                type="checkbox"
                checked={headphonesOk}
                aria-describedby={headphonesGateNudge ? 'headphones-nudge-tip' : undefined}
                onChange={(e) => {
                  const checked = e.target.checked
                  setHeadphonesOk(checked)
                  if (!checked) {
                    setHeadphonesModalOpen(false)
                  } else if (!headphonesInstructionsSeen) {
                    setHeadphonesGateNudge(false)
                    clearHeadphonesNudgeTimer()
                    setHeadphonesModalOpen(true)
                    setStatusAlert(null)
                  } else {
                    setHeadphonesGateNudge(false)
                    clearHeadphonesNudgeTimer()
                    setStatusAlert(null)
                  }
                }}
              />
              <span className="headphones-gate__text">
                Uso auriculares
                {needsHeadphones ? ' (obligatorio en binaural)' : ' (opcional en este modo)'}
                . Preferible cable.
              </span>
            </span>
            {headphonesGateNudge && (
              <span
                id="headphones-nudge-tip"
                className="headphones-gate__tooltip"
                role="tooltip"
              >
                ← Marca la casilla
              </span>
            )}
          </label>

          <label className="volume-row">
            <span className="volume-label">Volumen</span>
            <ParticleRange
              variant="volume"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={setVolume}
              aria-label="Volumen de reproducción"
            />
            <span className="vol-pct">{Math.round(volume * 100)}%</span>
          </label>
        </div>

        <StatusGuide phase={guidePhase} ctx={guideCtx} alert={statusAlert} />
      </section>

        <section className="panel waveform-panel">
          <div className="waveform-panel__head">
            <div className="waveform-panel__title">
              <h2>Waveform L / R · envolvente Δf</h2>
              <p className="wave-hint msg-slot msg-slot--hint">
                {engine.isPlaying()
                  ? `Osciloscopio en vivo · Δf ${engineStatus.beatHz.toFixed(1)} Hz · L/R real`
                  : 'En reposo no hay onda. Pulsa Play o Play sesión.'}
              </p>
            </div>
          </div>
          <div className="waveform-canvas-wrap">
            <canvas ref={canvasRef} className="wave wave-live" />
          </div>
          <div className="waveform-panels-row">
            <div className="waveform-panel__block waveform-console-block">
              <h3 className="waveform-panel__block-title">Consola</h3>
              <pre
                className={[
                  'lab-console',
                  'msg-slot',
                  'msg-slot--console',
                  'msg-slot--scroll',
                  consoleText && 'is-active',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {consoleText || 'Eventos del lab: Play, Play sesión, Stop…'}
              </pre>
            </div>
            <div className="waveform-panel__block waveform-validate-block">
              <h3 className="waveform-panel__block-title">Medición LIVE</h3>
              <pre
                className={[
                  'report',
                  'waveform-report',
                  'msg-slot',
                  'msg-slot--report',
                  'msg-slot--scroll',
                  report?.ok === false ? 'fail' : report?.ok ? 'pass' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {reportText}
              </pre>
            </div>
          </div>
        </section>
      </div>

      {headphonesModalOpen && (
        <HeadphonesInstructionsModal
          binauralRequired={needsHeadphones}
          headphonesConfirmed={headphonesOk}
          onClose={() => setHeadphonesModalOpen(false)}
          onConfirm={handleHeadphonesModalConfirm}
        />
      )}

      <LabFooter />
    </div>
  )
}
