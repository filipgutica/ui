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
  UiQuickEntry,
  UiStatTile,
  UiSwitch,
  UiTaskRow,
} from '../../../src/index.js'

/** `due` is local time: '', '2026-12-25', or '2026-12-25T17:00'. */
interface Task { id: number, title: string, due: string, done: boolean, saved: boolean }
interface Draft { title: string, date: string, time: string, base: Pick<Task, 'title' | 'due'> }
type Filter = 'all' | 'today' | 'scheduled' | 'done'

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
  { id: 1, title: 'Book the dentist', due: `${today}T17:00`, done: false, saved: true },
  { id: 2, title: 'Buy milk, eggs, and the good bread from the bakery on the corner', due: day(1), done: false, saved: true },
  { id: 3, title: 'Return library books', due: '', done: false, saved: true },
  { id: 4, title: 'Water the plants', due: '', done: true, saved: true },
])
let nextId = 5

// Tiles filter in place, so they are buttons.
const filter = ref<Filter>('all')
const query = ref('')
const matches: Record<Filter, (task: Task) => boolean> = {
  all: () => true,
  today: task => !task.done && task.due.startsWith(today),
  scheduled: task => !task.done && task.due !== '',
  done: task => task.done,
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
  tasks.value.unshift({ id: nextId++, title, due, done: false, saved: !failNext.value })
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

// Undo. The status text is always mounted, so a screen reader hears it change.
const removed = ref<{ task: Task, index: number }>()
const status = ref('')
const undoButton = useTemplateRef<InstanceType<typeof UiButton>>('undoButton')
const remove = (): void => {
  const index = tasks.value.findIndex(({ id }) => id === editingId.value)
  const [task] = index < 0 ? [] : tasks.value.splice(index, 1)
  if (!task) return
  removed.value = { task, index }
  status.value = `Deleted ${task.title}`
  cancel()
}
const focusEdit = (id: number | undefined): void => {
  document.querySelector<HTMLElement>(`[data-task="${id}"] .fg-task-row__edit`)?.focus()
}
const undo = async (): Promise<void> => {
  if (!removed.value) return
  const { task, index } = removed.value
  tasks.value.splice(index, 0, task)
  removed.value = undefined
  status.value = `Restored ${task.title}`
  await nextTick()
  focusEdit(task.id)
}
// Safari does not focus a tapped button, so the dialog has nothing to return focus to.
const onSheetClosed = (event: Event): void => {
  event.preventDefault()
  if (editing.value) focusEdit(editing.value.id)
  else if (undoButton.value?.$el instanceof HTMLElement) undoButton.value.$el.focus()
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
          The task controls together on one phone-first screen. The app owns the tasks, dates, and drafts.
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
          :model-value="preset"
          label="Due"
          :items="presets"
          @update:model-value="preset = $event ?? 'none'"
        />
      </UiQuickEntry>

      <p
        class="fg-site-sr-only"
        role="status"
      >
        {{ status }}
      </p>
      <UiAlert
        v-if="removed"
        class="task-list-undo"
        role="group"
        aria-label="Undo delete"
      >
        <span>Deleted {{ removed.task.title }}</span>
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
          <UiTaskRow
            v-model="task.done"
            :title="task.title"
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
        </li>
      </ul>
      <p
        v-else
        class="playground-control-hint"
      >
        {{ query.trim() ? `No task matches "${query.trim()}".` : 'No tasks here.' }}
      </p>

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
              class="task-list-delete"
              variant="secondary"
              @click="remove"
            >
              Delete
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
