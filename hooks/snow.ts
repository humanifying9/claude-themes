import {
  abs, coord, dot, exp, floor, fract, length, max, mod, picture, pointers, pow, step, px, shader, shapes, sin, size, smoothstep, table, time, vec2, vec4,
} from 'claude-code/shader'

const glyphs = table([
  [4096, 0],
  [14464, 4],
  [10368, 4],
  [15012, 149],
  [28117, 686],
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

const flakes = shapes(
  { count: 100, cover: 1, draw: 'points' },
  (i) => {
    const near = hash(i + 0.3)
    const speed = 22 + near * 48
    const y = size.y - mod(time * speed + hash(i + 1.7) * size.y, size.y + 20) + 10
    const x = mod(hash(i + 5.1) * size.x + sin(time * (0.4 + near) + i) * (10 + near * 22), size.x)
    let at = vec2(x, y)
    // flakes swirl away from the pointer, and a click bursts them
    for (const p of pointers) {
      const away = vec2(at - p.at)
      const d = max(length(away), 1)
      let push = exp(-d / 70) * 60
      if (p.down > 0.5) push += exp(-abs(d - p.age * 420) / 30) * 70 * exp(-p.age * 2)
      at = vec2(at + away / d * push)
    }
    const points = 5 + near * 6
    return { at: vec2(at / size * 2 - 1), size: points / px, a: vec4(floor(near * 4.99), 0.35 + near * 0.55, 0, 0) }
  },
  (s) => {
    const cx = floor((s.coord.x * 5))
    const cy = floor(((1 - s.coord.y) * 6))
    const on = dot5(s.a.x, cx, cy)
    const a = on * s.a.y
    return vec4(0.88 * a, 0.93 * a, a, a)
  },
)

const clear = picture(() => vec4(0, 0, 0, 0))

export default shader({ fps: 30, passes: [clear, flakes] })
