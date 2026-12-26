import {
  coord, exp, floor, fract, length, max, mod, picture, pointers, pow, px, shader, shapes, sin, size, smoothstep, step, table, time, vec2, vec4,
} from 'claude-code/shader'

const glyphs = table([
  [4096, 0],
  [14464, 4],
  [15012, 149],
  [31744, 0],
])

function hash(n: number): number {
  return fract(sin(n * 91.345) * 43758.5453)
}

function dot5(index: number, x: number, y: number): number {
  const row = glyphs.at(floor(index + 0.5))
  const half = y < 3 ? row.x : row.y
  const bit = mod(y, 3) * 5 + x
  return step(0.5, mod(floor((half + 0.5) / pow(2, bit)), 2))
}
const clear = picture(() => vec4(0, 0, 0, 0))

const stars = shapes(
  { count: 170, cover: 1, draw: 'points' },
  (i) => {
    const near = hash(i + 0.9)
    let at = vec2(mod(hash(i + 2.1) * size.x, size.x), hash(i + 4.7) * size.y)
    // stars bend around the pointer like a gravity well
    for (const p of pointers) {
      const away = vec2(at - p.at)
      const d = max(length(away), 1)
      const swirl = exp(-d / 110) * (55 + p.down * exp(-p.age) * 90)
      at = vec2(at + vec2(-away.y, away.x) / d * swirl)
    }
    const twinkle = 0.65 + 0.35 * sin(time * (0.6 + near * 2) + i)
    return { at: vec2(at / size * 2 - 1), size: (5 + near * 3) / px, a: vec4(0, (0.25 + near * 0.55) * twinkle, 0, 0) }
  },
  (s) => {
    const a = dot5(s.a.x, floor(s.coord.x * 4.99), floor((1 - s.coord.y) * 5.99)) * s.a.y
    return vec4(a, a, a, a)
  },
)

const comet = shapes(
  { count: 24, cover: 1, draw: 'points' },
  (i) => {
    const t = fract(time / 9)
    const round = floor(time / 9)
    const head = vec2(size.x * (0.2 + hash(round) * 0.6) + t * 900, size.y * (0.95 - hash(round + 3) * 0.3) - t * 380)
    const at = vec2(head - vec2(9, -3.8) * i)
    return { at: vec2(at / size * 2 - 1), size: 10 / px, a: vec4(i == 0 ? 2 : 3, (1 - i / 24) * smoothstep(0.45, 0.25, t), 0, 0) }
  },
  (s) => {
    const a = dot5(s.a.x, floor(s.coord.x * 4.99), floor((1 - s.coord.y) * 5.99)) * s.a.y
    return vec4(a, a, a, a)
  },
)

export default shader({ fps: 30, passes: [clear, stars, comet] })
