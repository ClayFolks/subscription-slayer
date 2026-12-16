/* Copyright (c) 2026 Farbod Yekta */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AboutScreen } from './components/About'
import { Footer } from './components/Footer'
import { defaultSettings } from './lib/storage'

const root = resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const header = '/* Copyright (c) 2026 Farbod Yekta */'

function walk(dir: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) files.push(...walk(path))
    else if (/\.(ts|tsx|css)$/.test(entry)) files.push(path)
  }
  return files
}

describe('creator credit', () => {
  it('keeps the MIT copyright line', () => {
    expect(readFileSync(resolve(root, 'LICENSE'), 'utf8')).toContain('Copyright (c) 2026 Farbod Yekta')
  })

  it('renders Made by Farbod Yekta in the footer and About screen', () => {
    const footerSource = readFileSync(resolve(root, 'src/components/Footer.tsx'), 'utf8')
    const aboutSource = readFileSync(resolve(root, 'src/components/About.tsx'), 'utf8')
    expect(footerSource).toContain('Made by Farbod Yekta')
    expect(aboutSource).toContain('Made by Farbod Yekta')
    expect(renderToStaticMarkup(<Footer />)).toContain('Made by Farbod Yekta')
    const about = renderToStaticMarkup(
      <AboutScreen
        settings={defaultSettings('dark')}
        onSettings={() => undefined}
        onExport={() => undefined}
        onRestore={() => undefined}
        onDemo={() => undefined}
        onErase={() => undefined}
      />,
    )
    expect(about).toContain('Made by Farbod Yekta')
    expect(about).toContain('data-testid="about-credit"')
  })

  it('credits Farbod Yekta in package.json, the HTML author tag, and the manifest description', () => {
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as { author?: string }
    expect(pkg.author).toBe('Farbod Yekta')
    const html = readFileSync(resolve(root, 'index.html'), 'utf8')
    expect(html).toContain('<meta name="author" content="Farbod Yekta"')
    expect(html).toContain('Copyright (c) 2026 Farbod Yekta')
    const config = readFileSync(resolve(root, 'vite.config.ts'), 'utf8')
    expect(config).toContain('Made by Farbod Yekta.')
  })

  it('keeps a copyright header on every source file', () => {
    const files = walk(resolve(root, 'src'))
    expect(files.length).toBeGreaterThan(20)
    for (const file of files) {
      expect(readFileSync(file, 'utf8').startsWith(header), file).toBe(true)
    }
    expect(readFileSync(resolve(root, 'vite.config.ts'), 'utf8').startsWith(header)).toBe(true)
    expect(readFileSync(resolve(root, 'scripts/generate-sample-csv.mjs'), 'utf8').startsWith(header)).toBe(true)
    expect(readFileSync(resolve(root, '.github/workflows/pages.yml'), 'utf8').startsWith('# Copyright (c) 2026 Farbod Yekta')).toBe(true)
  })
})
