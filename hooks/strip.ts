// the animated strip the terminal draws above the message box
export type Run = [text: string, color: string]

const hash = (n: number) => {
  const v = Math.sin(n * 91.345) * 43758.5453
  return v - Math.floor(v)
}
const wrap = (n: number, m: number) => ((n % m) + m) % m

export function frame(name: string, tick: number, width: number, height: number): Run[][] {
  const grid: Run[][] = Array.from({ length: height }, () => Array.from({ length: width }, (): Run => [' ', '#ffffff']))
  const put = (x: number, y: number, text: string, color: string) => {
    const row = grid[Math.floor(y)]
    if (!row) return
    for (let i = 0; i < text.length; i++) {
      const at = Math.floor(x) + i
      if (text[i] !== ' ' && at >= 0 && at < width) row[at] = [text[i]!, color]
    }
  }
  const floor = height - 1

  if (name === 'fire') {
    const ramp = ".:-=+*#%@"
    const mid = width / 2
    for (let x = 0; x < width; x++) {
      const near = 1 - Math.abs(x - mid) / 16
      if (near <= 0) continue
      for (let up = 0; up < floor; up++) {
        const heat = near * 1.25 - up / floor + (hash(x * 7 + up * 13 + tick * 3) - 0.5) * 0.55
        if (heat > 0.1) {
          const color = heat > 0.75 ? '#ffd35c' : heat > 0.4 ? '#ff8a1f' : '#c8381c'
          put(x, floor - 1 - up, ramp[Math.min(8, Math.floor(heat * 9))]!, color)
        }
      }
    }
    put(mid - 12, floor, '(@)==~==~==~==~==~==~(@)', '#a5683c')
  } else if (name === 'fish') {
    const colors = ['#ff9b3d', '#ffd23c', '#e8e4de', '#d9534f', '#ff9b3d']
    for (let i = 0; i < Math.max(4, width / 18); i++) {
      const dir = hash(i + 3) > 0.5 ? 1 : -1
      const run = wrap(hash(i) * (width + 20) + tick * (0.35 + hash(i + 7) * 0.5), width + 20) - 10
      const x = dir > 0 ? run : width - run
      const tail = (tick + i * 3) % 6 < 3
      const body = dir > 0 ? (tail ? "><(((o>" : "}<(((o>") : tail ? "<o)))><" : "<o)))>{"
      put(x, wrap(i * 2 + 1, height) , body, colors[i % colors.length]!)
    }
    for (let i = 0; i < width / 12; i++) {
      put(hash(i + 40) * width, wrap(floor - tick * 0.3 - hash(i + 41) * height, height), i % 2 ? 'o' : '.', '#7fc4ff')
    }
  } else if (name === 'rain') {
    for (let i = 0; i < width / 4; i++) {
      put(hash(i + 5) * width, wrap(tick * 0.7 + hash(i + 6) * height, height), '|', '#6a6a6a')
    }
    for (let x = 0, n = 0; x < width; n++) {
      const w = 7 + Math.floor(hash(n + 11) * 6)
      const top = 1 + Math.floor(hash(n + 12) * 2)
      put(x + 1, top - 1, '_'.repeat(w - 2), '#8a8a8a')
      for (let y = top; y < floor; y++) {
        put(x, y, '|' + ' '.repeat(w - 2) + '|', '#8a8a8a')
        for (let c = 2; c < w - 2; c += 3) {
          const lit = hash(x + c * 3 + y * 17 + Math.floor(tick / 40)) > 0.85
          put(x + c, y, '[]', lit ? '#ffd23c' : '#4a4a4a')
        }
      }
      x += w + 1
    }
    put(0, floor, '_'.repeat(width), '#555555')
    const car = wrap(tick * 0.8, width + 40) - 12
    put(car, floor, "o-[##]-o", '#e8e8e8')
    put(car + 8, floor, '===', '#ffd23c')
  } else if (name === 'space') {
    for (let i = 0; i < width / 3; i++) {
      const on = Math.sin(tick * 0.12 + i) > -0.4
      put(hash(i + 20) * width, hash(i + 21) * height, on ? (i % 9 ? '.' : '+') : ' ', '#c8c8c8')
    }
    const planet = width - 18
    ;["    .-~~-.", "  /::::....\\", "=(==::::..==)=", "  \\::::::./", "    `-..-'"].forEach((line, y) => put(planet, y, line, '#e0e0e0'))
    const comet = wrap(tick * 1.2, width * 2)
    put(comet, 1, '- - -=*', '#ffffff')
  } else {
    for (let x = 3; x < width; x += 11 + Math.floor(hash(x) * 9)) {
      ;['  *  ', ' /^\\ ', '/^^^\\', ' |#| '].forEach((line, y) => put(x, height - 4 + y, line, y === 3 ? '#8a6a55' : '#4f9c78'))
    }
    put(0, floor, ''.padEnd(width, '_ '), '#7f93c2')
    for (let i = 0; i < width / 4; i++) {
      const x = wrap(hash(i + 60) * width + Math.sin(tick * 0.08 + i) * 2, width)
      put(x, wrap(tick * (0.12 + hash(i + 61) * 0.18) + hash(i + 62) * height, height), i % 3 ? '.' : '\u00b7', '#eef4ff')
    }
  }

  // join neighbors of one color so each row is a few runs
  return grid.map(row =>
    row.reduce<Run[]>((runs, [ch, color]) => {
      const last = runs[runs.length - 1]
      if (last && (ch === ' ' || last[1] === color)) last[0] += ch
      else runs.push([ch, color])
      return runs
    }, []),
  )
}
