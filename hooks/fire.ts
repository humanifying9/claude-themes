import {
  abs, clamp, exp, floor, fract, length, max, min, mix, mod, picture, pointers, pow, px, shader, shapes, sin, size, step, smoothstep, table, time, vec2, vec3, vec4,
} from 'claude-code/shader'

const glyphs = table([
  [0, 128],
  [128, 128],
  [14336, 448],
  [14464, 4],
  [15012, 149],
  [11242, 351],
  [4467, 826],
  [30254, 449],
])

function dot5(index: number, x: number, y: number): number {
  const row = glyphs.at(floor(index + 0.5))
  const half = y < 3 ? row.x : row.y
  const bit = mod(y, 3) * 5 + x
  return step(0.5, mod(floor((half + 0.5) / pow(2, bit)), 2))
}

function hash(n: number): number {
  return fract(sin(n * 91.345) * 43758.5453)
}

function noise(p: vec2): number {
  const i = vec2(floor(p))
  const f = vec2(fract(p))
  const u = vec2(f * f * (3 - 2 * f))
  const n = i.x + i.y * 57
  return mix(mix(hash(n), hash(n + 1), u.x), mix(hash(n + 57), hash(n + 58), u.x), u.y)
}

function heat(t: number): vec3 {
  const red = vec3(0.55, 0.08, 0.02)
  const orange = vec3(1.0, 0.45, 0.05)
  const gold = vec3(1.0, 0.85, 0.35)
  const low = vec3(mix(red, orange, clamp(t * 2, 0, 1)))
  return vec3(mix(low, gold, clamp(t * 2 - 1, 0, 1)))
}

// art units are those of the still picture: 1600 by 1000, centered, pinned to the bottom
const flames = picture((p) => {
  const s = max(size.x / 1600, size.y / 1000)
  const art = vec2((p.point.x - (size.x - 1600 * s) / 2) / s, 1000 - p.point.y / s)
  const cell = vec2(floor(art.x / 9), floor(art.y / 13))
  const mid = vec2((cell.x + 0.5) * 9, (cell.y + 0.5) * 13)
  let boost = 0
  for (const q of pointers) {
    boost += exp(-length(vec2(q.at - p.point)) / 90) * (0.25 + q.down * exp(-q.age * 2))
  }
  const up = (850 - mid.y) / 250
  const across = (mid.x - 1232) / 135
  const n = noise(vec2(cell.x * 0.32, cell.y * 0.3 + time * 3.2)) * 0.65 + noise(vec2(cell.x * 0.8, cell.y * 0.7 + time * 6)) * 0.35
  const tongue = noise(vec2(cell.x * 0.22 + time * 0.6, time * 1.3))
  let f = 1 - up / (0.55 + tongue * 0.65) - across * across + (n - 0.5) * 1.15 + boost * 0.5
  f = clamp(f, 0, 1) * smoothstep(-0.12, 0.02, up)
  const glow = exp(-length(vec2((art.x - 1232) / 300, (art.y - 820) / 220)) * 2.2) * (0.1 + 0.025 * sin(time * 9) + 0.02 * sin(time * 23))
  let lit = 0
  if (f > 0.08) {
    const gx = floor(fract(art.x / 9) * 5)
    const gy = floor(fract(art.y / 13) * 6)
    lit = dot5(min(f * 8, 7), gx, gy)
  }
  const a = lit * min(0.35 + f, 1) * 0.85
  const rgb = vec3(heat(f) * a + vec3(1.0, 0.42, 0.1) * glow)
  return vec4(rgb, min(a + glow, 1))
})

const embers = shapes(
  { count: 90, cover: 1, draw: 'points', blend: 'add' },
  (i) => {
    const s = max(size.x / 1600, size.y / 1000)
    const life = fract(time * (0.12 + hash(i) * 0.22) + hash(i + 2.2))
    const x = 1232 + (hash(i + 4.4) - 0.5) * 230 + sin(time * 1.7 + i) * 30 * life
    const y = 835 - life * (180 + hash(i + 7.7) * 260)
    let at = vec2((size.x - 1600 * s) / 2 + x * s, (1000 - y) * s)
    let glow = 1 - life
    // the last thirty follow a click as sparks
    if (i >= 60) {
      glow = 0
      for (const q of pointers) {
        if (q.down > 0.5 && q.age < 1) {
          const angle = hash(i + 9.9) * 6.283
          const reach = q.age * (60 + hash(i + 3.1) * 130)
          at = vec2(q.at + vec2(sin(angle), sin(angle + 1.5708)) * reach - vec2(0, q.age * q.age * 90))
          glow = 1 - q.age
        }
      }
    }
    return { at: vec2(at / size * 2 - 1), size: (2 + hash(i + 8.8) * 4) / px, a: vec4(glow, 0, 0, 0) }
  },
  (s) => {
    const d = abs(s.coord.x - 0.5) + abs(s.coord.y - 0.5)
    const a = s.a.x * smoothstep(0.5, 0.15, d)
    return vec4(a, 0.55 * a, 0.12 * a, a)
  },
)

export default shader({ fps: 30, passes: [flames, embers] })
