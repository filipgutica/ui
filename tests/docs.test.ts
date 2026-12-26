import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, provide } from 'vue'

import ComponentPage from '../docs/src/components/ComponentPage.vue'
import HomePage from '../docs/src/components/HomePage.vue'
import SandboxPage from '../docs/src/components/SandboxPage.vue'
import ApiTable from '../docs/src/components/ApiTable.vue'
import ThemesPage from '../docs/src/components/ThemesPage.vue'
import App from '../docs/src/App.vue'
import { createDocsTheme, docsThemeKey } from '../docs/src/docs-theme.js'
import { openVsxApi } from '../docs/open-vsx-plugin.js'
import { componentDocs } from '../docs/src/component-docs.js'
import { handleOpenVsxRequest } from '../docs/open-vsx-api.js'
import { parseDocsHash } from '../docs/src/router.js'
import { MAX_THEME_FILE_BYTES, parseThemeFile } from '../docs/src/theme-file.js'
import { parseVsCodeTheme } from '../src/theme/index.js'
import * as libraryComponents from '../src/index.js'

const mountThemesPage = () => mount(defineComponent({
  setup() {
    provide(docsThemeKey, createDocsTheme())
    return () => h(ThemesPage)
  },
}), { attachTo: document.body })

const exportedComponents = [
  'UiAlert',
  'UiBadge',
  'UiBreadcrumbs',
  'UiButton',
  'UiCard',
  'UiCheckbox',
  'UiChipGroup',
  'UiCodeBlock',
  'UiDialog',
  'UiDrawer',
  'UiExample',
  'UiField',
  'UiFigure',
  'UiImageViewer',
  'UiInput',
  'UiOverflowMenu',
  'UiProgress',
  'UiQuickEntry',
  'UiRadioCard',
  'UiRadioCardGroup',
  'UiRowActions',
  'UiScore',
  'UiSegmentedControl',
  'UiSelect',
  'UiSlider',
  'UiStatTile',
  'UiSwitch',
  'UiTabs',
  'UiTaskRow',
  'UiToggleButton',
]

describe('component documentation', () => {
  it.each(componentDocs)('shows accurate prop requirements for $name without labeling slots or events', (doc) => {
    const component = new Map(Object.entries(libraryComponents)).get(doc.name)
    const runtimeProps: unknown = component && 'props' in component ? component.props : undefined
    if (typeof runtimeProps !== 'object' || runtimeProps === null || Array.isArray(runtimeProps)) {
      throw new Error(`Missing runtime props for ${doc.name}`)
    }

    const propsTable = mount(ApiTable, { props: { items: doc.props } })
    expect(propsTable.findAll('thead th')).toHaveLength(4)
    const rows = propsTable.findAll('tbody tr')
    for (const [index, prop] of doc.props.entries()) {
      expect(Object.hasOwn(runtimeProps, prop.name)).toBe(true)
      const options: unknown = Reflect.get(runtimeProps, prop.name)
      const required = typeof options === 'object' && options !== null
        && 'required' in options && options.required === true
      expect(rows[index]?.get('th code').text()).toBe(prop.name)
      expect(rows[index]?.get('th small').text()).toBe(required ? 'Required' : 'Optional')
    }
    propsTable.unmount()

    for (const items of [doc.slots, doc.events]) {
      const table = mount(ApiTable, { props: { items } })
      expect(table.text()).not.toMatch(/Required|Optional/)
      table.unmount()
    }
  })

  it('documents every primary component with usage and API sections', () => {
    expect(componentDocs.map(({ name }) => name).sort()).toEqual(exportedComponents.sort())

    for (const component of componentDocs) {
      expect(component.usage.length).toBeGreaterThan(0)
      expect(component.example.code).toContain(`<${component.name}`)
      expect(component.props).toBeInstanceOf(Array)
      expect(component.slots).toBeInstanceOf(Array)
      expect(component.events).toBeInstanceOf(Array)
    }
  })

  it('renders usage, props, slots, events, an example, and a sandbox link', () => {
    const wrapper = mount(ComponentPage, {
      props: { component: componentDocs.find(({ slug }) => slug === 'button')! },
    })

    expect(wrapper.get('h1').text()).toBe('Button')
    expect(wrapper.text()).toContain('Usage')
    expect(wrapper.text()).toContain('Props')
    expect(wrapper.text()).toContain('Slots')
    expect(wrapper.text()).toContain('Events')
    expect(wrapper.text()).toContain('Example')
    expect(wrapper.get('[data-sandbox-link]').attributes('href')).toBe('#/sandbox/button')
  })

  it('renders a usage list as one item per rule and a usage string as one paragraph', () => {
    const button = componentDocs.find(({ slug }) => slug === 'button')!
    const listed = mount(ComponentPage, { props: { component: { ...button, usage: ['First rule.', 'Second rule.'] } } })
    const usage = listed.get('section[aria-labelledby="usage-heading"]')
    expect(usage.findAll('ul > li').map(item => item.text())).toEqual(['First rule.', 'Second rule.'])
    expect(usage.find('p').exists()).toBe(false)
    listed.unmount()

    const single = mount(ComponentPage, { props: { component: { ...button, usage: 'One rule.' } } })
    expect(single.get('section[aria-labelledby="usage-heading"] p').text()).toBe('One rule.')
    expect(single.find('section[aria-labelledby="usage-heading"] ul').exists()).toBe(false)
    single.unmount()
  })

  it('renders documented examples with a copyable code block', () => {
    const wrapper = mount(ComponentPage, {
      props: { component: componentDocs.find(({ slug }) => slug === 'code-block')! },
    })

    expect(wrapper.get('.fg-code-block')).toBeTruthy()
    expect(wrapper.get('.fg-code-block__copy').attributes('aria-label')).toBe('Copy code')
    expect(wrapper.get('.fg-code-block__pre').text()).toContain('<UiCodeBlock')
  })
})

describe('component sandboxes', () => {
  const docFor = (slug: string) => {
    const doc = componentDocs.find(component => component.slug === slug)
    if (!doc) throw new Error(`No component documentation for ${slug}`)
    return doc
  }
  const mountSandbox = (slug: string) => mount(SandboxPage, { props: { component: docFor(slug) } })

  it.each(componentDocs)('shows $name controls only when there are some, and says so in the intro', (component) => {
    const wrapper = mount(SandboxPage, { props: { component } })
    const pane = wrapper.find('.playground-controls')
    const intro = wrapper.get('.lede').text()

    if (pane.exists()) {
      expect(pane.findAll('input, select, [role="checkbox"], [role="slider"]').length).toBeGreaterThan(0)
      expect(intro).toBe('Change the controls and inspect the component in the active theme.')
    }
    else {
      expect(intro).toBe(`Try the ${component.title.toLowerCase()} in the active theme.`)
    }
    expect(wrapper.get('.playground').attributes('data-controls')).toBe(String(pane.exists()))
    expect(wrapper.get('.playground-stage').element.childElementCount).toBeGreaterThan(0)
    wrapper.unmount()
  })

  it.each(['breadcrumbs', 'example', 'quick-entry', 'stat-tile', 'card', 'image-viewer'])(
    'leaves the sandbox link off the %s page, whose example already shows the same preview',
    (slug) => {
      const page = mount(ComponentPage, { props: { component: docFor(slug) } })
      expect(page.find(`a[href="#/sandbox/${slug}"]`).exists()).toBe(false)
      page.unmount()
    },
  )

  it('keeps the sandbox link on every page whose sandbox differs from its example', () => {
    const linked = componentDocs.filter((component) => {
      const page = mount(ComponentPage, { props: { component } })
      const exists = page.find(`a[href="#/sandbox/${component.slug}"]`).exists()
      page.unmount()
      return exists
    })
    expect(linked).toHaveLength(componentDocs.length - 6)
    expect(linked.map(({ slug }) => slug)).toContain('tabs')
  })

  it('marks the input invalid from a checkbox and keeps the error message control on the field', async () => {
    const input = mountSandbox('input')
    const controls = input.get('.playground-controls')
    expect(controls.text()).not.toContain('Error message')
    const invalid = controls.findAll('label').find(label => label.text() === 'Invalid')
    if (!invalid) throw new Error('The input sandbox has no Invalid checkbox')
    const preview = input.get('.playground-stage input')
    expect(preview.attributes('aria-invalid')).toBeUndefined()
    await invalid.get('[role="checkbox"]').trigger('click')
    expect(preview.attributes('aria-invalid')).toBe('true')
    await invalid.get('[role="checkbox"]').trigger('click')
    expect(preview.attributes('aria-invalid')).toBeUndefined()
    input.unmount()

    const field = mountSandbox('field')
    expect(field.get('.playground-controls').text()).not.toContain('Invalid')
    await field.get('#field-error').setValue('Enter a theme name.')
    expect(field.get('.playground-stage').text()).toContain('Enter a theme name.')
    expect(field.get('.playground-stage input').attributes('aria-invalid')).toBe('true')
    field.unmount()
  })
})

describe('docs introduction', () => {
  it('previews source components with an accessible editable field and documentation links', async () => {
    const wrapper = mount(HomePage)
    const preview = wrapper.get('[role="group"][aria-label="Component preview"]')
    expect(preview.findAll('.fg-button').map(button => button.attributes('data-variant'))).toEqual(['primary', 'secondary'])
    expect(preview.findAll('.fg-badge').map(badge => badge.attributes('data-tone'))).toEqual(['info', 'success', 'error'])
    expect(preview.get('.fg-alert').attributes('data-tone')).toBe('success')
    expect(preview.findAll('a').map(link => link.attributes('href'))).toEqual([
      '#/components/button', '#/components/field', '#/components/badge', '#/components/alert',
    ])
    const input = preview.get('input')
    expect(preview.get('label').attributes('for')).toBe(input.attributes('id'))
    expect(input.attributes('aria-describedby')).toBe(preview.get('[data-field-description]').attributes('id'))
    await input.setValue('Catppuccin')
    expect(input.element.value).toBe('Catppuccin')
    wrapper.unmount()
  })

  it('keeps setup copyable, names sample files, and preserves caveats and principles', () => {
    const wrapper = mount(HomePage)
    const blocks = wrapper.findAllComponents(libraryComponents.UiCodeBlock)
    expect(blocks.map(block => block.props('title'))).toEqual(['main.css', '', 'main.css', 'App.vue', 'ThemeButton.vue'])
    expect(blocks[0]?.props('code')).toBe('@import "tailwindcss";')
    expect(blocks[1]?.props()).toMatchObject({ code: 'pnpm add @filipgutica/ui', variant: 'compact', copyable: true })
    expect(blocks[1]?.find('.fg-code-block__title').exists()).toBe(false)
    expect(blocks[2]?.props('code')).toBe('@import "tailwindcss";\n@import "@filipgutica/ui/theme.css";\n@import "@filipgutica/ui/themes/graphite-indigo.css";\n@import "@filipgutica/ui/components.css";\n@import "@filipgutica/ui/site.css";')
    expect(blocks[3]?.props('code')).toContain("import { UiSiteHeader } from '@filipgutica/ui/site'")
    expect(blocks[4]?.props('code')).toContain("themes.importTheme('catppuccin.catppuccin-vsc', 'dark')")
    const caveat = wrapper.get('.fg-alert[data-tone="info"]')
    expect(caveat.text()).toContain('This browser example requires HTTPS and Web Crypto, plus cross-origin access from Open VSX and its resource host.')
    expect(caveat.text()).toContain('This example does not save a preference.')
    expect(wrapper.text()).toContain('themes.search(query)')
    expect(wrapper.text()).toContain('themes.importTheme(id, appearance)')
    expect(wrapper.get('a[href="#/components/button"]').text()).toBe('Browse components')
    expect(wrapper.get('a[href="#/sandbox/button"]').text()).toBe('Open sandbox')
    expect(wrapper.findAll('dl.fg-site-definitions dt').map(term => term.text())).toEqual([
      'Quiet by default', 'Dense but calm', 'Keyboard-aware',
    ])
    expect(wrapper.findAll('dl.fg-site-definitions dd').map(definition => definition.text())).toEqual([
      'Neutral surfaces, one accent, and clear status colors.',
      'Compact controls, a 4px rhythm, and subtle dividers.',
      'Visible focus and accessible labels. Themes preserve structure and sizing.',
    ])
    wrapper.unmount()
  })
})

describe('docs routing', () => {
  it.each([
    ['', { name: 'home' }],
    ['#/themes', { name: 'themes' }],
    ['#/examples/task-list', { name: 'task-list' }],
    ['#/components/button', { name: 'component', slug: 'button' }],
    ['#/sandbox/dialog', { name: 'sandbox', slug: 'dialog' }],
    ['#/components/surface', { name: 'component', slug: 'card' }],
    ['#/sandbox/surface', { name: 'sandbox', slug: 'card' }],
    ['#/not-a-route', { name: 'not-found' }],
  ])('parses %s', (hash, expected) => {
    expect(parseDocsHash(hash)).toEqual(expected)
  })
})

describe('docs preview', () => {
  it('serves the Open VSX API in development and production preview', () => {
    const plugin = openVsxApi()

    expect(plugin.configureServer).toBeTypeOf('function')
    expect(plugin.configurePreviewServer).toBeTypeOf('function')
  })
})

describe('docs themes', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ status: 'success', themes: [] }))))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
    document.documentElement.removeAttribute('style')
    document.documentElement.classList.remove('dark', 'high-contrast')
    delete document.documentElement.dataset.theme
  })

  it('shows scheme selection and theme installation together', async () => {
    const wrapper = mountThemesPage()
    await flushPromises()

    const choices = [...document.querySelectorAll<HTMLElement>('[role="radio"]')]
    expect(choices.map(choice => choice.textContent?.trim())).toEqual(['System', 'Light', 'Dark'])
    expect(document.body.textContent).toContain('Color scheme')
    expect(document.body.textContent).toContain('Themes')
    expect(wrapper.findAll('h2').map(heading => heading.text())).toEqual(['Color scheme', 'Installed themes', 'Add a theme', 'Depth'])
    expect(wrapper.find('#open-vsx-query').exists()).toBe(true)

    choices[0]?.focus()
    choices[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await vi.waitFor(() => {
      expect(choices[1]?.getAttribute('aria-checked')).toBe('true')
    })

    wrapper.unmount()
  })

  it('clears imported theme variables when returning to a built-in theme', async () => {
    const theme = parseVsCodeTheme({
      fileName: 'installed.json',
      source: JSON.stringify({ type: 'dark', colors: { 'editor.background': '#101218', 'editor.foreground': '#f4f5f8' } }),
    })
    localStorage.setItem('filipgutica-ui-active-theme', 'saved.theme')
    localStorage.setItem('filipgutica-ui-installed-themes', JSON.stringify([{ id: 'saved.theme', theme }]))

    const wrapper = mountThemesPage()
    await flushPromises()
    expect(document.documentElement.style.getPropertyValue('--color-bg')).toBe('#101218')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    const lightButton = [...document.querySelectorAll<HTMLButtonElement>('[role="radio"]')]
      .find(button => button.textContent?.includes('Light'))
    expect(lightButton).toBeDefined()
    lightButton?.click()
    await flushPromises()

    expect(document.documentElement.style.getPropertyValue('--color-bg')).toBe('')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(wrapper.get('[role="radio"][aria-checked="true"]').text()).toBe('Light')

    wrapper.unmount()
  })

  it('searches Open VSX and applies a normalized theme', async () => {
    vi.useFakeTimers()
    localStorage.setItem('filipgutica-ui-active-theme', 'dark')
    // The import endpoint returns the design system's resolved theme; the docs map it.
    const theme = {
      name: 'Test Dark',
      type: 'dark',
      colors: {
        'editor.background': '#101218',
        'editor.foreground': '#f4f5f8',
        'button.background': '#6c8cff',
      },
      tokenColors: [{ scope: 'comment', settings: { foreground: '#33363c' } }],
    }
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = String(input)
      if (url.includes('/api/open-vsx/import')) {
        return new Response(JSON.stringify({ status: 'success', theme }))
      }
      const isTestQuery = url.includes('q=Test+Dark') || url.includes('q=Test%20Dark')
      return new Response(JSON.stringify({
        status: 'success',
        themes: isTestQuery ? [{
          id: 'example.test-dark',
          name: 'Test Dark',
          publisher: 'example',
          description: 'A test theme',
          downloadCount: 1,
        }] : [],
      }))
    })
    vi.stubGlobal('fetch', fetchMock)

    const wrapper = mountThemesPage()
    await flushPromises()

    const input = document.querySelector<HTMLInputElement>('#open-vsx-query')
    expect(input).not.toBeNull()
    input!.value = 'Test Dark'
    input!.dispatchEvent(new Event('input', { bubbles: true }))
    await vi.advanceTimersByTimeAsync(299)
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('Test'))).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await flushPromises()

    const installButton = [...document.querySelectorAll<HTMLButtonElement>('button')]
      .find(button => button.textContent?.trim() === 'Install')
    expect(installButton).toBeDefined()
    installButton?.click()
    await flushPromises()

    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('q=Test%20Dark'))).toBe(true)
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/api/open-vsx/import'))).toBe(true)
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('appearance=dark'))).toBe(true)
    expect(document.documentElement.style.getPropertyValue('--color-bg')).toBe('#101218')
    expect(wrapper.get('[role="radio"][aria-checked="true"]').text()).toBe('Test Dark')
    // The theme installs, and the panel lists the checks it fails, such as its dim comments.
    const notice = wrapper.get('.fg-alert[data-tone="warning"]')
    expect(notice.text()).toContain('Installed Test Dark.')
    expect(notice.findAll('li').map(item => item.text())).toContainEqual(expect.stringMatching(/^syntax: [\d.]+:1, needs 4.5:1, in the theme's colours$/))
    wrapper.unmount()
  })

  // Earlier versions stored a four-value appearance and a 28-key tokens record.
  it('drops themes stored in the old shape and keeps the shared appearance', async () => {
    const tokens = { pageBackground: '#12141a', textPrimary: '#f7f8fb' }
    localStorage.setItem('filipgutica-ui-active-theme', 'old.light')
    localStorage.setItem('filipgutica-ui-installed-themes', JSON.stringify([
      { id: 'old.contrast', theme: { name: 'Old Contrast', appearance: 'high-contrast-dark', tokens } },
      { id: 'old.light', theme: { name: 'Old Light', appearance: 'light', tokens, syntax: {} } },
    ]))

    const wrapper = mountThemesPage()
    await flushPromises()

    expect(wrapper.text()).not.toContain('Old Contrast')
    expect(wrapper.text()).not.toContain('Old Light')
    expect(localStorage.getItem('filipgutica-ui-active-theme')).toBe('system')
    expect(document.documentElement.style.getPropertyValue('--color-bg')).toBe('')
    wrapper.unmount()
  })

  it('restores a valid persisted theme', async () => {
    const theme = parseVsCodeTheme({
      fileName: 'persisted.json',
      source: JSON.stringify({
        name: 'Persisted Theme',
        type: 'dark',
        colors: {
          'editor.background': '#12141a',
          'editor.foreground': '#f7f8fb',
        },
      }),
    })
    localStorage.setItem('filipgutica-ui-active-theme', 'saved.theme')
    localStorage.setItem('filipgutica-ui-installed-themes', JSON.stringify([
      { id: 'saved.theme', theme },
    ]))

    const wrapper = mountThemesPage()
    await flushPromises()

    expect(wrapper.get('[role="radio"][aria-checked="true"]').text()).toBe('Persisted Theme')
    expect(document.documentElement.style.getPropertyValue('--color-bg')).toBe('#12141a')
    wrapper.unmount()
  })

  it('locks competing inputs and ignores an install completed after leaving the panel', async () => {
    vi.useFakeTimers()
    let resolveImport: ((response: Response) => void) | undefined
    const theme = {
      name: 'Test Dark',
      type: 'dark',
      colors: { 'editor.background': '#101218', 'editor.foreground': '#f4f5f8' },
    }
    const fetchMock = vi.fn((input: string | URL | Request) => {
      const url = String(input)
      if (url.includes('/api/open-vsx/import')) {
        return new Promise<Response>(resolve => {
          resolveImport = resolve
        })
      }
      const isBusyQuery = url.includes('q=Busy')
      return Promise.resolve(new Response(JSON.stringify({
        status: 'success',
        themes: isBusyQuery ? [
          { id: 'example.test-dark', name: 'Test Dark', publisher: 'example', description: 'A test theme', downloadCount: 1 },
          { id: 'example.other', name: 'Other', publisher: 'example', description: 'Another theme', downloadCount: 2 },
        ] : [],
      })))
    })
    vi.stubGlobal('fetch', fetchMock)

    window.location.hash = '#/themes'
    const wrapper = mount(App, { attachTo: document.body })
    await flushPromises()
    const input = document.querySelector<HTMLInputElement>('#open-vsx-query')!
    input.value = 'Busy'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await vi.advanceTimersByTimeAsync(300)
    await flushPromises()

    const installButtons = [...document.querySelectorAll<HTMLButtonElement>('button')]
      .filter(button => button.textContent?.trim() === 'Install')
    installButtons[0]?.click()
    await nextTick()

    expect(installButtons.every(button => button.disabled)).toBe(true)
    expect(installButtons[0]?.getAttribute('aria-busy')).toBe('true')
    expect(installButtons[1]?.getAttribute('aria-busy')).toBeNull()
    expect(input.disabled).toBe(true)
    const chooseFileButton = [...document.querySelectorAll<HTMLButtonElement>('button')]
      .find(button => button.textContent?.includes('Choose file'))
    expect(chooseFileButton?.disabled).toBe(true)

    window.location.hash = '#/'
    window.dispatchEvent(new HashChangeEvent('hashchange'))
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Component library')

    resolveImport?.(new Response(JSON.stringify({ status: 'success', theme })))
    await flushPromises()
    expect(JSON.parse(localStorage.getItem('filipgutica-ui-installed-themes') ?? '[]')).toEqual([])
    expect(localStorage.getItem('filipgutica-ui-active-theme')).toBe('system')
    expect(document.documentElement.style.getPropertyValue('--color-bg')).toBe('')
    wrapper.unmount()
  })
})

describe('docs themes shared appearance', () => {
  const sharedKey = 'tool-site-theme'
  const galleryKey = 'filipgutica-ui-active-theme'
  const root = document.documentElement

  const installTheme = (): void => {
    const theme = parseVsCodeTheme({
      fileName: 'precedence.json',
      source: JSON.stringify({
        name: 'Precedence',
        type: 'dark',
        colors: { 'editor.background': '#12141a', 'editor.foreground': '#f7f8fb' },
      }),
    })
    localStorage.setItem('filipgutica-ui-installed-themes', JSON.stringify([{ id: 'saved.theme', theme }]))
  }

  const choose = async (label: string): Promise<void> => {
    const choice = [...document.querySelectorAll<HTMLButtonElement>('[role="radio"]')]
      .find(button => button.textContent?.includes(label))
    expect(choice).toBeDefined()
    choice?.click()
    await flushPromises()
  }

  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ status: 'success', themes: [] }))))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
    root.removeAttribute('style')
    root.classList.remove('dark', 'high-contrast')
    delete root.dataset.theme
  })

  it('keeps an installed theme active when the shared appearance changes elsewhere', async () => {
    installTheme()
    localStorage.setItem(galleryKey, 'saved.theme')
    const wrapper = mountThemesPage()
    await flushPromises()
    expect(root.style.getPropertyValue('--color-bg')).toBe('#12141a')

    localStorage.setItem(sharedKey, 'light')
    window.dispatchEvent(new StorageEvent('storage', { key: sharedKey, newValue: 'light', storageArea: localStorage }))
    await flushPromises()

    expect(root.style.getPropertyValue('--color-bg')).toBe('#12141a')
    expect(root.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem(galleryKey)).toBe('saved.theme')
    expect(wrapper.get('[role="radio"][aria-checked="true"]').text()).toBe('Precedence')
    wrapper.unmount()
  })

  it('leaves the header choices unpressed for an installed theme and switches to Dark', async () => {
    installTheme()
    localStorage.setItem(galleryKey, 'saved.theme')
    const wrapper = mount(App, { attachTo: document.body })
    await flushPromises()

    const picker = wrapper.get('[role="group"][aria-label="Color theme"]')
    expect(picker.find('[aria-pressed="true"]').exists()).toBe(false)
    expect(root.style.getPropertyValue('--color-bg')).toBe('#12141a')
    await picker.get('button[aria-label="Dark theme"]').trigger('click')
    await flushPromises()

    expect(localStorage.getItem(sharedKey)).toBe('dark')
    expect(localStorage.getItem(galleryKey)).toBe('system')
    expect(root.style.getPropertyValue('--color-bg')).toBe('')
    expect(picker.get('button[aria-label="Dark theme"]').attributes('aria-pressed')).toBe('true')
    wrapper.unmount()
  })

  it('clears an installed theme and writes the shared appearance when a built-in scheme is chosen', async () => {
    installTheme()
    localStorage.setItem(galleryKey, 'saved.theme')
    const wrapper = mountThemesPage()
    await flushPromises()

    await choose('Light')

    expect(localStorage.getItem(sharedKey)).toBe('light')
    expect(localStorage.getItem(galleryKey)).toBe('system')
    expect(root.style.getPropertyValue('--color-bg')).toBe('')
    expect(root.classList.contains('dark')).toBe(false)
    expect(root.dataset.theme).toBe('light')
    expect(wrapper.get('[role="radio"][aria-checked="true"]').text()).toBe('Light')
    wrapper.unmount()
  })

  it('leaves the shared appearance alone when an installed theme is chosen', async () => {
    installTheme()
    localStorage.setItem(sharedKey, 'light')
    const wrapper = mountThemesPage()
    await flushPromises()

    await choose('Precedence')

    expect(localStorage.getItem(sharedKey)).toBe('light')
    expect(localStorage.getItem(galleryKey)).toBe('saved.theme')
    expect(root.style.getPropertyValue('--color-bg')).toBe('#12141a')
    expect(wrapper.get('[role="radio"][aria-checked="true"]').text()).toBe('Precedence')
    wrapper.unmount()
  })

  it('falls back to the shared appearance when the installed theme no longer resolves', async () => {
    localStorage.setItem(galleryKey, 'removed.theme')
    localStorage.setItem(sharedKey, 'dark')
    const wrapper = mountThemesPage()
    await flushPromises()

    expect(localStorage.getItem(galleryKey)).toBe('system')
    expect(root.classList.contains('dark')).toBe(true)
    expect(wrapper.get('[role="radio"][aria-checked="true"]').text()).toBe('Dark')
    wrapper.unmount()
  })

  it('moves a legacy built-in choice to the shared key once', async () => {
    localStorage.setItem(galleryKey, 'dark')
    const wrapper = mountThemesPage()
    await flushPromises()

    expect(localStorage.getItem(sharedKey)).toBe('dark')
    expect(localStorage.getItem(galleryKey)).toBe('system')
    expect(root.classList.contains('dark')).toBe(true)
    wrapper.unmount()
  })

  it('keeps an existing shared choice over a legacy gallery choice', async () => {
    localStorage.setItem(galleryKey, 'dark')
    localStorage.setItem(sharedKey, 'light')
    const wrapper = mountThemesPage()
    await flushPromises()

    expect(localStorage.getItem(sharedKey)).toBe('light')
    expect(localStorage.getItem(galleryKey)).toBe('system')
    expect(root.classList.contains('dark')).toBe(false)
    wrapper.unmount()
  })
})

describe('theme file import', () => {
  it('accepts JSONC and rejects unsupported or oversized files', async () => {
    const source = `{
      // Comments are valid in VS Code themes.
      "name": "Local Theme",
      "type": "light",
      "colors": {
        "editor.background": "#ffffff",
        "editor.foreground": "#111111",
      },
    }`

    await expect(parseThemeFile(new File([source], 'local-theme.jsonc')))
      .resolves.toMatchObject({ name: 'Local Theme', appearance: 'light' })
    await expect(parseThemeFile(new File([source], 'local-theme.txt')))
      .rejects.toThrow('Choose a .json or .jsonc theme file.')
    await expect(parseThemeFile(new File([new Uint8Array(MAX_THEME_FILE_BYTES + 1)], 'large.json')))
      .rejects.toThrow('Theme files must be 1 MB or smaller.')
  })
})

describe('docs Open VSX API', () => {
  it('routes searches and validates import appearances', async () => {
    const service = {
      search: vi.fn(async () => ({ status: 'success' as const, themes: [] })),
      importTheme: vi.fn(),
    }

    await expect(handleOpenVsxRequest({
      method: 'GET',
      requestUrl: '/api/open-vsx/search?q=Nord',
      service,
    })).resolves.toEqual({ status: 200, body: { status: 'success', themes: [] } })
    expect(service.search).toHaveBeenCalledWith('Nord')

    await expect(handleOpenVsxRequest({
      method: 'GET',
      requestUrl: '/api/open-vsx/import?id=example.nord&appearance=sepia',
      service,
    })).resolves.toEqual({
      status: 400,
      body: { status: 'error', message: 'Invalid theme appearance.' },
    })
    expect(service.importTheme).not.toHaveBeenCalled()
  })
})
