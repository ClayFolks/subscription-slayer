/* Copyright (c) 2026 Farbod Yekta */
import { useEffect, useState } from 'react'

export function NumberField({
  label,
  value,
  onChange,
  prefix,
  max,
  testId,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  prefix?: string
  max: number
  testId?: string
}) {
  const [text, setText] = useState(String(value))
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) setText(String(value))
  }, [focused, value])

  return (
    <label className="field">
      <span>{label}</span>
      <span className="affix">
        {prefix ? <span aria-hidden="true">{prefix}</span> : null}
        <input
          inputMode="decimal"
          data-testid={testId}
          value={text}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false)
            setText(String(value))
          }}
          onChange={(event) => {
            const next = event.target.value
            setText(next)
            if (next.trim() === '') return
            const parsed = Number(next)
            if (Number.isFinite(parsed) && parsed >= 0 && parsed <= max) onChange(parsed)
          }}
        />
      </span>
    </label>
  )
}
