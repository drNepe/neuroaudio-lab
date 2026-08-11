import { useEffect, useMemo, useRef, useState } from 'react'
import {
  GUIDE_ROTATE_MS,
  getGuideTips,
  type GuideContext,
  type GuidePhase,
} from './transportGuides'

type Props = {
  phase: GuidePhase
  ctx: GuideContext
  /** Prioridad: error / mensaje único (no rota). */
  alert?: string | null
}

type Spark = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  bright: number
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function GuideLaserTimer({ durationMs, runKey }: { durationMs: number; runKey: string }) {
  const wrapRef = useRef<HTMLSpanElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (prefersReducedMotion()) {
      const paintStatic = () => {
        const w = wrap.clientWidth
        const h = 28
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        canvas.width = Math.max(1, Math.floor(w * dpr))
        canvas.height = Math.floor(h * dpr)
        canvas.style.width = `${w}px`
        canvas.style.height = `${h}px`
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, w, h)
        ctx.fillStyle = 'rgba(57, 255, 20, 0.45)'
        ctx.fillRect(0, h - 2, w * 0.35, 2)
      }
      paintStatic()
      return
    }

    let raf = 0
    let start = performance.now()
    let last = start
    let spawnAcc = 0
    const sparks: Spark[] = []
    let w = 0
    let h = 28

    const resize = () => {
      w = wrap.clientWidth
      h = 28
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.floor(w * dpr))
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const ro = new ResizeObserver(resize)
    ro.observe(wrap)

    const spawnBurst = (tipX: number, tipY: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.15
        const speed = 18 + Math.random() * 55
        const maxLife = 0.18 + Math.random() * 0.38
        sparks.push({
          x: tipX + (Math.random() - 0.5) * 3,
          y: tipY + (Math.random() - 0.5) * 2,
          vx: Math.cos(angle) * speed * (0.65 + Math.random() * 0.7),
          vy: Math.sin(angle) * speed,
          life: maxLife,
          maxLife,
          size: 0.9 + Math.random() * 2.2,
          bright: 0.55 + Math.random() * 0.45,
        })
      }
    }

    const spawnTrail = (tipX: number, tipY: number) => {
      if (tipX < 8) return
      const along = Math.random() * tipX
      const maxLife = 0.2 + Math.random() * 0.35
      sparks.push({
        x: along,
        y: tipY + (Math.random() - 0.5) * 1.5,
        vx: (Math.random() - 0.5) * 22,
        vy: -(12 + Math.random() * 40),
        life: maxLife,
        maxLife,
        size: 0.7 + Math.random() * 1.6,
        bright: 0.4 + Math.random() * 0.5,
      })
    }

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const elapsed = now - start
      const progress = Math.min(1, elapsed / durationMs)
      const tipY = h - 1.5
      const tipX = progress * w

      // spawn rate scales with advance; tips of laser burst more
      spawnAcc += dt
      const rate = 0.028 + progress * 0.012
      while (spawnAcc >= rate) {
        spawnAcc -= rate
        const n = Math.random() < 0.45 ? 2 : 1
        spawnBurst(tipX, tipY, n)
        if (Math.random() < 0.55) spawnTrail(tipX, tipY)
        if (Math.random() < 0.2) spawnBurst(tipX, tipY, 1 + Math.floor(Math.random() * 3))
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]!
        s.life -= dt
        if (s.life <= 0) {
          sparks.splice(i, 1)
          continue
        }
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.vy += 55 * dt // gravity-ish pull down after loft
        s.vx *= 0.985
        s.vy *= 0.99
      }

      ctx.clearRect(0, 0, w, h)

      // track base
      ctx.fillStyle = 'rgba(0, 255, 140, 0.12)'
      ctx.fillRect(0, h - 2, w, 1)

      // laser body
      if (tipX > 0.5) {
        const grad = ctx.createLinearGradient(0, tipY, tipX, tipY)
        grad.addColorStop(0, 'rgba(0, 255, 100, 0.15)')
        grad.addColorStop(0.45, 'rgba(57, 255, 20, 0.85)')
        grad.addColorStop(0.85, 'rgba(180, 255, 140, 0.95)')
        grad.addColorStop(1, 'rgba(255, 255, 255, 0.95)')
        ctx.strokeStyle = grad
        ctx.lineWidth = 2
        ctx.lineCap = 'round'
        ctx.shadowColor = 'rgba(57, 255, 20, 0.85)'
        ctx.shadowBlur = 10
        ctx.beginPath()
        ctx.moveTo(0, tipY)
        ctx.lineTo(tipX, tipY)
        ctx.stroke()
        ctx.shadowBlur = 0
      }

      // soft tip glow (diffuse)
      if (tipX > 1) {
        const g = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, 9)
        g.addColorStop(0, 'rgba(255, 255, 255, 0.55)')
        g.addColorStop(0.35, 'rgba(180, 255, 120, 0.28)')
        g.addColorStop(0.7, 'rgba(57, 255, 20, 0.12)')
        g.addColorStop(1, 'rgba(57, 255, 20, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(tipX, tipY, 9, 0, Math.PI * 2)
        ctx.fill()
      }

      // sparks as free particles (not stretched sprites)
      for (const s of sparks) {
        const t = s.life / s.maxLife
        const alpha = Math.min(1, t * 1.4) * s.bright
        const r = s.size * (0.55 + t * 0.55)
        ctx.beginPath()
        ctx.fillStyle = `rgba(248, 255, 230, ${alpha})`
        ctx.shadowColor = `rgba(57, 255, 20, ${alpha})`
        ctx.shadowBlur = 6 + r * 2
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2)
        ctx.fill()
        // hot core
        ctx.shadowBlur = 0
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.85})`
        ctx.beginPath()
        ctx.arc(s.x, s.y, Math.max(0.4, r * 0.35), 0, Math.PI * 2)
        ctx.fill()
      }

      if (progress < 1) raf = requestAnimationFrame(frame)
      else {
        // keep residual sparks dying out
        if (sparks.length > 0) raf = requestAnimationFrame(frame)
      }
    }

    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [durationMs, runKey])

  return (
    <span ref={wrapRef} className="status-guide__timer" aria-hidden>
      <canvas ref={canvasRef} className="status-guide__fx" />
    </span>
  )
}

export function StatusGuide({ phase, ctx, alert }: Props) {
  // volumePct NO entra en la firma: cada tick del slider reiniciaba rotación / laser
  const tips = useMemo(
    () => getGuideTips(phase, ctx),
    [phase, ctx.mode, ctx.needsHeadphones, ctx.carrierHz, ctx.beatHz],
  )
  const [idx, setIdx] = useState(0)
  const [cycle, setCycle] = useState(0)

  useEffect(() => {
    setIdx(0)
    setCycle((n) => n + 1)
  }, [phase])

  useEffect(() => {
    if (alert || tips.length <= 1) return
    const id = window.setInterval(() => {
      setIdx((i) => (i + 1) % tips.length)
    }, GUIDE_ROTATE_MS)
    return () => window.clearInterval(id)
  }, [alert, tips, phase, cycle])

  const isAlert = Boolean(alert)
  const message = isAlert ? alert! : (tips[idx % tips.length] ?? tips[0] ?? '')
  const total = isAlert ? 1 : tips.length
  const step = isAlert ? 1 : (idx % Math.max(total, 1)) + 1
  const showTimer = !isAlert && total > 1
  const timerKey = `${phase}-${cycle}-${step}`

  return (
    <div
      className={[
        'status-guide',
        'msg-slot',
        'msg-slot--toast',
        'is-visible',
        isAlert && 'is-alert',
        phase === 'play' || phase === 'session' ? 'is-live' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      role="status"
      aria-live="polite"
    >
      <span className="status-guide__badge" aria-hidden>
        <span className="status-guide__icon">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.35" />
            <path
              d="M8 4.6v4.1"
              stroke="currentColor"
              strokeWidth="1.45"
              strokeLinecap="round"
            />
            <circle cx="8" cy="11.1" r="0.85" fill="currentColor" />
          </svg>
        </span>
        <span className="status-guide__label">{isAlert ? 'Aviso' : 'Guía'}</span>
      </span>
      <p key={`msg-${timerKey}`} className="status-guide__msg">
        {message}
      </p>
      {!isAlert && total > 1 ? (
        <span className="status-guide__meta" aria-hidden>
          {step}/{total}
        </span>
      ) : null}
      {showTimer ? (
        <GuideLaserTimer key={timerKey} durationMs={GUIDE_ROTATE_MS} runKey={timerKey} />
      ) : null}
    </div>
  )
}
