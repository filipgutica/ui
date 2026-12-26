const slugsWithoutControls: readonly string[] = [
  'breadcrumbs',
  'card',
  'example',
  'image-viewer',
  'quick-entry',
  'stat-tile',
  'tabs',
]

export const hasSandboxControls = (slug: string): boolean => !slugsWithoutControls.includes(slug)

/** Without controls, a sandbox repeats the page's example. Tabs differs: its sandbox shows the default size. */
export const sandboxAddsToExample = (slug: string): boolean => hasSandboxControls(slug) || slug === 'tabs'
