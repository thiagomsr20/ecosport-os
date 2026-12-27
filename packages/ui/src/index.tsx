import { useId } from 'react'
export function Graph({
  values,
  color = 'var(--accent)',
  large = false,
  unit = '',
}: {
  values: (number | null)[]
  color?: string
  large?: boolean
  unit?: string
}) {
  const id = useId().replaceAll(':', '')
  const points = values.filter((v) => v !== null)
  if (!points.length) return <span className="no-chart">No samples</span>
  const min = Math.min(...points),
    max = Math.max(...points),
    range = max - min || 1
  const width = large ? 800 : 220,
    height = large ? 160 : 44
  const xy = (v: number, i: number) => [
    (i * width) / Math.max(values.length - 1, 1),
    min === max ? height * 0.5 : height * 0.84 - ((v - min) * height * 0.7) / range,
  ]
  const segments: number[][][] = []
  let gap = true
  values.forEach((v, i) => {
    if (v === null) {
      gap = true
      return
    }
    if (gap) segments.push([])
    gap = false
    segments.at(-1)!.push(xy(v, i))
  })
  return (
    <div className={'graph' + (large ? ' large' : '')}>
      <svg
        viewBox={'0 0 ' + width + ' ' + height}
        preserveAspectRatio="none"
        role="img"
        aria-label={'Trend ' + min + ' to ' + max + ' ' + unit}
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={color} stopOpacity=".28" />
            <stop offset="1" stopColor={color} stopOpacity=".01" />
          </linearGradient>
        </defs>
        {large &&
          [0.15, 0.5, 0.85].map((n) => (
            <path key={n} d={'M0 ' + n * height + 'h' + width} stroke="#2b394d" strokeDasharray="5 5" />
          ))}
        {segments.map((arr, i) => {
          const path = 'M' + arr.map((a) => a.join(',')).join(' L')
          return (
            <g key={i}>
              <path
                d={path + ' L' + arr.at(-1)![0] + ',' + height + ' L' + arr[0][0] + ',' + height + 'Z'}
                fill={'url(#' + id + ')'}
              />
              <path
                d={path}
                stroke={color}
                strokeWidth={large ? 2.6 : 2}
                fill="none"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <circle cx={arr.at(-1)![0]} cy={arr.at(-1)![1]} r={large ? 4 : 2.5} fill={color} />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
