import {
  abs, buffer, cos, dt, exp, first, floor, fract, length, max, min, mod, picture, pointers, pow, px, range, shader, shapes, sin, size, sqrt, step, table, time, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const glyphs = table([
  [4467, 826],
  [30254, 449],
  [17856, 465],
  [15008, 21],
  [128, 4],
  [4096, 0],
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

const COUNT = 16
const TILE = 7.5

// where each koi would be if nobody clicked: xy position, zw heading
function swim(i: number): vec4 {
  const angle = 0.75 + (hash(i + 3.3) - 0.5) * 1.3 + (hash(i + 8.8) > 0.5 ? 3.14159 : 0)
  const speed = 16 + hash(i + 0.7) * 26
  const wide = size.x + 240
  const tall = size.y + 240
  const x = mod(hash(i + 1.1) * wide + cos(angle) * speed * time, wide) - 120
  const y = mod((i + hash(i + 5.9)) / COUNT * tall + sin(angle) * speed * time, tall) - 120
  const sway = sin(time * 0.7 + i * 2)
  return vec4(x - sin(angle) * sway * 16, y + cos(angle) * sway * 16, angle + cos(time * 0.7 + i * 2) * 0.22, speed)
}

// how far a click has pushed each koi (xy) and how fast it is still fleeing (zw)
const flee: Buffer = buffer({ size: [16, 1], filter: 'nearest', float: 16 }, (p) => {
  if (first) return vec4(0, 0, 0, 0)
  const was = flee.at(p.cell)
  let off = vec2(was.x, was.y)
  let vel = vec2(was.z, was.w)
  const home = swim(p.cell.x - 0.0)
  const here = vec2(home.x + off.x, home.y + off.y)
  for (const q of pointers) {
    const away = vec2(here - q.at)
    const d = max(length(away), 1)
    // a press throws them outward, a resting pointer only nudges
    if (q.down > 0.5 && q.age < 0.12) vel = vec2(vel + away / d * exp(-d / 260) * 5200 * dt)
    vel = vec2(vel + away / d * exp(-d / 45) * 260 * dt)
  }
  off = vec2(off + vel * dt)
  vel = vec2(vel * exp(-dt * 2.6))
  off = vec2(off * exp(-dt * 0.45))
  return vec4(off, vel)
})

// koi seen from above, drawn on one shared grid of small square tiles
const school = picture((p) => {
  const cell = vec2(floor(p.point.x / TILE), floor(p.point.y / TILE))
  const middle = vec2((cell + 0.5) * TILE)
  const inside = vec2(fract(p.point / TILE))
  const line = inside.x < 0.12 || inside.y < 0.12 ? 0.035 : 0
  let out = vec4(line * 0.7, line * 0.75, line, line)
  for (const i of range(COUNT)) {
    const home = swim(i)
    const push = flee.at(vec2(i, 0))
    const rel = vec2(middle - vec2(home.x + push.x, home.y + push.y))
    if (abs(rel.x) < 100 && abs(rel.y) < 100) {
      // turn toward the push while fleeing
      const hx = cos(home.z) * home.w + push.z
      const hy = sin(home.z) * home.w + push.w
      const hl = max(sqrt(hx * hx + hy * hy), 0.01)
      const u = (rel.x * hx + rel.y * hy) / hl / TILE
      const raw = (rel.y * hx - rel.x * hy) / hl / TILE
      const hurry = 1 + min(length(vec2(push.z, push.w)) / 90, 2)
      const v = raw - sin(time * 4.5 * hurry + u * 0.5 + i) * max(2 - u, 0) * 0.16
      const along = (u - 1) / 5.6
      const wide = 2.5 * sqrt(max(1 - along * along, 0))
      const body = abs(v) < wide && u > -4.6
      const fins = u > -0.6 && u < 1.8 && abs(v) >= wide && abs(v) < wide + 1.9 - abs(u - 0.6)
      const tail = u <= -4.2 && u > -10.5 && abs(v) < 0.6 + (-4.2 - u) * 0.42
      const eye = u > 4.2 && u < 5.4 && abs(abs(v) - 1.9) < 0.55
      if (body || fins || tail || eye) {
        const kind = mod(i, 5)
        let skin = vec3(0.9, 0.88, 0.85)
        let patch = vec3(0.75, 0.16, 0.14)
        if (kind == 1) { skin = vec3(0.86, 0.46, 0.14); patch = vec3(0.45, 0.22, 0.1) }
        if (kind == 3) { skin = vec3(0.98, 0.8, 0.18); patch = vec3(1.0, 0.9, 0.45) }
        if (kind == 4) { skin = vec3(0.9, 0.88, 0.85); patch = vec3(0.12, 0.12, 0.14) }
        const blot = hash(floor((u + 20) / 2.6) * 7 + floor((v + 9) / 2.2) * 13 + i * 31)
        let rgb = vec3(blot > 0.55 ? patch : skin)
        const pick = hash(floor(u) * 3.1 + floor(v) * 17.7 + i)
        let mark = floor(pick * 4.99)
        let fill = 0.95
        if (tail || fins) {
          rgb = vec3(0.55, 0.55, 0.6)
          mark = pick > 0.5 ? 4 : 5
          fill = 0.3
        }
                if (eye) { rgb = vec3(0.1, 0.1, 0.13); mark = 2; fill = 1 }
        if (inside.x > 0.1 && inside.y > 0.1) {
          const gx = floor((inside.x - 0.14) / 0.8 * 5)
          const gy = floor((0.95 - inside.y) / 0.82 * 6)
          let ink = 0
          if (gx >= 0 && gx < 5 && gy >= 0 && gy < 6) ink = dot5(mark, gx, gy)
          let glyph = vec3(rgb * 0.5)
          if (tail || fins) glyph = vec3(0.85, 0.85, 0.9)
          if (eye) glyph = vec3(1, 1, 1)
          const color = vec3(rgb + (glyph - rgb) * ink)
          const a = max(fill, ink * 0.8)
          out = vec4(color * a, a)
        }
      }
    }
  }
  return out
})

const bubbles = shapes(
  { count: 60, cover: 1, draw: 'points' },
  (i) => {
    const near = hash(i + 0.2)
    let at = vec2(hash(i + 6.6) * size.x + sin(time * 2 + i) * 5, mod(time * (20 + near * 35) + hash(i + 2.5) * size.y, size.y + 20) - 10)
    // a click lets out a puff of bubbles
    if (i >= 40) {
      at = vec2(-50, -50)
      for (const p of pointers) {
        if (p.down > 0.5 && p.age < 1) at = vec2(p.at + vec2((hash(i) - 0.5) * 90 * p.age + sin(time * 6 + i) * 4, p.age * (40 + near * 140)))
      }
    }
    return { at: vec2(at / size * 2 - 1), size: (7 + near * 8) / px, a: vec4(near > 0.5 ? 6 : 7, 0.3 + near * 0.3, 0, 0) }
  },
  (s) => {
    const a = dot5(s.a.x, floor(s.coord.x * 4.99), floor((1 - s.coord.y) * 5.99)) * s.a.y
    return vec4(0.7 * a, 0.88 * a, a, a)
  },
)

export default shader({ fps: 30, passes: [flee, school, bubbles] })
