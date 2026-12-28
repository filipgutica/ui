import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'

import { tokens } from '@filipgutica/design-system'
import { themeVariables } from '@filipgutica/design-system/theme-mapper'
import { describe, expect, it } from 'vitest'

import { pinnedPackageRoot, renderTheme, renderThemeCss, vendorDesignSystem } from '../scripts/vendor-design-system.mjs'
import { useSiteTokens } from '../scripts/theme-variables.mjs'
import { parseVsCodeTheme } from '../src/theme/index.ts'
import { contrast } from './contrast.ts'

const read = (path) => readFileSync(resolve(process.cwd(), path), 'utf8')
const readPackage = (path) => readFileSync(createRequire(import.meta.url).resolve(`@filipgutica/design-system/${path}`), 'utf8')
const graphiteIndigo = tokens.themes['graphite-indigo']

const variablesIn = (css) => new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map(([, name]) => name))

describe('Graphite Indigo files', () => {
  // Removing an imported theme falls back to these declarations, so each variable it sets needs one.
  it('give the library theme every variable an imported theme sets, but the site hooks', () => {
    const defined = variablesIn(read('src/themes/graphite-indigo.css'))
    const imported = parseVsCodeTheme({
      fileName: 'theme.json',
      source: JSON.stringify({ colors: { 'editor.background': '#151515', 'editor.foreground': '#eeeeee' } }),
    })
    const missing = Object.keys(themeVariables(imported))
      .filter(variable => !defined.has(variable) && !useSiteTokens.includes(variable))

    expect(missing).toEqual([])
  })

  it.each(['src/theme.css', 'src/themes/graphite-indigo.css'])(
    'keeps %s self-contained with one :root.dark block that sites can copy into a no-script rule', (path) => {
      const css = read(path)

      expect(css).not.toMatch(/@import[^;]*design-system/)
      expect(css.match(/:root\.dark\s*\{/g)).toHaveLength(1)
      expect(/:root\.dark\s*\{([^}]+)\}/.exec(css)?.[1]).toContain(`--color-bg: ${graphiteIndigo.dark['color-bg']}`)
    },
  )

  it('lets site.css read only variables the base or Graphite Indigo theme defines', () => {
    const defined = new Set([...variablesIn(read('src/theme.css')), ...variablesIn(read('src/themes/graphite-indigo.css'))])
    const used = [...read('src/site.css').matchAll(/var\((--[\w-]+)(,|\))/g)]
      .filter(([, , end]) => end === ')')
      .map(([, name]) => name)

    expect(used.filter(name => !defined.has(name))).toEqual([])
  })
})

// Every class-flavour theme the design system ships, such as Graphite Indigo and Catppuccin.
const themeFiles = readdirSync(resolve(process.cwd(), 'src/themes')).filter(file => file.endsWith('.css')).sort()

describe('Class-flavour theme files', () => {
  it('vendors every theme the design-system package ships, and nothing else', () => {
    const shipped = readdirSync(dirname(createRequire(import.meta.url).resolve('@filipgutica/design-system/themes/graphite-indigo.css')))
      .filter(file => file.endsWith('.css')).sort()

    expect(themeFiles).toEqual(shipped)
    expect(themeFiles.map(file => file.replace('.css', ''))).toEqual(Object.keys(tokens.themes).sort())
  })

  it('exports each theme as @filipgutica/ui/themes/<name>.css, and publishes its licences', () => {
    const { exports, files } = JSON.parse(read('package.json'))
    const themeExports = Object.entries(exports).filter(([path]) => path.startsWith('./themes/'))
    const notices = readdirSync(resolve(process.cwd(), 'src/themes')).filter(file => !file.endsWith('.css'))

    expect(Object.fromEntries(themeExports)).toEqual({ './themes/*.css': './src/themes/*.css' })
    // files lists explicit paths, so a *.css entry does not publish the licence and notice files.
    expect(notices.length).toBeGreaterThan(0)
    expect(notices.filter(file => !files.includes(`src/themes/${file}`))).toEqual([])
  })

  it.each(themeFiles)('gives %s Graphite Indigo\'s roles and everything its package theme sets, with one :root.dark block from its own tokens', (file) => {
    const css = read(`src/themes/${file}`)
    const packageVariables = variablesIn(readPackage(`themes/${file}`))

    expect([...variablesIn(read('src/themes/graphite-indigo.css'))].filter(name => !variablesIn(css).has(name))).toEqual([])
    expect([...packageVariables].filter(name => !variablesIn(css).has(name))).toEqual([])
    expect(css).not.toMatch(/@import[^;]*design-system/)
    expect(css.match(/:root\.dark\s*\{/g)).toHaveLength(1)
    expect(/:root\.dark\s*\{([^}]+)\}/.exec(css)?.[1]).toContain(`--color-bg: ${tokens.themes[file.replace('.css', '')].dark['color-bg']}`)
  })
})

describe('Vendoring into a copy of the repository', () => {
  it('reports and removes only theme CSS the package does not ship, and keeps other files in src/themes', () => {
    const root = mkdtempSync(join(tmpdir(), 'ui-vendor-'))
    try {
      mkdirSync(join(root, 'src/fonts'), { recursive: true })
      cpSync(resolve(process.cwd(), 'src/theme.css'), join(root, 'src/theme.css'))
      cpSync(resolve(process.cwd(), 'src/themes'), join(root, 'src/themes'), { recursive: true })
      writeFileSync(join(root, 'src/themes/copper.css'), '/* edited */')
      rmSync(join(root, 'src/themes/fern.css'))
      writeFileSync(join(root, 'src/themes/retired.css'), '/* a theme the package dropped */')
      writeFileSync(join(root, 'src/themes/README.md'), 'Notes')

      const stale = vendorDesignSystem({ root, check: true })
      expect(stale).toEqual(expect.arrayContaining(['src/themes/copper.css', 'src/themes/fern.css', 'src/themes/retired.css']))
      expect(stale).not.toContain('src/themes/graphite-indigo.css')
      expect(stale).not.toContain('src/themes/README.md')
      expect(existsSync(join(root, 'src/themes/retired.css'))).toBe(true)

      vendorDesignSystem({ root })
      expect(readdirSync(join(root, 'src/themes')).sort()).toEqual([...readdirSync(resolve(process.cwd(), 'src/themes')), 'README.md'].sort())
      expect(readFileSync(join(root, 'src/themes/README.md'), 'utf8')).toBe('Notes')
      expect(readFileSync(join(root, 'src/themes/copper.css'), 'utf8')).toBe(read('src/themes/copper.css'))
      expect(vendorDesignSystem({ root, check: true })).toEqual([])
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})

describe('Design-system token vendoring', () => {
  const tokensCss = readPackage('tokens.css')
  const themeCss = read('src/theme.css')

  it('restores a theme.css value that drifts from the package', () => {
    const drifted = themeCss.replace('--space-4: 1rem;', '--space-4: 2rem;')

    expect(renderThemeCss({ themeCss: drifted, tokensCss })).toBe(themeCss)
  })

  it('fails when a value that changes in dark mode has no :root.dark declaration', () => {
    const noDarkText = themeCss.replace(/(:root\.dark\s*\{[^}]*?)\n {2}--color-text: [^;]+;/, '$1')

    expect(() => renderThemeCss({ themeCss: noDarkText, tokensCss })).toThrow('--color-text changes in dark mode')
  })

  it('fails when the package declares a token theme.css does not', () => {
    const noSpace = themeCss.replace('\n  --space-4: 1rem;', '')

    expect(() => renderThemeCss({ themeCss: noSpace, tokensCss })).toThrow('--space-4')
  })

  it('fails when theme.css drops a token that the themes also declare', () => {
    const noProjectDark = themeCss.replace('\n  --color-project-dark: #a5a1ff;', '')

    expect(() => renderThemeCss({ themeCss: noProjectDark, tokensCss })).toThrow('--color-project-dark')
  })

  it('fails when the package drops a token that the theme files declare', () => {
    const noAccentText = tokensCss.replace(/\n {2}--color-accent-text: [^\n]+/, '')

    expect(() => renderThemeCss({ themeCss, tokensCss: noAccentText })).toThrow('tokens.css does not declare --color-accent-text')
  })

  it('fails when the package drops a token that theme.css declares', () => {
    const noSpace = tokensCss.replace(/\n {2}--space-4: [^\n]+/, '')

    expect(() => renderThemeCss({ themeCss, tokensCss: noSpace })).toThrow('tokens.css does not declare --space-4')
  })

  it('fails when a value refers to a variable theme.css does not declare', () => {
    const dangling = tokensCss.replace('--color-link: #0b5f7c;', '--color-link: var(--color-missing);')

    expect(() => renderThemeCss({ themeCss, tokensCss: dangling })).toThrow('--color-link refers to --color-missing')
  })

  // Catppuccin sets its own dark neutrals in a :root[data-theme="dark"] block, plus fonts and the
  // nav-current text. The class-flavour file carries them in its one :root.dark block and its :root.
  it('carries a package theme\'s dark block and fonts into the class-flavour file', () => {
    const inputsCss = readPackage('themes/catppuccin.css')
    const css = renderTheme({ id: 'catppuccin', tokensCss, inputsCss })
    const block = (selector) => new RegExp(`^${selector.replace('.', String.raw`\.`)} \\{\\n([\\s\\S]*?)^\\}$`, 'm').exec(css)?.[1]

    expect(css.match(/:root\.dark\s*\{/g)).toHaveLength(1)
    expect(css).not.toContain('@media')
    expect(block(':root')).toContain('--font-ui: "Inter"')
    expect(block(':root')).toContain('--color-nav-current-text: var(--color-text);')
    expect(block(':root.dark')).toContain('--color-bg: #11111b;')
    expect(block(':root.dark')).toContain('--color-border: #7f849c;')
    expect(block(':root.dark')).toContain('--color-nav-current-text: var(--color-accent);')
  })

  // Sites set --color-project alone on :root.dark, so the accent must follow it there.
  it.each(['src/theme.css', ...themeFiles.map(file => `src/themes/${file}`)])('keeps --color-project as the dark hue in %s', (path) => {
    const dark = /:root\.dark\s*\{([^}]+)\}/.exec(read(path))?.[1]

    expect(dark).toContain('--color-project: var(--color-project-dark);')
    expect(dark).toContain('--color-accent: var(--color-project);')
  })

  it('fails when the package gives the dark accent another colour', () => {
    const otherAccent = tokensCss.replace(/(:root\[data-theme="dark"\] \{\n)/, '$1  --color-accent: var(--color-link);\n')
      .replace(/(\n {2}--color-accent: var\(--color-link\);[\s\S]*?)\n {2}--color-accent: var\(--color-project-dark\);/, '$1')

    expect(() => renderThemeCss({ themeCss, tokensCss: otherAccent })).toThrow('dark --color-accent is var(--color-link)')
  })

  it('fails when a package theme does not set its dark hue', () => {
    const inputsCss = readPackage('themes/copper.css').replace(/\n {2}--color-project-dark: [^\n]+/, '')

    expect(() => renderTheme({ id: 'copper', tokensCss, inputsCss })).toThrow('themes/copper.css must declare --color-project-dark')
  })

  // The package's standalone files carry values only: no comments name ui variables, and no
  // class-flavour files exist. The outputs must not change.
  it('builds the same files from a package with no ui comments and no class files', () => {
    const scratch = mkdtempSync(join(tmpdir(), 'ui-vendor-standalone-'))
    try {
      const packageRoot = join(scratch, 'package')
      cpSync(pinnedPackageRoot(), packageRoot, { recursive: true, dereference: true })
      rmSync(join(packageRoot, 'dist/class'), { recursive: true, force: true })
      const tokensPath = join(packageRoot, 'language/tokens.css')
      writeFileSync(tokensPath, readFileSync(tokensPath, 'utf8').replace(/ \/\* ui: [^*]*\*\//g, ''))
      expect(readFileSync(tokensPath, 'utf8')).not.toContain('/* ui:')

      const root = join(scratch, 'repo')
      mkdirSync(join(root, 'src/themes'), { recursive: true })
      mkdirSync(join(root, 'src/fonts'))
      cpSync(resolve(process.cwd(), 'src/theme.css'), join(root, 'src/theme.css'))

      vendorDesignSystem({ root, packageRoot })
      const vendoredThemeFiles = readdirSync(resolve(process.cwd(), 'src/themes')).map(file => `src/themes/${file}`)
      for (const path of ['src/theme.css', 'src/fonts.css', ...vendoredThemeFiles]) {
        expect(readFileSync(join(root, path), 'utf8'), path).toBe(read(path))
      }
    } finally {
      rmSync(scratch, { recursive: true, force: true })
    }
  })
})

describe.each(['light', 'dark'])('Graphite Indigo %s contrast', (mode) => {
  const color = name => graphiteIndigo[mode][name]

  it.each([
    ...['color-text', 'color-muted', 'color-link', 'color-accent', 'color-success', 'color-error', 'color-warning', 'color-info'].flatMap(foreground =>
      ['color-bg', 'color-surface', 'color-surface-raised', 'color-surface-muted'].map(background => [foreground, background])),
    ['color-text', 'color-row-hover'],
    ['color-text', 'color-row-selected'],
    ['color-accent-text', 'color-accent'],
    ['color-accent-text', 'color-accent-hover'],
    ...['color-syntax-keyword', 'color-syntax-string', 'color-syntax-number', 'color-syntax-comment'].map(foreground => [foreground, 'color-surface']),
    ['color-terminal-text', 'color-terminal'],
    ['color-terminal-caption-text', 'color-terminal-caption'],
    ['color-project-dark', 'color-terminal'],
  ])('keeps %s readable on %s', (foreground, background) => {
    expect(contrast(color(foreground), color(background))).toBeGreaterThanOrEqual(4.5)
  })

  it('separates the well from the canvas in each appearance', () => {
    const luminance = hex => contrast(hex, '#000000')
    if (mode === 'light') expect(luminance(color('color-surface'))).toBeLessThan(luminance(color('color-bg')))
    else expect(luminance(color('color-surface'))).toBeGreaterThan(luminance(color('color-bg')))
  })

  // Alert body text on the status fills is --color-text.
  it.each(['success', 'warning', 'error', 'info'])(
    'keeps status text readable on the %s fill', (status) => {
      expect(contrast(color('color-text'), color(`color-${status}-surface`))).toBeGreaterThanOrEqual(4.5)
    },
  )

  it.each([
    ['color-border', 'color-surface-raised'],
    ['color-border', 'color-bg'],
    ['color-border', 'color-surface'],
    ['color-border', 'color-surface-muted'],
    ['color-accent', 'color-surface-raised'],
    ['color-project-dark', 'color-terminal'],
    ['color-focus', 'color-bg'],
    ['color-focus', 'color-row-selected'],
  ])('keeps %s visible on %s', (foreground, background) => {
    expect(contrast(color(foreground), color(background))).toBeGreaterThanOrEqual(3)
  })
})
