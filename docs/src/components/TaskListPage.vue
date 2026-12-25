<script setup lang="ts">
import { computed, nextTick, reactive, ref, useTemplateRef } from 'vue'

import {
  UiAlert,
  UiBadge,
  UiButton,
  UiChipGroup,
  UiDialog,
  UiField,
  UiInput,
  UiOverflowMenu,
  UiQuickEntry,
  UiRowActions,
  UiStatTile,
  UiSwitch,
  UiTaskRow,
} from '../../../src/index.js'

/** `due` is local time: '', '2026-12-25', or '2026-12-25T17:00'. */
interface Task { id: number, title: string, due: string, done: boolean, archived: boolean, saved: boolean }
interface Draft { title: string, date: string, time: string, base: Pick<Task, 'title' | 'due'> }
type Filter = 'all' | 'today' | 'scheduled' | 'done' | 'archived'

const pad = (value: number): string => String(value).padStart(2, '0')
const day = (offset: number): string => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
const today = day(0)
const formatDue = (due: string): string => new Intl.DateTimeFormat('en-US', {
  weekday: 'short', month: 'short', day: 'numeric',
  ...(due.includes('T') ? { hour: 'numeric', minute: '2-digit' } : {}),
}).format(new Date(due.includes('T') ? due : `${due}T00:00`))

const tasks = ref<Task[]>([
  { id: 1, title: 'Book the dentist', due: `${today}T17:00`, done: false, archived: false, saved: true },
  { id: 2, title: 'Buy milk, eggs, and the good bread from the bakery on the corner', due: day(1), done: false, archived: false, saved: true },
  { id: 3, title: 'Return library books', due: '', done: false, archived: false, saved: true },
  { id: 4, title: 'Water the plants', due: '', done: true, archived: false, saved: true },
])
let nextId = 5

// Tiles filter in place, so they are buttons.
const filter = ref<Filter>('all')
const query = ref('')
const matches: Record<Filter, (task: Task) => boolean> = {
  all: task => !task.archived,
  today: task => !task.archived && !task.done && task.due.startsWith(today),
  scheduled: task => !task.archived && !task.done && task.due !== '',
  done: task => !task.archived && task.done,
  archived: task => task.archived,
}
const tiles = computed(() => ([
  ['today', 'Today'], ['scheduled', 'Scheduled'], ['all', 'All'], ['done', 'Completed'],
] as const).map(([value, label]) => ({ value, label, count: tasks.value.filter(matches[value]).length })))
const visible = computed(() => tasks.value.filter(task =>
  matches[filter.value](task) && task.title.toLowerCase().includes(query.value.trim().toLowerCase())))

// Quick entry. The app owns the draft and works out the dates; "No date" is the visible reset.
const draft = ref('')
const presets = [
  { value: 'none', label: 'No date' },
  ...[
    { label: 'Tomorrow', due: `${day(1)}T09:00` },
    { label: 'Next week', due: `${day(7)}T09:00` },
  ].map(({ label, due }) => ({ value: due, label, detail: formatDue(due), datetime: due })),
]
const preset = ref('none')
const failNext = ref(false)
const add = (title: string): void => {
  const due = preset.value === 'none' ? '' : preset.value
  // A failed save stays as a row, so it never overwrites the text being typed next.
  tasks.value.unshift({ id: nextId++, title, due, done: false, archived: false, saved: !failNext.value })
  failNext.value = false
  preset.value = 'none'
  filter.value = 'all'
}

// The edit sheet. Closing it keeps the draft; Cancel and Save drop it.
const drafts = reactive(new Map<number, Draft>())
const editingId = ref<number>()
const sheetOpen = ref(false)
const editing = computed(() => tasks.value.find(({ id }) => id === editingId.value))
const editDraft = computed(() => editingId.value === undefined ? undefined : drafts.get(editingId.value))
const conflict = computed(() => {
  const [task, base] = [editing.value, editDraft.value?.base]
  return task && base && (task.title !== base.title || task.due !== base.due) ? task : undefined
})
const draftOf = ({ title, due }: Task): Draft => {
  const [date = '', time = ''] = due.split('T')
  return { title, date, time, base: { title, due } }
}
const dueOf = ({ date, time }: Draft): string => date && time ? `${date}T${time}` : date
const changed = (task: Task): boolean => {
  const saved = drafts.get(task.id)
  return saved !== undefined && (saved.title !== saved.base.title || dueOf(saved) !== saved.base.due)
}
const edit = (task: Task): void => {
  if (!changed(task)) drafts.set(task.id, draftOf(task))
  editingId.value = task.id
  sheetOpen.value = true
}
const cancel = (): void => {
  if (editingId.value !== undefined) drafts.delete(editingId.value)
  sheetOpen.value = false
}
const save = (): void => {
  const [task, values] = [editing.value, editDraft.value]
  // Enter still submits the form while the footer asks which version to keep.
  if (!task || conflict.value || !values?.title.trim()) return
  task.title = values.title.trim()
  task.due = dueOf(values)
  cancel()
}
const useTheirs = (): void => {
  if (conflict.value) drafts.set(conflict.value.id, draftOf(conflict.value))
}
const keepMine = (): void => {
  if (conflict.value && editDraft.value) editDraft.value.base = { title: conflict.value.title, due: conflict.value.due }
}

// Row actions. The swipes, the menu, and the visible menu button all run the same ids.
const archivedCount = computed(() => tasks.value.filter(matches.archived).length)
const swipeRightFor = (task: Task) => task.archived ? undefined : { id: 'toggle', label: task.done ? 'Reopen' : 'Complete' }
const actionsFor = (task: Task) => task.archived
  ? [{ id: 'archive', label: 'Restore' }]
  : [
      { id: 'edit', label: 'Edit' },
      { id: 'toggle', label: task.done ? 'Reopen' : 'Complete' },
      { id: 'archive', label: 'Archive' },
    ]

// Undo. The status text is always mounted, so a screen reader hears it change.
const undoable = ref<{ id: number, message: string, revert: () => void }>()
const status = ref('')
const undoButton = useTemplateRef<InstanceType<typeof UiButton>>('undoButton')
const focusUndo = (): void => {
  if (undoButton.value?.$el instanceof HTMLElement) undoButton.value.$el.focus()
}
const focusEdit = (id: number | undefined): void => {
  document.querySelector<HTMLElement>(`[data-task="${id}"] .fg-task-row__edit`)?.focus()
}
const change = async (task: Task, message: string, apply: () => void, revert: () => void): Promise<void> => {
  const row = document.querySelector(`[data-task="${task.id}"]`)
  const hadFocus = row?.contains(document.activeElement)
  apply()
  undoable.value = { id: task.id, message, revert }
  status.value = message
  await nextTick()
  // Focus moves only when it was in a row that left the list.
  if (hadFocus && !row?.isConnected) focusUndo()
}
const setDone = (task: Task, done: boolean): Promise<void> => change(
  task, `${done ? 'Completed' : 'Reopened'} ${task.title}`,
  () => { task.done = done }, () => { task.done = !done },
)
const setArchived = (task: Task, archived: boolean): Promise<void> => change(
  task, `${archived ? 'Archived' : 'Restored'} ${task.title}`,
  () => { task.archived = archived }, () => { task.archived = !archived },
)
const run = (task: Task, action: string): void => {
  if (action === 'edit') edit(task)
  if (action === 'toggle') void setDone(task, !task.done)
  if (action === 'archive') void setArchived(task, !task.archived)
}
const archiveEdited = (): void => {
  const task = editing.value
  cancel()
  if (task) void setArchived(task, true)
}
const undo = async (): Promise<void> => {
  if (!undoable.value) return
  const { id, message, revert } = undoable.value
  revert()
  undoable.value = undefined
  status.value = `Undid: ${message}`
  await nextTick()
  focusEdit(id)
}
// Safari does not focus a tapped button, so the dialog has nothing to return focus to.
const onSheetClosed = (event: Event): void => {
  event.preventDefault()
  if (visible.value.some(({ id }) => id === editingId.value)) focusEdit(editingId.value)
  else focusUndo()
}

const changeElsewhere = (): void => {
  const task = tasks.value.find(({ id }) => id === 1)
  if (task) task.title = `${task.title} for both kids`
}
</script>

<template>
  <article class="content-page">
    <header class="page-heading">
      <div>
        <h1 tabindex="-1">
          Mobile task list
        </h1>
        <p class="lede">
          The task controls together on one phone-first screen. Swipe a task right to complete it or left to
          archive it, or hold it for a menu. The app owns the tasks, dates, and drafts.
        </p>
      </div>
    </header>

    <section
      class="task-list-example"
      aria-label="Task list example"
    >
      <div class="task-list-tiles">
        <UiStatTile
          v-for="tile in tiles"
          :key="tile.value"
          as="button"
          :label="tile.label"
          :value="tile.count"
          :current="filter === tile.value"
          @click="filter = tile.value"
        />
      </div>

      <UiInput
        v-model="query"
        type="search"
        size="lg"
        aria-label="Search tasks"
        placeholder="Search"
      />

      <UiQuickEntry
        v-model="draft"
        label="New task"
        placeholder="New task"
        add-label="Add task"
        @submit="add"
      >
        <UiChipGroup
          v-model="preset"
          label="Due"
          :items="presets"
        />
      </UiQuickEntry>

      <p
        class="fg-site-sr-only"
        role="status"
      >
        {{ status }}
      </p>
      <UiAlert
        v-if="undoable"
        class="task-list-undo"
        role="group"
        aria-label="Undo"
      >
        <span>{{ undoable.message }}</span>
        <UiButton
          ref="undoButton"
          variant="secondary"
          size="sm"
          @click="undo"
        >
          Undo
        </UiButton>
      </UiAlert>

      <ul
        v-if="visible.length"
        class="task-list"
        aria-label="Tasks"
      >
        <li
          v-for="task in visible"
          :key="task.id"
          :data-task="task.id"
        >
          <UiRowActions
            :label="`Actions for ${task.title}`"
            :items="actionsFor(task)"
            :swipe-right="swipeRightFor(task)"
            :swipe-left="task.archived ? undefined : { id: 'archive', label: 'Archive' }"
            @select="run(task, $event)"
          >
            <UiTaskRow
              :model-value="task.done"
              :title="task.title"
              :disabled="task.archived"
              @update:model-value="setDone(task, $event)"
              @edit="edit(task)"
            >
              <template
                v-if="task.due || changed(task)"
                #meta
              >
                <span v-if="task.due">{{ formatDue(task.due) }}</span>
                <UiBadge v-if="changed(task)">
                  Unsaved edit
                </UiBadge>
              </template>
              <template #actions>
                <UiOverflowMenu
                  :label="`More actions for ${task.title}`"
                  :items="actionsFor(task)"
                  @select="run(task, $event)"
                />
              </template>
              <template
                v-if="!task.saved"
                #note
              >
                <UiBadge tone="error">
                  Not saved
                </UiBadge>
                <UiButton
                  variant="secondary"
                  size="sm"
                  :aria-label="`Retry saving ${task.title}`"
                  @click="task.saved = true"
                >
                  Retry
                </UiButton>
              </template>
            </UiTaskRow>
          </UiRowActions>
        </li>
      </ul>
      <p
        v-else
        class="playground-control-hint"
      >
        {{ query.trim() ? `No task matches "${query.trim()}".` : 'No tasks here.' }}
      </p>

      <UiButton
        v-if="archivedCount || filter === 'archived'"
        class="task-list-archived"
        variant="ghost"
        @click="filter = filter === 'archived' ? 'all' : 'archived'"
      >
        {{ filter === 'archived' ? 'Back to all tasks' : `Show archived (${archivedCount})` }}
      </UiButton>

      <UiDialog
        v-model:open="sheetOpen"
        title="Edit task"
        variant="edit"
        @close-auto-focus="onSheetClosed"
      >
        <form
          v-if="editDraft"
          id="edit-task"
          class="task-list-form"
          @submit.prevent="save"
        >
          <UiAlert
            v-if="conflict"
            tone="warning"
          >
            This task changed elsewhere to "{{ conflict.title }}". Your edit is still here.
          </UiAlert>
          <UiField
            control-id="edit-title"
            label="Title"
          >
            <UiInput
              v-model="editDraft.title"
              size="lg"
            />
          </UiField>
          <div class="task-list-due">
            <UiField
              control-id="edit-date"
              label="Date"
            >
              <UiInput
                v-model="editDraft.date"
                type="date"
                size="lg"
              />
            </UiField>
            <UiField
              control-id="edit-time"
              label="Time"
            >
              <UiInput
                v-model="editDraft.time"
                type="time"
                size="lg"
                :disabled="!editDraft.date"
              />
            </UiField>
          </div>
        </form>
        <template #footer>
          <template v-if="conflict">
            <UiButton
              variant="secondary"
              @click="useTheirs"
            >
              Use theirs
            </UiButton>
            <UiButton @click="keepMine">
              Keep mine
            </UiButton>
          </template>
          <template v-else>
            <UiButton
              class="task-list-archive"
              variant="secondary"
              @click="archiveEdited"
            >
              Archive
            </UiButton>
            <UiButton
              variant="secondary"
              @click="cancel"
            >
              Cancel
            </UiButton>
            <UiButton
              type="submit"
              form="edit-task"
              :disabled="!editDraft?.title.trim()"
            >
              Save
            </UiButton>
          </template>
        </template>
      </UiDialog>
    </section>

    <section aria-labelledby="task-list-try">
      <h2 id="task-list-try">
        Try the failure states
      </h2>
      <div class="task-list-try">
        <UiSwitch
          v-model="failNext"
          label="Fail the next add"
          description="The task stays in the list with Retry, and the field stays ready."
        />
        <UiButton
          variant="secondary"
          @click="changeElsewhere"
        >
          Change "Book the dentist" elsewhere
        </UiButton>
        <p class="playground-control-hint">
          Edit that task, close the sheet without saving, change it elsewhere, then open it again.
        </p>
      </div>
    </section>
  </article>
</template>
