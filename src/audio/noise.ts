/** Pink noise (Voss-McCartney-ish) and brown noise generators. */

export function fillPinkNoise(out: Float32Array, seed = 1): void {
  let s = seed >>> 0 || 1
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0xffffffff * 2 - 1
  }

  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
  for (let i = 0; i < out.length; i++) {
    const white = rand()
    b0 = 0.99886 * b0 + white * 0.0555179
    b1 = 0.99332 * b1 + white * 0.0750759
    b2 = 0.96900 * b2 + white * 0.1538520
    b3 = 0.86650 * b3 + white * 0.3104856
    b4 = 0.55000 * b4 + white * 0.5329522
    b5 = -0.7616 * b5 - white * 0.0168980
    const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362
    b6 = white * 0.115926
    out[i] = pink * 0.11
  }
}

export function fillBrownNoise(out: Float32Array, seed = 1): void {
  let s = seed >>> 0 || 1
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0xffffffff * 2 - 1
  }

  let last = 0
  for (let i = 0; i < out.length; i++) {
    const white = rand()
    last = (last + 0.02 * white) / 1.02
    out[i] = last * 3.5
  }
}
