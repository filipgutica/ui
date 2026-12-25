export interface ApiItem {
  name: string
  type: string
  default?: string
  description: string
  required?: boolean
}

export interface PropItem extends ApiItem {
  required: boolean
}

export interface ComponentDoc {
  category: 'Actions' | 'Forms' | 'Feedback' | 'Layout'
  slug: string
  name: string
  title: string
  summary: string
  usage: string | string[]
  props: PropItem[]
  slots: ApiItem[]
  events: ApiItem[]
  example: {
    title: string
    description: string
    code: string
  }
}

export const componentDocs: ComponentDoc[] = [
  {
    category: 'Layout',
    slug: 'drawer',
    name: 'UiDrawer',
    title: 'Drawer',
    summary: 'Opens a modal panel from the left edge and contains keyboard focus.',
    usage: [
      'Use UiDrawer for temporary navigation or supporting content. Keep permanent navigation in the page.',
      'Bind open with v-model:open to apply panel open and close requests.',
      'For page navigation, keep native navigation available through hydration.',
      'Choose in the application when the drawer replaces native navigation.',
      'When a desktop layout no longer needs the drawer, close it in the application.',
      'UiDrawer forwards panel attributes to DialogContent.',
    ],
    props: [
      { name: 'open', required: true, type: 'boolean', description: 'Whether the panel is open.' },
      { name: 'title', required: true, type: 'string', description: 'Visible h2 heading that supplies the panel\'s accessible name by default.' },
      { name: 'closeLabel', required: false, type: 'string', default: "'Close drawer'", description: 'Accessible name of the close button, such as Close menu.' },
    ],
    slots: [
      { name: 'trigger', type: 'unknown', description: 'One button receiving trigger attributes to open the drawer. Closing normally restores focus to it.' },
      { name: 'default', type: 'unknown', description: 'Scrollable panel content. Unmounts when closed by default.' },
    ],
    events: [
      { name: 'update:open', type: 'boolean', description: 'Requests open: true to open, false to close.' },
      { name: 'closeAutoFocus', type: 'Event', description: 'Cancelable event before focus restoration on close. Call preventDefault() before focusing a link destination heading or another element.' },
    ],
    example: {
      title: 'Page navigation',
      description: 'Escape, primary backdrop clicks, and the close button request closure. The navigation link closes the panel with open set to false.',
      code: `<UiDrawer v-model:open="open" title="Navigation">\n  <template #trigger>\n    <UiButton variant="secondary" size="lg">Menu</UiButton>\n  </template>\n  <nav aria-label="On this page">\n    <a href="#overview" @click="open = false">Overview</a>\n  </nav>\n</UiDrawer>`,
    },
  },
  {
    category: 'Layout',
    slug: 'tabs',
    name: 'UiTabs',
    title: 'Tabs',
    summary: 'Switches between related content panels.',
    usage: [
      'Use tabs for related alternative views; ordinary sections to keep all content visible.',
      'Bind modelValue with v-model to apply selection requests.',
      'During SSR and initial hydration, each panel appears under its item’s h3 heading. Mounting shows the tab list and hides inactive panels.',
      'Left Arrow and Right Arrow move focus between tabs, wrapping at either end. Right-to-left layouts reverse directions. Home and End focus the first and last tabs.',
      'Overflow scrolls with faded clipped edges. Selection, item changes, and resizing keep the active tab visible.',
      'Keep section headings used as link destinations outside UiTabs.',
      'If mounting changes the page height, scroll to the initial URL hash again after layout settles.',
    ],
    props: [
      { name: 'items', required: true, type: 'readonly UiTabItem[]', description: 'Ordered { value, label } items: unique values, visible labels. Empty arrays render no tabs or panels.' },
      { name: 'label', required: true, type: 'string', description: 'Accessible name for the tab list, such as \'Process captures\'.' },
      { name: 'modelValue', required: true, type: 'string', description: 'Selected item value. An unmatched value displays the first item without updating the model.' },
      { name: 'size', required: false, type: "'sm' | 'md'", default: "'md'", description: 'Tab height: md is 32px, and sm, for app screens, is 28px with small text. Every size grows to 44px at tablet width.' },
    ],
    slots: [
      { name: 'panel', type: '{ value: string }', description: 'Receives { value } per item. Inactive panels stay mounted, retaining component state.' },
    ],
    events: [
      { name: 'update:modelValue', type: 'string', description: 'Emits a different item\'s value on click or focus, including keyboard focus. Selecting the active item emits nothing.' },
    ],
    example: {
      title: 'Related captures',
      description: 'value chooses process list or process detail content. size="sm" fits the tabs to an app screen.',
      code: `<UiTabs\n  v-model="capture"\n  label="Process captures"\n  size="sm"\n  :items="[{ value: 'list', label: 'List' }, { value: 'details', label: 'Details' }]"\n>\n  <template #panel="{ value }">\n    <p v-if="value === 'list'">Process list capture</p>\n    <p v-else>Process details capture</p>\n  </template>\n</UiTabs>`,
    },
  },
  {
    category: 'Layout',
    slug: 'breadcrumbs',
    name: 'UiBreadcrumbs',
    title: 'Breadcrumbs',
    summary: 'Shows the path from the site\'s home page to this page.',
    usage: [
      'Put the trail right above the page\'s h1 on every page below the site\'s home page. Keep the project switcher in the header.',
      'List the path from the home page; the last item is the current page. It renders as text with aria-current="page", takes no Tab stop, and ignores its href.',
      'Ancestors are links in Tab order. An ancestor without href renders as muted text.',
      'The trail sits on its text line: it takes back the room its link boxes add, so the h1 below does not move.',
      'At 640px and below, a trail of three or more items shows only the parent, as a back link. A two-item trail shows in full.',
      'Renders fully without JavaScript. site.css sets the trail in the monospace font on the project sites.',
    ],
    props: [
      { name: 'items', required: true, type: 'readonly UiBreadcrumbItem[]', description: 'Ordered { label, href? } items from the home page to the current page, which is the last item.' },
      { name: 'label', required: false, type: 'string', default: "'Breadcrumb'", description: 'Accessible name of the navigation. Give each trail on a page its own name.' },
    ],
    slots: [],
    events: [],
    example: {
      title: 'Page path',
      description: 'Two ancestor links, then the current page as text.',
      code: `<UiBreadcrumbs\n  :items="[\n    { label: 'Filip Stack', href: '/' },\n    { label: 'Skills', href: '/skills/' },\n    { label: 'Field Guide' },\n  ]"\n/>`,
    },
  },
  {
    category: 'Feedback',
    slug: 'alert',
    name: 'UiAlert',
    title: 'Alert',
    summary: 'Displays contextual feedback with a live-region role selected by its tone.',
    usage: [
      'Keep feedback available near the work it concerns.',
      'State what happened and any required action.',
      'For a short label without live announcements, use UiBadge.',
    ],
    props: [
      { name: 'tone', required: false, type: "'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'error'", default: "'neutral'", description: 'Sets colors and live-region role: danger and error use role="alert" (assertive); other tones use role="status" (polite).' },
    ],
    slots: [
      { name: 'default', type: 'unknown', description: 'Message and supporting content. No dismiss control.' },
    ],
    events: [],
    example: {
      title: 'Import status',
      description: 'success announces the completed import as a status message.',
      code: `<UiAlert tone="success">\n  Theme imported successfully.\n</UiAlert>`,
    },
  },
  {
    category: 'Feedback',
    slug: 'badge',
    name: 'UiBadge',
    title: 'Badge',
    summary: 'Displays a compact text label for a state, category, or other metadata.',
    usage: [
      'Keep labels short and scannable beside their item.',
      'Name the state in text, independent of color.',
      'For feedback that needs live announcements, use UiAlert.',
    ],
    props: [
      { name: 'tone', required: false, type: "'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'error'", default: "'neutral'", description: 'Sets label colors without a live-region role. danger and error share styling.' },
    ],
    slots: [
      { name: 'default', type: 'unknown', description: 'Text that names the state, category, or metadata.' },
    ],
    events: [],
    example: {
      title: 'Status labels',
      description: 'Queued, Passed, Needs review, and Failed use corresponding tones.',
      code: `<UiBadge tone="info">Queued</UiBadge>\n<UiBadge tone="success">Passed</UiBadge>\n<UiBadge tone="warning">Needs review</UiBadge>\n<UiBadge tone="error">Failed</UiBadge>`,
    },
  },
  {
    category: 'Actions',
    slug: 'button',
    name: 'UiButton',
    title: 'Button',
    summary: 'Runs an action through a native button with loading and disabled states.',
    usage: [
      'Use one primary button for the main action in a region.',
      'For supporting actions, use secondary or ghost.',
      'Reserve danger for destructive actions.',
      'For a lone icon that needs a fill, such as Send, set iconOnly and name the action with aria-label. Only primary, secondary, and danger have an icon-only form: a circle at the size\'s control height. A see-through lone icon is a quiet action, not a ghost or text button.',
      'For navigation, use a link. When the link should look like a button, give the <a> class="fg-button" with data-variant and data-size, as UiButton sets them.',
    ],
    props: [
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'When true, sets native disabled to prevent activation.' },
      { name: 'iconOnly', required: false, type: 'boolean', default: 'false', description: 'Draws a circle that holds one icon and no text, and grows to 44px at tablet width. Primary, secondary, and danger only. Name it with aria-label.' },
      { name: 'loading', required: false, type: 'boolean', default: 'false', description: 'When true, disables the button, sets aria-busy="true", and adds a spinner, retaining the label. An icon-only button shows the spinner in place of its icon.' },
      { name: 'size', required: false, type: "UiControlSize | 'compact' | 'default'", default: "'md'", description: 'Prefer sm, md, or lg. Deprecated compact uses md minimum height and small text; default uses lg minimum height and text.' },
      { name: 'type', required: false, type: "'button' | 'submit' | 'reset'", default: "'button'", description: 'Native button type. Set submit or reset explicitly for those form actions.' },
      { name: 'variant', required: false, type: "'primary' | 'secondary' | 'ghost' | 'danger' | 'text'", default: "'primary'", description: 'Sets emphasis. The text variant underlines text and replaces the size’s minimum height and padding.' },
    ],
    slots: [
      { name: 'default', type: 'unknown', description: 'Action label, optionally with an icon. Loading does not replace this content.' },
    ],
    events: [
      { name: 'click', type: 'MouseEvent', description: 'Native activation MouseEvent. Disabled and loading buttons prevent activation.' },
    ],
    example: {
      title: 'Supporting and icon-only actions',
      description: 'secondary and sm give Inspect evidence a compact raised appearance that sinks while pressed. iconOnly makes Send a 28px circle at the end of the row.',
      code: `<UiButton variant="secondary" size="sm">\n  Inspect evidence\n</UiButton>\n<UiButton icon-only size="sm" aria-label="Send">\n  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></svg>\n</UiButton>`,
    },
  },
  {
    category: 'Actions',
    slug: 'overflow-menu',
    name: 'UiOverflowMenu',
    title: 'Overflow menu',
    summary: 'Holds two or more secondary actions of a row, card, or toolbar behind a More button.',
    usage: [
      'Use it for two or more secondary actions, ordered by how often they are used. Put the trigger at the end of its row, card, or toolbar.',
      'Keep the primary action, a recovery action such as Retry, a single action, and links to other pages as buttons or links.',
      'Name what the trigger acts on in label, such as More actions for API latency.',
      'A danger item renders last, after a separator, in whatever order items lists it. Confirm it in a dialog: the menu never confirms.',
      'Enter, Space, or Down Arrow opens the menu on the first item, and Up Arrow on the last. The arrows wrap and skip disabled items; Home, End, and a first letter move too. Escape returns focus to the trigger, and Tab closes the menu and moves on.',
      'select emits once the menu has closed and focus is back on the trigger, so a dialog opened from it returns focus there when it closes.',
    ],
    props: [
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'Disables the trigger.' },
      { name: 'items', required: true, type: "readonly { id: string; label: string; tone?: 'danger'; disabled?: boolean }[]", description: 'The actions. A disabled item uses native disabled, and the arrow keys skip it.' },
      { name: 'label', required: true, type: 'string', description: 'Accessible name of the trigger, which shows only an icon. It also names the menu.' },
    ],
    slots: [
      { name: 'icon', type: '{ item: UiOverflowMenuItem }', description: 'A 16px icon before an item label. Mark it aria-hidden.' },
    ],
    events: [
      { name: 'select', type: 'string', description: 'Emits the id of the item that ran, after the menu closes. Disabled items never emit.' },
    ],
    example: {
      title: 'Monitor actions',
      description: 'Export is disabled. Delete comes last after a separator and opens a confirm dialog.',
      code: `<UiOverflowMenu\n  label="More actions for API latency"\n  :items="[\n    { id: 'rename', label: 'Rename' },\n    { id: 'duplicate', label: 'Duplicate' },\n    { id: 'export', label: 'Export', disabled: true },\n    { id: 'delete', label: 'Delete…', tone: 'danger' },\n  ]"\n  @select="id => { if (id === 'delete') confirmOpen = true }"\n/>`,
    },
  },
  {
    category: 'Forms',
    slug: 'checkbox',
    name: 'UiCheckbox',
    title: 'Checkbox',
    summary: 'Presents a labelled checkbox for one independent boolean choice.',
    usage: [
      'Use UiCheckbox for independent on/off options.',
      'For mutually exclusive choices, use UiSelect.',
      'Describe the enabled result in the default slot.',
      'Supply its label; UiField supplies no control ID, help links, or invalid state.',
    ],
    props: [
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'Disables checkbox interaction.' },
      { name: 'modelValue', required: false, type: 'boolean', default: 'false', description: 'Controlled true/false checked state. Use v-model or handle update:modelValue to retain changes.' },
      { name: 'size', required: false, type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Sets the label text size, checkbox dimensions, spacing, and minimum row height.' },
    ],
    slots: [
      { name: 'default', type: 'unknown', description: 'Visible label beside the checkbox, inside its wrapping label element.' },
    ],
    events: [
      { name: 'update:modelValue', type: 'boolean', description: 'Emits the next boolean checked state on user toggle.' },
    ],
    example: {
      title: 'Preference',
      description: 'Checking sets includeArchived to true; clearing sets it to false.',
      code: `<UiCheckbox v-model="includeArchived">\n  Include archived sessions\n</UiCheckbox>`,
    },
  },
  {
    category: 'Forms',
    slug: 'radio-card',
    name: 'UiRadioCard',
    title: 'Radio card',
    summary: 'Presents a selectable card with supporting content inside UiRadioCardGroup.',
    usage: [
      'Use UiRadioCard when descriptions or previews help users compare mutually exclusive options.',
      'Place each card inside UiRadioCardGroup.',
      'Give each card a unique value within its group.',
      'For simple text choices, use UiSelect.',
    ],
    props: [
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'Prevents selection and keyboard focus. A disabled UiRadioCardGroup also disables this card.' },
      { name: 'value', required: true, type: 'string', description: 'Writes to the group’s modelValue on selection. Checked when modelValue matches.' },
    ],
    slots: [
      { name: 'default', type: 'unknown', description: 'Visible label and supporting content inside the radio button. Keep interactive elements outside the card.' },
    ],
    events: [],
    example: {
      title: 'Theme option',
      description: 'The selectable Dark card combines a title and supporting text.',
      code: `<UiRadioCardGroup v-model="scheme" aria-label="Color scheme">\n  <UiRadioCard value="dark">\n    <strong>Dark</strong>\n    <span>Use a dark interface.</span>\n  </UiRadioCard>\n</UiRadioCardGroup>`,
    },
  },
  {
    category: 'Forms',
    slug: 'radio-card-group',
    name: 'UiRadioCardGroup',
    title: 'Radio card group',
    summary: 'Coordinates selection and keyboard navigation for UiRadioCard options.',
    usage: [
      'Use this for mutually exclusive options with descriptions or previews. For simple text choices, use UiSelect.',
      'Give the group an accessible name with aria-label or aria-labelledby.',
      'Bind v-model to the selected value.',
      'Supply UiRadioCard children with unique values.',
      'Use arrow keys without modifiers to move focus and select enabled cards.',
      'Without modifiers, Home and End move focus to the first or last enabled card and select it. If that card already has focus, the key does nothing.',
      'Space selects the focused card. Enter does not select it.',
    ],
    props: [
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'Disables every card without clearing modelValue.' },
      { name: 'loop', required: false, type: 'boolean', default: 'true', description: 'Wraps arrow-key navigation at both ends when true. When false, navigation stops at the first or last enabled card.' },
      { name: 'modelValue', required: true, type: 'string', description: 'Selected card value for v-model. A value that matches no card leaves every card unchecked.' },
      { name: 'orientation', required: false, type: "'horizontal' | 'vertical'", description: 'Limits arrow keys to Left/Right for horizontal or Up/Down for vertical. Omit to allow both axes. Does not change the grid layout.' },
    ],
    slots: [
      { name: 'default', type: 'unknown', description: 'UiRadioCard children displayed in a responsive grid. The slot receives no props.' },
    ],
    events: [
      { name: 'update:modelValue', type: 'string', description: 'Emits the selected card\'s string value for v-model.' },
    ],
    example: {
      title: 'Color scheme',
      description: 'Selecting a color scheme writes system, light, or dark to scheme.',
      code: `<UiRadioCardGroup v-model="scheme" aria-label="Color scheme">\n  <UiRadioCard value="system">System</UiRadioCard>\n  <UiRadioCard value="light">Light</UiRadioCard>\n  <UiRadioCard value="dark">Dark</UiRadioCard>\n</UiRadioCardGroup>`,
    },
  },
  {
    category: 'Feedback',
    slug: 'dialog',
    name: 'UiDialog',
    title: 'Dialog',
    summary: 'Displays a modal panel for a task that interrupts work on the page.',
    usage: [
      'Use a dialog when the user must complete or dismiss a task before returning to the page.',
      'Keep content that does not require an interruption on the page.',
      'Bind v-model:open and put one button in the optional trigger slot. Activation opens the dialog; dismissal returns focus to that button, including pointer activation in WebKit.',
      'External controls can still set open. Without the trigger slot, open from a focused control or restore focus with close-auto-focus.',
      'For tasks with actions, provide explicit controls in the footer slot.',
      'To resize the panel, pass class or style to UiDialog. These and other content attributes reach the dialog panel.',
    ],
    props: [
      { name: 'description', required: false, type: 'string', description: 'Supporting text beneath the title, linked through aria-describedby. Empty strings omit it, and the dialog drops the unused reference.' },
      { name: 'open', required: true, type: 'boolean', description: 'Controls visibility. By default, the open dialog traps focus and its content unmounts when closed.' },
      { name: 'title', required: true, type: 'string', description: 'Visible heading that provides the dialog\'s accessible name. Supply a concise title that identifies the task.' },
      { name: 'variant', required: false, type: "'dialog' | 'viewer' | 'edit'", default: "'dialog'", description: 'viewer shows one screenshot or capture at full size: as wide and tall as its content up to the viewport, with a focusable body named by the title that scrolls both ways. A viewer has no footer. UiImageViewer uses it. edit holds a form: at 640px and below, where the dialog is a bottom sheet, its footer stays above the on-screen keyboard.' },
    ],
    slots: [
      { name: 'trigger', type: 'unknown', description: 'A single button that opens the dialog and receives focus after dismissal. Omit this slot when an external control sets open.' },
      { name: 'default', type: 'unknown', description: 'Task content in the scrollable body below the header.' },
      { name: 'footer', type: 'unknown', description: 'Actions below the body. The footer appears only when this slot exists. Action buttons must update open to close the dialog.' },
    ],
    events: [
      { name: 'update:open', type: 'boolean', description: 'Requests an open-state change. The close button emits false. Escape and a tap or primary click outside the dialog, in Safari and other WebKit browsers too, also request dismissal unless prevented. A press that starts inside the dialog does not.' },
    ],
    example: {
      title: 'Confirmation',
      description: 'The body states what Remove will delete, with the destructive action in the footer.',
      code: `<UiDialog v-model:open="open" title="Remove theme">\n  <template #trigger>\n    <UiButton variant="secondary">Open dialog</UiButton>\n  </template>\n  This removes the saved theme.\n  <template #footer>\n    <UiButton variant="danger">Remove</UiButton>\n  </template>\n</UiDialog>`,
    },
  },
  {
    category: 'Feedback',
    slug: 'image-viewer',
    name: 'UiImageViewer',
    title: 'Image viewer',
    summary: 'Opens a screenshot at full size in a viewer dialog.',
    usage: [
      'Open every screenshot that a page shows smaller than its full size in an image viewer.',
      'Title it with the short name of what it shows, such as "Ticket screenshot". The alt text stays on the image.',
      'Pass the full size in CSS pixels: half the pixel size of a 2x screenshot.',
      'The image fits the viewer\'s width while it keeps 70% of its full size. Below that, as on phones, it stays at full size and the viewer scrolls both ways, so its text stays readable.',
      'Put one button or link in the trigger slot, or set open from an external control and restore focus with close-auto-focus.',
    ],
    props: [
      { name: 'alt', required: true, type: 'string', description: 'The image\'s alt text.' },
      { name: 'height', required: true, type: 'number', description: 'Full-size height in CSS pixels.' },
      { name: 'open', required: true, type: 'boolean', description: 'Controls visibility, as for UiDialog.' },
      { name: 'src', required: true, type: 'string', description: 'The image URL.' },
      { name: 'title', required: true, type: 'string', description: 'The viewer\'s title and accessible name: a short name such as "Ticket screenshot".' },
      { name: 'width', required: true, type: 'number', description: 'Full-size width in CSS pixels.' },
    ],
    slots: [
      { name: 'trigger', type: 'unknown', description: 'A single button or link that opens the viewer and receives focus after dismissal.' },
    ],
    events: [
      { name: 'update:open', type: 'boolean', description: 'Requests an open-state change, as for UiDialog.' },
    ],
    example: {
      title: 'Screenshot',
      description: 'A 2x screenshot, 2560 pixels wide, opens at its 1280px full size.',
      code: `<UiImageViewer\n  v-model:open="open"\n  title="Ticket screenshot"\n  src="/screenshots/ticket.png"\n  alt="A Ticket with its brief, Progress, and Threads"\n  :width="1280"\n  :height="800"\n>\n  <template #trigger>\n    <UiButton variant="secondary">Open screenshot</UiButton>\n  </template>\n</UiImageViewer>`,
    },
  },
  {
    category: 'Forms',
    slug: 'field',
    name: 'UiField',
    title: 'Field',
    summary: 'Connects a visible label and help or error text to a form control.',
    usage: [
      'Wrap one UiInput, UiSelect, or UiSwitch to connect its label and message automatically.',
      'UiSlider receives controlId and message links. Name it with its label prop.',
      'Give each field a unique controlId.',
      'For custom controls, set id to controlId and connect accessibility attributes with the slot IDs.',
      'For custom control errors, set aria-invalid to "true" yourself.',
      'UiCheckbox needs its own label; it receives no UiField context.',
    ],
    props: [
      { name: 'controlId', required: true, type: 'string', description: 'Control ID and label target. Overrides id on nested UiInput, UiSelect, UiSlider, and UiSwitch.' },
      { name: 'description', required: false, type: 'string', description: 'Help text when nonempty and error is empty. ID: ${controlId}-description.' },
      { name: 'error', required: false, type: 'string', description: 'Nonempty error replaces description and marks supported controls invalid. ID: ${controlId}-error.' },
      { name: 'label', required: true, type: 'string', description: 'Visible label associated with controlId.' },
    ],
    slots: [
      { name: 'default', type: '{ descriptionId?: string; errorId?: string }', description: 'Control content. Use descriptionId for aria-describedby; errorId for aria-errormessage. Absent messages have undefined IDs.' },
    ],
    events: [],
    example: {
      title: 'Search field',
      description: 'Labels the search input and links help text without UiInput attributes.',
      code: `<UiField\n  control-id="theme-search"\n  label="Search themes"\n  description="Search Open VSX by name."\n>\n  <UiInput v-model="query" type="search" />\n</UiField>`,
    },
  },
  {
    category: 'Forms',
    slug: 'input',
    name: 'UiInput',
    title: 'Input',
    summary: 'Provides a native input for a single line of text.',
    usage: [
      'Use UiField for a visible label and automatic help or error links.',
      'Outside UiField, provide a visible label associated with id.',
      'Choose type to match the expected text.',
      'On phones, use size="lg". Its 16px text keeps iOS from zooming the page on focus.',
      'Bind v-model to retain user edits.',
      'For choices from a fixed list, use UiSelect.',
    ],
    props: [
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'Disables native input editing.' },
      { name: 'id', required: false, type: 'string', description: 'Native input ID. UiField controlId overrides even an explicit id.' },
      { name: 'invalid', required: false, type: 'boolean', default: 'false', description: 'Sets aria-invalid="true" and applies the error border. A UiField error also marks the input invalid, even when invalid is false.' },
      { name: 'modelValue', required: false, type: 'string', default: "''", description: 'Displayed text bound through v-model.' },
      { name: 'size', required: false, type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Sets the input height, text size, and horizontal padding.' },
      { name: 'type', required: false, type: "'text' | 'search' | 'email' | 'password' | 'url' | 'date' | 'time'", default: "'text'", description: 'Native input type. Every supported type uses a string modelValue: date is 2026-12-25 and time is 17:00, or an empty string.' },
    ],
    slots: [],
    events: [
      { name: 'update:modelValue', type: 'string', description: 'Emits the current string value on each native input event.' },
    ],
    example: {
      title: 'Search input',
      description: 'Use type="search" for text filters such as session search.',
      code: `<UiInput\n  v-model="query"\n  type="search"\n  placeholder="Search sessions"\n/>`,
    },
  },
  {
    category: 'Feedback',
    slug: 'progress',
    name: 'UiProgress',
    title: 'Progress',
    summary: 'Displays task progress as a bar with an accessible name.',
    usage: [
      'When known, pass current value and total as value and max.',
      'When exact progress matters, show visible status text beside the bar.',
      'For a short rating, use UiScore.',
    ],
    props: [
      { name: 'label', required: true, type: 'string', description: 'Accessible name for the work via aria-label. No visible text.' },
      { name: 'max', required: true, type: 'number', description: 'Full-bar total. Zero, negatives, NaN, and infinities use 100.' },
      { name: 'value', required: true, type: 'number | null', description: 'Current amount, clamped from 0 to effective max. null, NaN, and infinities show an empty, indeterminate bar without aria-valuenow.' },
    ],
    slots: [],
    events: [],
    example: {
      title: 'Import progress',
      description: '3 of 5 fills 60% of the bar.',
      code: `<UiProgress\n  label="Theme import progress"\n  :value="3"\n  :max="5"\n/>`,
    },
  },
  {
    category: 'Forms',
    slug: 'segmented-control',
    name: 'UiSegmentedControl',
    title: 'Segmented control',
    summary: 'Picks one of two to five short options that apply at once, such as a view mode or color theme.',
    usage: [
      'Use when all options fit one row and selection takes effect immediately.',
      'Use UiSelect for longer or unknown lists; UiRadioCardGroup for choices needing descriptions.',
      'Each option is an aria-pressed button and Tab stop, inside a group named by label.',
      'With iconOnly, use the icon slot; each item label names the button and its tooltip.',
    ],
    props: [
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'Disables all options. Items can also set disabled individually.' },
      { name: 'iconOnly', required: false, type: 'boolean', default: 'false', description: 'Hides labels, using them as button accessible names and tooltips.' },
      { name: 'items', required: true, type: 'readonly { value: string; label: string; disabled?: boolean }[]', description: 'The options, in display order.' },
      { name: 'label', required: true, type: 'string', description: 'Accessible name for the group.' },
      { name: 'modelValue', required: false, type: 'string', description: 'The pressed option\'s value, bound through v-model.' },
      { name: 'size', required: false, type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Sets the shared control density.' },
    ],
    slots: [
      { name: 'icon', type: '{ item: UiSegmentedItem; pressed: boolean }', description: 'Icon shown before each label, or alone with iconOnly. Mark it aria-hidden.' },
    ],
    events: [
      { name: 'update:modelValue', type: 'string', description: 'Emits the clicked option’s value.' },
    ],
    example: {
      title: 'View mode',
      description: 'The pressed option shows the current view.',
      code: `<UiSegmentedControl\n  v-model="view"\n  label="View"\n  :items="[\n    { value: 'list', label: 'List' },\n    { value: 'board', label: 'Board' },\n    { value: 'timeline', label: 'Timeline' },\n  ]"\n/>`,
    },
  },
  {
    category: 'Forms',
    slug: 'select',
    name: 'UiSelect',
    title: 'Select',
    summary: 'Provides a native select for choosing one string value from supplied options.',
    usage: [
      'Use UiSelect for a short list of known, mutually exclusive choices.',
      'For text outside the available options, use UiInput.',
      'Use UiField for a visible label and automatic help or error links.',
      'Outside UiField, provide a visible label associated with id.',
      'Keep option labels concise.',
      'For a muted placeholder, supply an empty-value first option. Choosing a value restores text color.',
      'Bind v-model to retain user selections.',
    ],
    props: [
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'Disables native selection.' },
      { name: 'id', required: false, type: 'string', description: 'Native select ID. UiField controlId overrides even an explicit id.' },
      { name: 'invalid', required: false, type: 'boolean', default: 'false', description: 'Sets aria-invalid="true" and applies the error border. A UiField error also marks the select invalid, even when invalid is false.' },
      { name: 'modelValue', required: false, type: 'string', default: "''", description: 'Selected value bound through v-model. The empty default creates no placeholder option.' },
      { name: 'size', required: false, type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Sets the select height, text size, and horizontal padding.' },
    ],
    slots: [
      { name: 'default', type: 'unknown', description: 'Native option elements, optionally grouped in optgroup elements.' },
    ],
    events: [
      { name: 'update:modelValue', type: 'string', description: 'Emits the selected string value on each native change event.' },
    ],
    example: {
      title: 'Status filter',
      description: 'Initialize status to "all" for the unfiltered "All statuses" option.',
      code: `<UiSelect v-model="status">\n  <option value="all">All statuses</option>\n  <option value="failed">Failed</option>\n</UiSelect>`,
    },
  },
  {
    category: 'Forms',
    slug: 'slider',
    name: 'UiSlider',
    title: 'Slider',
    summary: 'Selects one number from a range with a draggable thumb.',
    usage: [
      'Use this for relative adjustments within a range. For exact numeric entry, use a native number input.',
      'Bind v-model to retain user changes.',
      'When precision matters, show the selected value beside the slider.',
      'Arrows move one step. Page Up, Page Down, and Shift+arrow move 10 steps.',
      'Home and End target min and max through the same step rounding.',
      'Inside UiField, the thumb inherits description/error links. Field errors also set aria-invalid.',
    ],
    props: [
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'Blocks pointer and keyboard changes and removes the thumb from tab order.' },
      { name: 'id', required: false, type: 'string', description: 'Thumb ID; UiField controlId overrides it.' },
      { name: 'label', required: true, type: 'string', description: 'Thumb accessible name via aria-label. Required even inside UiField. No visible label.' },
      { name: 'max', required: false, type: 'number', default: '100', description: 'Upper limit. Non-finite values or values ≤ effective min use effective min + 100.' },
      { name: 'min', required: false, type: 'number', default: '0', description: 'Lower limit. Non-finite values use 0.' },
      { name: 'modelValue', required: false, type: 'number', default: 'min', description: 'Current v-model value. Display clamps finite values to range; missing or non-finite values use effective min. These adjustments neither emit updates nor snap to step.' },
      { name: 'size', required: false, type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Sets the control\'s minimum height and thumb diameter.' },
      { name: 'step', required: false, type: 'number', default: '1', description: 'Value interval from min for pointer and keyboard changes. Changes snap to it, then clamp to range. Non-finite, zero, or negative values use 1.' },
    ],
    slots: [],
    events: [
      { name: 'update:modelValue', type: 'number', description: 'Emits the new number during pointer or keyboard changes, including dragging.' },
    ],
    example: {
      title: 'Threshold',
      description: 'The adjacent span adds % to threshold.',
      code: `<UiSlider\n  v-model="threshold"\n  label="Confidence threshold"\n/>\n<span>{{ threshold }}%</span>`,
    },
  },
  {
    category: 'Layout',
    slug: 'code-block',
    name: 'UiCodeBlock',
    title: 'Code block',
    summary: 'Displays source code with optional syntax highlighting and clipboard copying.',
    usage: [
      'Use variant="default" for source files. For short commands, use variant="compact". UiExample uses variant="embedded" for the source under a preview.',
      'For highlighting, choose vue, ts, typescript, js, javascript, json, yaml, yml, css, html, bash, sh, or shell.',
      'Use Wrap lines beside Copy to fit long lines in a block. This setting applies to the current block.',
      'If copying fails or the clipboard API is unavailable, select the code to copy it manually.',
    ],
    props: [
      { name: 'code', required: true, type: 'string', description: 'Source text. Copies exactly, including whitespace and line endings.' },
      { name: 'language', required: false, type: 'string', default: "'text'", description: 'Highlighting language and header text. Names ignore case and surrounding spaces. Unsupported languages or highlighting failures show plain text.' },
      { name: 'title', required: false, type: 'string', default: "''", description: 'Accessible code label and default header title. When empty, the header shows language and the accessible label becomes \'<language> code\'.' },
      { name: 'variant', required: false, type: "'default' | 'compact' | 'embedded'", default: "'default'", description: 'Default puts labels and actions above code. Compact hides labels and puts actions beside code. Compact shows commands as normal code blocks with decorative \'$ \' prompts in the accent for bash, sh, shell, or text. Default adds the prompts only for bash, sh, or shell with an empty title. Embedded is for source inside another frame, such as UiExample: no labels, edge, corners, or shadow, with Wrap lines, then Copy when copyable, in the top corner and active theme code colors for every language. Other blocks use active theme code colors.' },
      { name: 'copyable', required: false, type: 'boolean', default: 'true', description: 'Shows a copy button, disabled during copying. After a copy its icon is a tick for 1.5s. Live status reports success or failure.' },
      { name: 'lineNumbers', required: false, type: 'boolean', default: 'false', description: 'Shows line numbers from 1, hidden from assistive technology and omitted from copies.' },
      { name: 'wrap', required: false, type: 'boolean', default: 'false', description: 'Sets wrapping on mount and when changed. Every block but a compact one lets readers toggle it. Wrapped lines break within long words and Copy preserves the original lines.' },
    ],
    slots: [
      { name: 'actions', type: 'unknown', description: 'Custom controls before the built-in actions, available even with copyable set to false.' },
    ],
    events: [],
    example: {
      title: 'Copyable snippet',
      description: 'First: labelled Vue snippet. Second: wrapped install command with an icon copy button.',
      code: `<UiCodeBlock
  title="Example.vue"
  language="vue"
  :code="snippet"
/>

<UiCodeBlock
  title="Install"
  language="sh"
  code="pnpm add @filipgutica/ui"
  variant="compact"
  wrap
/>`,
    },
  },
  {
    category: 'Layout',
    slug: 'card',
    name: 'UiCard',
    title: 'Card',
    summary: 'Groups one subject\'s content with optional title, action, and footer regions.',
    usage: [
      'Use UiCard when related content needs separate title, action, or footer regions.',
      'For a plain container without these regions, use UiSurface.',
      'Match titleTag to the page\'s heading hierarchy.',
      'In the title slot, supply heading content without another heading element.',
    ],
    props: [
      { name: 'title', required: false, type: 'string', description: 'Fallback heading text. An empty or omitted value creates no heading unless the title slot exists.' },
      { name: 'titleTag', required: false, type: "'h2' | 'h3' | 'h4' | 'h5' | 'h6'", default: "'h3'", description: 'Heading element for both the title prop and the title slot.' },
    ],
    slots: [
      { name: 'actions', type: 'unknown', description: 'Controls beside the heading. This slot also creates a header when no title is supplied.' },
      { name: 'default', type: 'unknown', description: 'Main content in the padded body. Without this slot, the card omits the body.' },
      { name: 'footer', type: 'unknown', description: 'Supporting metadata or actions below the body. Without this slot, the card omits the footer.' },
      { name: 'title', type: 'unknown', description: 'Custom content inside the titleTag heading. Takes precedence over the title prop when it renders content.' },
    ],
    events: [],
    example: {
      title: 'Session summary',
      description: 'The View action sits beside the title. The body holds session data, and the footer holds update metadata.',
      code: `<UiCard title="Session summary">\n  <template #actions>\n    <UiButton variant="ghost" size="sm">View</UiButton>\n  </template>\n  <p>12 tool calls across 4 turns.</p>\n  <template #footer>Updated just now</template>\n</UiCard>`,
    },
  },
  {
    category: 'Layout',
    slug: 'figure',
    name: 'UiFigure',
    title: 'Figure',
    summary: 'Places a visual in a scrollable frame with an optional caption and figure number.',
    usage: [
      'Use UiFigure for diagrams, tables, or interactive examples referenced nearby.',
      'For separate title, action, and footer regions, use UiCard.',
      'When citing a figure number, set number to match.',
      'Add surrounding spacing in the layout; UiFigure sets outer margin to zero.',
    ],
    props: [
      { name: 'number', required: false, type: 'number', description: 'Prefixes the caption with \'Figure N.\' A defined value, including 0, creates a caption without the caption slot.' },
    ],
    slots: [
      { name: 'default', type: 'unknown', description: 'Framed content. The frame accepts keyboard focus for horizontal scrolling of wide content.' },
      { name: 'caption', type: 'unknown', description: 'Caption below the frame and region accessible name. Without this slot or number, no caption; region named \'Figure\'.' },
    ],
    events: [],
    example: {
      title: 'Numbered figure',
      description: 'A table above a numbered caption.',
      code: `<UiFigure :number="1">\n  <SafeguardTable />\n  <template #caption>\n    Each safeguard stops one problem before review.\n  </template>\n</UiFigure>`,
    },
  },
  {
    category: 'Layout',
    slug: 'example',
    name: 'UiExample',
    title: 'Example',
    summary: 'Shows a live preview above its source code in one frame.',
    usage: [
      'Use UiExample in documentation to show a component next to the code that renders it.',
      'The preview sits on the page background, so components show the depth they have on a real page.',
      'Pass the exact source in code. Copy copies it unchanged.',
      'For source without a preview, use UiCodeBlock.',
    ],
    props: [
      { name: 'code', required: true, type: 'string', description: 'Source shown below the preview. Copies exactly, including whitespace and line endings.' },
      { name: 'language', required: false, type: 'string', default: "'text'", description: 'Highlighting language for the source, as in UiCodeBlock. The source never shows a command prompt.' },
    ],
    slots: [
      { name: 'default', type: 'unknown', description: 'The live preview, centred on the stage. Wide content scrolls inside the stage.' },
      { name: 'caption', type: 'unknown', description: 'Caption below the frame, styled as a UiFigure caption. Without this slot, no caption.' },
    ],
    events: [],
    example: {
      title: 'Button with its source',
      description: 'A live button above the source that renders it, with a caption below the frame. The source puts Wrap lines and Copy in the top corner.',
      code: `<UiExample language="vue" :code="source">\n  <UiButton variant="secondary">Save draft</UiButton>\n  <template #caption>\n    A secondary button for a reversible action.\n  </template>\n</UiExample>`,
    },
  },
  {
    category: 'Feedback',
    slug: 'score',
    name: 'UiScore',
    title: 'Score',
    summary: 'Displays a numeric rating beside a row of filled and empty pips.',
    usage: [
      'Place a short rating beside the item it describes.',
      'Pips are hidden from assistive technology; visible score/max text carries the value.',
      'For work completed toward a total, use UiProgress.',
    ],
    props: [
      { name: 'max', required: false, type: 'number', default: '3', description: 'Pip count and text denominator. Non-positive or non-integer values use 3.' },
      { name: 'score', required: true, type: 'number', description: 'Clamped from 0 to effective max; NaN and infinities use 0. Text retains fractions; only whole pips fill.' },
    ],
    slots: [],
    events: [],
    example: {
      title: 'Rating',
      description: 'With default max 3, :score="2" displays 2/3 and fills two pips.',
      code: `<UiScore :score="2" />`,
    },
  },
  {
    category: 'Forms',
    slug: 'switch',
    name: 'UiSwitch',
    title: 'Switch',
    summary: 'Turns a setting on or off with a standalone switch.',
    usage: 'Use for immediate on/off settings such as email notifications. Supply a visible label via label, the default slot, or UiField. Space and Enter toggle. Use UiToggleButton for a pressed card changing surrounding content.',
    props: [
      { name: 'description', required: false, type: 'string', description: 'Visible help text connected with aria-describedby.' },
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'Prevents interaction.' },
      { name: 'id', required: false, type: 'string', description: 'Control ID; inherited from UiField or generated when omitted.' },
      { name: 'label', required: false, type: 'string', description: 'Visible label; default slot takes precedence. Required unless the slot or UiField supplies it.' },
      { name: 'modelValue', required: false, type: 'boolean', default: 'false', description: 'On/off state for v-model.' },
      { name: 'size', required: false, type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Sets the shared control density.' },
    ],
    slots: [
      { name: 'default', type: 'unknown', description: 'Visible label, replacing the label prop.' },
    ],
    events: [
      { name: 'update:modelValue', type: 'boolean', description: 'Emits on toggle.' },
    ],
    example: {
      title: 'Email notifications',
      description: 'Keep the label stable as the setting changes.',
      code: `<UiSwitch\n  v-model="emailNotifications"\n  label="Email notifications"\n  description="Receive updates about your account."\n/>`,
    },
  },
  {
    category: 'Forms',
    slug: 'toggle-button',
    name: 'UiToggleButton',
    title: 'Toggle button',
    summary: 'Toggles a boolean option through a pressed button with a visual switch indicator.',
    usage: [
      'Use this for independent choices that change surrounding content. For mutually exclusive options, use UiRadioCardGroup.',
      'Bind v-model:pressed and update the surrounding content from that state.',
      'For related buttons, provide a container with role="group" and an accessible name.',
      'Space and Enter activate the focused button.',
    ],
    props: [
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'Disables pointer and keyboard activation without clearing pressed.' },
      { name: 'pressed', required: false, type: 'boolean', default: 'false', description: 'Controlled pressed state, exposed as aria-pressed. The button stays at this value until the parent updates it.' },
      { name: 'size', required: false, type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'Sets the button\'s minimum height and label font size.' },
    ],
    slots: [
      { name: 'default', type: 'unknown', description: 'Visible label inside the button.' },
      { name: 'description', type: 'unknown', description: 'Secondary text below the label. By default, both slots contribute to the button\'s accessible name.' },
    ],
    events: [
      { name: 'update:pressed', type: 'boolean', description: 'Emits the requested boolean state after activation.' },
    ],
    example: {
      title: 'Safeguard',
      description: 'The Tests with signal option stores its pressed state in testsEnabled.',
      code: `<UiToggleButton v-model:pressed="testsEnabled">\n  Tests with signal\n  <template #description>Pillar 3</template>\n</UiToggleButton>`,
    },
  },
  {
    category: 'Layout',
    slug: 'task-row',
    name: 'UiTaskRow',
    title: 'Task row',
    summary: 'Shows one task with a round check and a separate edit button.',
    usage: [
      'Put each row in an li of a named list.',
      'The check and the edit button are separate targets, each at least 44px tall at 800px and below.',
      'A done task stays in place, struck through. Remove or restore it in the application.',
      'Keep meta to one line of text and badges, because it renders inside the edit button.',
      'Show a failed save in note, with the reason and a Retry button.',
      'See the Mobile task list example for search, undo, and an edit sheet built from existing components.',
    ],
    props: [
      { name: 'title', required: true, type: 'string', description: 'The task. It names the check and wraps in full.' },
      { name: 'modelValue', required: false, type: 'boolean', default: 'false', description: 'Whether the task is done, bound through v-model.' },
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'Disables the check and the edit button. Controls in the slots stay enabled.' },
      { name: 'editLabel', required: false, type: 'string', default: "'Edit'", description: 'The word a screen reader hears before the title on the edit button.' },
    ],
    slots: [
      { name: 'meta', type: 'unknown', description: 'Text and badges under the title, such as the due date. No controls.' },
      { name: 'actions', type: 'unknown', description: 'A control after the edit button, such as UiOverflowMenu.' },
      { name: 'note', type: 'unknown', description: 'A line under the row that may hold controls, such as a save error and Retry.' },
    ],
    events: [
      { name: 'update:modelValue', type: 'boolean', description: 'Emits the requested done state when the check is pressed.' },
      { name: 'edit', type: 'void', description: 'Emits when the title area is pressed.' },
    ],
    example: {
      title: 'Task with a due date',
      description: 'The circle completes the task. The rest of the row opens it.',
      code: `<ul aria-label="Tasks">\n  <li v-for="task in tasks" :key="task.id">\n    <UiTaskRow\n      v-model="task.done"\n      :title="task.title"\n      @edit="openTask(task)"\n    >\n      <template #meta>{{ task.due }}</template>\n    </UiTaskRow>\n  </li>\n</ul>`,
    },
  },
  {
    category: 'Actions',
    slug: 'row-actions',
    name: 'UiRowActions',
    title: 'Row actions',
    summary: 'Adds swipes and a context menu to one row of a list.',
    usage: [
      'Wrap one row, such as UiTaskRow. Pass only the gestures the list needs; each is off by default.',
      'Always put a UiOverflowMenu with the same items in the row. Gestures are shortcuts that some readers cannot find or use.',
      'A right swipe runs its action on release past a threshold. Use an action that can be undone, and show Undo.',
      'A left swipe only reveals its button, however far it goes. A tap on the button runs the action.',
      'A long press, a right click, the menu key, or Shift+F10 opens the menu.',
      'Swipes answer to touch and pen. They ignore a touch that starts within 24px of a screen edge, so the browser\'s back swipe works.',
      'Fields, links, and selected text keep the browser\'s own menu.',
      'Never delete for good from a swipe. Confirm that in a dialog.',
      'If an action removes the row while it has focus, move focus in the application, such as to Undo.',
    ],
    props: [
      { name: 'label', required: true, type: 'string', description: 'Accessible name of the menu.' },
      { name: 'items', required: false, type: 'readonly UiOverflowMenuItem[]', default: '[]', description: 'The menu, in the same form as UiOverflowMenu: { id, label, tone?, disabled? }. An empty list turns the menu off.' },
      { name: 'swipeRight', required: false, type: 'UiRowSwipe', description: '{ id, label } of the action a right swipe runs.' },
      { name: 'swipeLeft', required: false, type: 'UiRowSwipe', description: '{ id, label } of the button a left swipe reveals.' },
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'Turns off the swipes and the menu. The row inside stays enabled.' },
    ],
    slots: [
      { name: 'default', type: 'unknown', description: 'The row.' },
      { name: 'icon', type: '{ id: string }', description: 'A 16px decorative icon for an action, by id.' },
    ],
    events: [
      { name: 'select', type: 'string', description: 'Emits the id of the chosen action. From the menu, it emits after the menu closes and focus is back in the row.' },
    ],
    example: {
      title: 'Task with gestures',
      description: 'Swipe right to complete, swipe left for Archive, or hold the row for the menu. The menu button does the same.',
      code: `<UiRowActions\n  :label="\`Actions for \${task.title}\`"\n  :items="actions"\n  :swipe-right="{ id: 'toggle', label: task.done ? 'Reopen' : 'Complete' }"\n  :swipe-left="{ id: 'archive', label: 'Archive' }"\n  @select="run(task, $event)"\n>\n  <UiTaskRow v-model="task.done" :title="task.title" @edit="openTask(task)">\n    <template #actions>\n      <UiOverflowMenu\n        :label="\`More actions for \${task.title}\`"\n        :items="actions"\n        @select="run(task, $event)"\n      />\n    </template>\n  </UiTaskRow>\n</UiRowActions>`,
    },
  },
  {
    category: 'Layout',
    slug: 'stat-tile',
    name: 'UiStatTile',
    title: 'Stat tile',
    summary: 'Shows a headline count and what it means.',
    usage: [
      'Use a few tiles at the top of an overview. Put them in a grid, two to a row on phones.',
      'Set href when the tile opens its own page. Use as="button" when it filters the current screen.',
      'Without either, the tile is static text.',
      'Say what is good or bad in context, not with color.',
    ],
    props: [
      { name: 'label', required: true, type: 'string', description: 'What the number counts.' },
      { name: 'value', required: true, type: 'string | number', description: 'The count.' },
      { name: 'context', required: false, type: 'string', description: 'One line that explains the number, such as 2 overdue.' },
      { name: 'href', required: false, type: 'string', description: 'Makes the tile a link. It takes precedence over as.' },
      { name: 'as', required: false, type: "'button'", description: 'Makes the tile a button. Listen for click.' },
      { name: 'current', required: false, type: 'boolean', default: 'false', description: 'Marks the tile whose records are shown: aria-current="page" on a link, aria-pressed on a button. A static tile ignores it.' },
    ],
    slots: [
      { name: 'icon', type: 'unknown', description: 'A 16px decorative icon before the label.' },
    ],
    events: [],
    example: {
      title: 'Linked count',
      description: 'The whole tile is one link, named by its label, value, and context.',
      code: `<UiStatTile\n  label="Today"\n  :value="5"\n  context="2 overdue"\n  href="/today"\n/>`,
    },
  },
  {
    category: 'Forms',
    slug: 'quick-entry',
    name: 'UiQuickEntry',
    title: 'Quick entry',
    summary: 'Adds one item after another without closing the phone keyboard.',
    usage: [
      'Enter and the add button both submit. The field clears and keeps focus, ready for the next item.',
      'Bind the draft with v-model. Store it in the application if it should survive a reload.',
      'If a save fails, keep the item in the list with Retry. Put the text back only when the field is empty.',
      'Pressing a button in the default slot, such as a UiChipGroup preset, keeps focus in the field.',
      'Reset any presets in the submit handler.',
    ],
    props: [
      { name: 'label', required: true, type: 'string', description: 'Accessible name of the field.' },
      { name: 'modelValue', required: false, type: 'string', default: "''", description: 'The draft text bound through v-model.' },
      { name: 'placeholder', required: false, type: 'string', description: 'Hint shown while the field is empty.' },
      { name: 'addLabel', required: false, type: 'string', default: "'Add'", description: 'Accessible name of the add button.' },
      { name: 'busy', required: false, type: 'boolean', default: 'false', description: 'Shows a spinner on the add button and holds the next submit. The field stays usable.' },
    ],
    slots: [
      { name: 'default', type: 'unknown', description: 'Options under the field, such as due presets.' },
    ],
    events: [
      { name: 'update:modelValue', type: 'string', description: 'Emits each edit, and an empty string right before submit.' },
      { name: 'submit', type: 'string', description: 'Emits the trimmed text. Empty text only focuses the field.' },
    ],
    example: {
      title: 'Add tasks in a row',
      description: 'The exposed focus() method moves focus to the field from another control.',
      code: `<UiQuickEntry\n  v-model="draft"\n  label="New task"\n  placeholder="New task"\n  add-label="Add task"\n  @submit="addTask"\n/>`,
    },
  },
  {
    category: 'Forms',
    slug: 'chip-group',
    name: 'UiChipGroup',
    title: 'Chip group',
    summary: 'Offers a few preset values, with one selected at most.',
    usage: [
      'Use it for shortcuts that set a value, such as a due date. For views of the same content, use UiSegmentedControl.',
      'Show the exact date and time in detail, so Tomorrow is never a guess.',
      'Make the first item a visible reset, such as No date, and select it by default.',
      'Pressing the selected chip again does nothing. Only the reset item clears the choice.',
      'Leave out presets that are already in the past. The application works out the dates.',
    ],
    props: [
      { name: 'label', required: true, type: 'string', description: 'Accessible name of the group.' },
      { name: 'items', required: true, type: 'readonly UiChipItem[]', description: 'Ordered { value, label, detail?, datetime?, disabled? } items with unique values. detail is a second line, and datetime is its machine-readable form.' },
      { name: 'modelValue', required: false, type: 'string', description: 'The selected value, bound through v-model. Undefined selects nothing.' },
      { name: 'disabled', required: false, type: 'boolean', default: 'false', description: 'Disables every chip.' },
    ],
    slots: [],
    events: [
      { name: 'update:modelValue', type: 'string', description: 'Emits the value of a pressed chip that is not already selected.' },
    ],
    example: {
      title: 'Due presets',
      description: 'Each preset shows the exact time it sets.',
      code: `<UiChipGroup\n  v-model="due"\n  label="Due"\n  :items="[\n    { value: 'none', label: 'No date' },\n    { value: 'today', label: 'Today', detail: 'Fri, Dec 25, 5:00 PM', datetime: '2026-12-25T17:00' },\n    { value: 'tomorrow', label: 'Tomorrow', detail: 'Sat, Dec 26, 9:00 AM', datetime: '2026-12-26T09:00' },\n  ]"\n/>`,
    },
  },
]

export const componentDocBySlug = (slug: string): ComponentDoc | undefined =>
  componentDocs.find(component => component.slug === slug)
