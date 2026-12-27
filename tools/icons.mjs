import { PNG } from 'pngjs'
import { writeFileSync } from 'node:fs'
for (const n of [192, 512]) {
  const p = new PNG({ width: n, height: n })
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) * 48) / n,
      y = (Math.floor(i / n) * 48) / n
    const blue = [
      [14, 10, 43],
      [8, 21, 35],
      [8, 32, 29],
    ].some(
      ([a, b, c]) => y >= b && y <= b + 7 && x >= a - ((y - b) * 5) / 7 && x <= c - ((y - b) * 5) / 7,
    )
    p.data.set(blue ? [83, 188, 255, 255] : [11, 23, 43, 255], 4 * i)
  }
  writeFileSync('apps/dashboard/public/icon-' + n + '.png', PNG.sync.write(p))
}
