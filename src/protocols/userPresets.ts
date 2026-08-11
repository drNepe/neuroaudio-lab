import type { NoiseType, StimulusMode } from '../audio/types'
import {
  PROTOCOL_CATALOG,
  RECOMMENDED_PRESETS,
  type RecommendedPreset,
} from './catalog'

export type CardSlotId = (typeof RECOMMENDED_PRESETS)[number]['id']

export interface UserSavedConfig {
  id: string
  name: string
  createdAt: number
  baseProtocolId: string
  mode: StimulusMode
  carrierHz: number
  beatOverride: number | null
  beatHz: number
  noiseType: NoiseType
  noiseGainDb: number
  volume: number
  /** Si está definido, sustituye esa tarjeta rápida (Theta / Alfa / Gamma). */
  cardSlotId: CardSlotId | null
}

export interface DisplayPreset extends RecommendedPreset {
  source: 'builtin' | 'user'
  userConfigId?: string
  slotId: CardSlotId
}

const STORAGE_KEY = 'neuroaudio.userPresets'

export function loadUserPresets(): UserSavedConfig[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isUserSavedConfig)
  } catch {
    return []
  }
}

export function persistUserPresets(configs: UserSavedConfig[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(configs))
  } catch {
    /* quota / private mode */
  }
}

export function clearUserPresets(): void {
  persistUserPresets([])
}

function isUserSavedConfig(v: unknown): v is UserSavedConfig {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  return (
    typeof o.id === 'string' &&
    typeof o.name === 'string' &&
    typeof o.baseProtocolId === 'string' &&
    typeof o.mode === 'string' &&
    typeof o.carrierHz === 'number' &&
    typeof o.beatHz === 'number' &&
    typeof o.noiseType === 'string' &&
    typeof o.noiseGainDb === 'number' &&
    typeof o.volume === 'number' &&
    (o.beatOverride === null || typeof o.beatOverride === 'number') &&
    (o.cardSlotId === null || typeof o.cardSlotId === 'string')
  )
}

export function effectiveBeatHz(
  baseProtocolId: string,
  beatOverride: number | null,
): number {
  if (beatOverride != null) return beatOverride
  const p = PROTOCOL_CATALOG.find((x) => x.id === baseProtocolId)
  return p?.segments[0]?.beatHz ?? 10
}

function formatBlurb(config: UserSavedConfig): string {
  const beat = config.beatHz
  if (config.mode === 'binaural') {
    return `Binaural ${config.carrierHz}/${config.carrierHz + beat} Hz`
  }
  if (config.mode === 'isochronic') {
    return `Isochronic AM @ ${beat} Hz`
  }
  return `Monaural · ${config.carrierHz} Hz · Δf ${beat} Hz`
}

export function userConfigToDisplayPreset(
  config: UserSavedConfig,
  slotId: CardSlotId,
): DisplayPreset {
  return {
    id: `user-${config.id}`,
    title: config.name,
    blurb: formatBlurb(config),
    protocolId: config.baseProtocolId,
    mode: config.mode,
    beatHz: config.beatHz,
    carrierHz: config.carrierHz,
    badge: 'Personal',
    source: 'user',
    userConfigId: config.id,
    slotId,
  }
}

export function getDisplayPresets(configs: UserSavedConfig[]): DisplayPreset[] {
  return RECOMMENDED_PRESETS.map((rec) => {
    const user = configs.find((c) => c.cardSlotId === rec.id)
    if (user) return userConfigToDisplayPreset(user, rec.id)
    return { ...rec, source: 'builtin' as const, slotId: rec.id }
  })
}

export function configsMatchState(
  config: UserSavedConfig,
  opts: {
    baseProtocolId: string
    mode: StimulusMode
    carrierHz: number
    beatOverride: number | null
    beatHz: number
    noiseType: NoiseType
    noiseGainDb: number
    volume: number
  },
): boolean {
  return (
    config.baseProtocolId === opts.baseProtocolId &&
    config.mode === opts.mode &&
    config.carrierHz === opts.carrierHz &&
    config.beatOverride === opts.beatOverride &&
    Math.abs(config.beatHz - opts.beatHz) < 0.001 &&
    config.noiseType === opts.noiseType &&
    config.noiseGainDb === opts.noiseGainDb &&
    Math.abs(config.volume - opts.volume) < 0.001
  )
}

export function findMatchingDisplayPreset(
  configs: UserSavedConfig[],
  opts: {
    baseProtocolId: string
    mode: StimulusMode
    carrierHz: number
    beatOverride: number | null
    beatHz: number
    noiseType: NoiseType
    noiseGainDb: number
    volume: number
  },
): DisplayPreset | null {
  for (const rec of RECOMMENDED_PRESETS) {
    const user = configs.find((c) => c.cardSlotId === rec.id)
    if (user && configsMatchState(user, opts)) {
      return userConfigToDisplayPreset(user, rec.id)
    }
    if (opts.beatOverride != null) continue
    if (
      rec.protocolId === opts.baseProtocolId &&
      rec.mode === opts.mode &&
      rec.carrierHz === opts.carrierHz &&
      Math.abs(rec.beatHz - opts.beatHz) < 0.001
    ) {
      return { ...rec, source: 'builtin' as const, slotId: rec.id }
    }
  }
  return null
}

export function displayPresetMatchesState(
  preset: DisplayPreset,
  configs: UserSavedConfig[],
  opts: {
    baseProtocolId: string
    mode: StimulusMode
    carrierHz: number
    beatOverride: number | null
    beatHz: number
    noiseType: NoiseType
    noiseGainDb: number
    volume: number
  },
): boolean {
  if (preset.source === 'user') {
    const user = configs.find((c) => c.id === preset.userConfigId)
    return user ? configsMatchState(user, opts) : false
  }
  if (opts.beatOverride != null) return false
  return (
    preset.protocolId === opts.baseProtocolId &&
    preset.mode === opts.mode &&
    preset.carrierHz === opts.carrierHz &&
    Math.abs(preset.beatHz - opts.beatHz) < 0.001
  )
}

export function cardSlotLabel(slotId: CardSlotId): string {
  return RECOMMENDED_PRESETS.find((r) => r.id === slotId)?.title ?? slotId
}

export function createUserConfigId(): string {
  return `save-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}
