/* Copyright (c) 2026 Farbod Yekta */

export function Donut({
  slices,
  label,
}: {
  slices: { label: string; value: number; color: string }[]
  label: string
}) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0)
  const radius = 42
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <svg className="donut" viewBox="0 0 120 120" role="img" aria-label={label}>
      <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--track)" strokeWidth="14" />
      {total > 0
        ? slices.map((slice) => {
            const length = (slice.value / total) * circumference
            const dash = `${length} ${circumference - length}`
            const circle = (
              <circle
                key={slice.label}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth="14"
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                transform="rotate(-90 60 60)"
              />
            )
            offset += length
            return circle
          })
        : null}
    </svg>
  )
}
