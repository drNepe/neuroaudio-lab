/**
 * Pointer-driven specular + halo en .crystal-btn-shell (detrás del botón).
 */
export function attachLiquidGlass(root: ParentNode = document): () => void {
  const cleanups: Array<() => void> = []

  const bindShell = (shell: HTMLElement) => {
    if (shell.dataset.liquidBound === '1') return
    const btn = shell.querySelector('button.crystal-btn')
    if (!(btn instanceof HTMLButtonElement)) return

    shell.dataset.liquidBound = '1'
    shell.style.setProperty('--lx', '38%')
    shell.style.setProperty('--ly', '22%')
    shell.style.setProperty('--glow', '0')

    const onMove = (e: PointerEvent) => {
      if (btn.disabled) return
      const r = shell.getBoundingClientRect()
      if (r.width < 1 || r.height < 1) return
      const x = ((e.clientX - r.left) / r.width) * 100
      const y = ((e.clientY - r.top) / r.height) * 100
      shell.style.setProperty('--lx', `${x.toFixed(1)}%`)
      shell.style.setProperty('--ly', `${y.toFixed(1)}%`)
    }

    const onEnter = () => {
      if (!btn.disabled) shell.style.setProperty('--glow', '1')
    }

    const onLeave = () => {
      shell.style.setProperty('--glow', '0')
      shell.style.setProperty('--lx', '38%')
      shell.style.setProperty('--ly', '22%')
    }

    btn.addEventListener('pointermove', onMove)
    btn.addEventListener('pointerenter', onEnter)
    btn.addEventListener('pointerleave', onLeave)
    cleanups.push(() => {
      btn.removeEventListener('pointermove', onMove)
      btn.removeEventListener('pointerenter', onEnter)
      btn.removeEventListener('pointerleave', onLeave)
      delete shell.dataset.liquidBound
    })
  }

  const scan = () => {
    root.querySelectorAll<HTMLElement>('.crystal-btn-shell').forEach(bindShell)
  }
  scan()

  const mo = new MutationObserver(scan)
  const observeTarget =
    root instanceof Document ? root.body : (root as Element)
  mo.observe(observeTarget, { childList: true, subtree: true })
  cleanups.push(() => mo.disconnect())

  return () => {
    for (const c of cleanups) c()
  }
}
