import {
  abs, buffer, coord, dt, exp, first, floor, fract, length, max, min, mod, picture, pointers, pow, px, range, shader, shapes, sin, size, smoothstep, step, table, time, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const glyphs = table([
  [0, 0],
  [4228, 132],
  [128, 4],
  [17408, 10],
  [2126, 14402],
  [8462, 14600],
  [0, 31744],
  [4368, 34],
  [4161, 520],
  [4228, 4228],
  [4232, 260],
  [4226, 68],
  [17856, 465],
  [31744, 0],
  [8322, 68],
  [992, 31],
  [28654, 479],
  [11242, 351],
])
const buildings = table([
  [0, 16, 63],
  [19, 20, 56],
  [41, 21, 70],
  [64, 26, 60],
  [93, 22, 69],
  [116, 14, 65],
  [133, 20, 74],
  [154, 26, 52],
  [181, 25, 75],
  [208, 25, 52],
  [235, 23, 62],
  [259, 19, 59],
  [281, 15, 56],
  [298, 14, 72],
  [315, 27, 74],
])
const rods = table([
  [387, 481, 531],
  [837, 409, 459],
  [1342, 454, 522],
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

// which cells of the still picture hold a window: 1 left bracket, 0.5 right
const map = buffer({ size: [330, 112], filter: 'nearest', once: true }, (p) => {
  const c = p.cell.x
  const r = p.cell.y
  let kind = 0
  for (const i of range(15)) {
    const b = buildings.at(i)
    const along = c - b.x
    if (along > 1 && along < b.y - 2 && r > b.z && r < 90 && abs(mod(r - b.z + 0.5, 3) - 1.5) < 0.4) {
      const slot = mod(along + 0.5, 5)
      if (abs(slot - 2.5) < 0.4) kind = 1
      if (abs(slot - 3.5) < 0.4) kind = 0.5
    }
  }
  return vec4(kind, 0, 0, 1)
})

// x: time left on a clicked window, y: whether the press is still held
const lit: Buffer = buffer({ size: [330, 112], filter: 'nearest', float: 16 }, (p) => {
  if (first) return vec4(0, 0, 0, 1)
  const was = lit.at(p.cell)
  let left = max(was.x - dt / 14, 0)
  let held = 0
  if (map.at(p.cell).x > 0.75) {
    const s = max(size.x / 1600, size.y / 1000)
    const center = vec2((size.x - 1600 * s) / 2 + (p.cell.x + 1) * 5 * s, (1000 - p.cell.y * 9 - 4.5) * s)
    for (const q of pointers) {
      const off = vec2((q.at - center) / s)
      if (q.down > 0.5 && q.age < 0.4 && abs(off.x) <= 12.5 && abs(off.y) <= 13.5) held = 1
    }
  }
  if (held > 0.5 && was.y < 0.5) left = was.x > 0 ? 0 : 1
  return vec4(left, held, 0, 1)
})

function windows(point: vec2): vec4 {
  const s = max(size.x / 1600, size.y / 1000)
  const art = vec2((point.x - (size.x - 1600 * s) / 2) / s, 1000 - point.y / s)
  const cell = vec2(floor(art.x / 5), floor(art.y / 9))
  const kind = map.at(cell).x
  if (kind < 0.25) return vec4(0, 0, 0, 0)
  const key = kind > 0.75 ? cell : vec2(cell.x - 1, cell.y)
  const n = key.x + key.y * 57
  // a clicked window is a solid pane that flashes, then goes out after about fourteen seconds
  const t = lit.at(key).x
  if (t > 0) {
    const beat = max(sin(time * 2.1 + hash(n) * 6.283), 0)
    const pane = min(t * 5, 1) * (0.8 + 0.2 * beat * beat * beat * beat)
    return vec4(vec3(1.0, 0.82, 0.15) * pane, pane)
  }
  // some windows come on by themselves for a few seconds, each on its own clock
  let bright = 0
  if (hash(n + 3.7) > 0.92) {
    const wave = sin(time * (0.1 + hash(n + 1.3) * 0.12) + hash(n + 9.1) * 6.283)
    bright = max(wave - 0.6, 0) * 2.3
  }
  if (bright <= 0) return vec4(0, 0, 0, 0)
  const ink = dot5(kind > 0.75 ? 4 : 5, floor(fract(art.x / 5) * 5), floor(fract(art.y / 9) * 6))
  const a = max(ink, 0.4) * min(bright, 1)
  return vec4(vec3(1.0, 0.82, 0.2) * a, a)
}

// a solid car of characters drives past every 18 seconds, headlights on
function traffic(point: vec2): vec4 {
  const s = max(size.x / 1600, size.y / 1000)
  const art = vec2((point.x - (size.x - 1600 * s) / 2) / s, 1000 - point.y / s)
  const from = (size.x - 1600 * s) / -2 / s - 240
  const x0 = from + fract(time / 18 + 0.2) * 1.5 * (size.x / s + 450)
  const local = vec2(art.x - x0, art.y - 836)
  if (local.x >= 0 && local.x < 143 && local.y >= 0 && local.y < 52) {
    const c = vec2((floor(local.x / 5) + 0.5) * 5 / 0.65, (floor(local.y / 8) + 0.5) * 8 / 0.65)
    const back = length(vec2(c.x - 52, c.y - 64))
    const nose = length(vec2(c.x - 168, c.y - 64))
    const wheel = min(back, nose)
    const roofLeft = 40 + (38 - c.y) * 0.9
    const roofRight = 172 - (38 - c.y) * 1.3
    const roof = c.y > 8 && c.y < 40 && c.x > roofLeft && c.x < roofRight
    const body = c.y >= 36 && c.y < 66 && c.x > 4 && c.x < 216 && wheel > 21
    let glyph = -1
    let color = vec3(0, 0, 0)
    if (body) {
      glyph = c.y < 44 ? 15 : 17
      color = vec3(0.82, 0.82, 0.84)
    }
    if (roof) {
      glyph = 17
      color = vec3(0.82, 0.82, 0.84)
      if (c.y > 16 && c.x > roofLeft + 9 && c.x < roofRight - 9 && abs(c.x - 108) > 5) {
        glyph = 2
        color = vec3(1.0, 0.9, 0.55)
      }
    }
    if (body && c.y > 40 && c.y < 56 && c.x > 201) {
      glyph = 16
      color = vec3(1.0, 0.85, 0.25)
    }
    if (body && c.y > 40 && c.y < 56 && c.x < 19) {
      glyph = 16
      color = vec3(1.0, 0.15, 0.1)
    }
    if (wheel < 17) {
      glyph = wheel < 7 ? 12 : 16
      color = wheel < 7 ? vec3(1, 1, 1) : vec3(0.5, 0.5, 0.52)
    }
    if (glyph > 0) {
      const ink = dot5(glyph, floor(fract(local.x / 5) * 5), floor(fract(local.y / 8) * 6))
      return vec4(color * max(ink, 0.3), 1)
    }
  }
  const ahead = art.x - x0 - 139
  const spread = abs(art.y - 867 - ahead * 0.06)
  if (ahead > 0 && ahead < 300 && spread < 6 + ahead * 0.17) {
    const beam = (1 - ahead / 300) * (1 - spread / (6 + ahead * 0.17)) * 0.85
    return vec4(vec3(1.0, 0.86, 0.35) * beam, beam)
  }
  return vec4(0, 0, 0, 0)
}

// the rods on the rooftops blink red, about once every two and a half seconds
function beacons(point: vec2): vec4 {
  const s = max(size.x / 1600, size.y / 1000)
  const art = vec2((point.x - (size.x - 1600 * s) / 2) / s, 1000 - point.y / s)
  let red = 0
  for (const i of range(3)) {
    const r = rods.at(i)
    const on = smoothstep(0.55, 0.95, sin(time * 2.5 + i * 1.9))
    const d = length(vec2(art.x - r.x, art.y - r.y))
    const lamp = smoothstep(6, 4, d) + exp(-d / 7) * 0.5
    red = max(red, lamp * on)
  }
  red = min(red, 1)
  return vec4(red, red * 0.36, red * 0.3, red)
}

const street = picture((p) => {
  const back = windows(p.point)
  const top = beacons(p.point)
  const car = traffic(p.point)
  let ring = 0
  for (const q of pointers) {
    if (q.down > 0.5 && q.age < 0.7) ring += exp(-abs(length(vec2(q.at - p.point)) - 8 - q.age * 40) / 2) * (1 - q.age / 0.7)
  }
  ring = min(ring, 1)
  const click = vec4(vec3(1.0, 0.82, 0.2) * ring, ring)
  const under = vec4(top + back * (1 - top.a))
  const scene3 = vec4(car + under * (1 - car.a))
  return vec4(click + scene3 * (1 - click.a))
})

const drops = shapes(
  { count: 340, cover: 1, draw: 'points' },
  (i) => {
    const near = hash(i + 0.4)
    const fall = mod(time * (110 + near * 100) + hash(i + 1.9) * size.y, size.y + 40)
    let at = vec2(mod(hash(i + 7.3) * size.x - fall * 0.12, size.x), size.y + 20 - fall)
    // the pointer works like an umbrella
    for (const p of pointers) {
      const away = vec2(at - p.at)
      const d = max(length(away), 1)
      at = vec2(at + away / d * exp(-d / 60) * 55)
    }
    return { at: vec2(at / size * 2 - 1), size: (4 + near * 4) / px, a: vec4(near > 0.4 ? 0 : 1, 0.2 + near * 0.35, 0, 0) }
  },
  (s) => {
    const a = dot5(s.a.x, floor(s.coord.x * 4.99), floor((1 - s.coord.y) * 5.99)) * s.a.y
    return vec4(a, a, a, a)
  },
)

const splashes = shapes(
  { count: 40, cover: 1, draw: 'points' },
  (i) => {
    const t = time * 1.1 + hash(i + 8.1) * 7
    const round = floor(t)
    const at = vec2(hash(i + round * 1.7) * size.x, hash(i * 3 + round) * size.y * 0.12 + 6)
    return { at: vec2(at / size * 2 - 1), size: (4 + fract(t) * 5) / px, a: vec4(2, (1 - fract(t)) * 0.5, 0, 0) }
  },
  (s) => {
    const a = dot5(s.a.x, floor(s.coord.x * 4.99), floor((1 - s.coord.y) * 5.99)) * s.a.y
    return vec4(a, a, a, a)
  },
)


export default shader({ fps: 30, passes: [map, lit, street, drops, splashes] })
