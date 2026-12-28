<script setup lang="ts">
import { ref } from 'vue'

import { UiBadge, UiBreadcrumbs, UiButton, UiCard, UiProgress, UiStatTile, UiTabs } from '../../src/index.js'
import { UiSiteNav } from '../../src/site/index.js'

const groups = [
  { items: [{ label: 'Overview', href: '#/overview', current: true }, { label: 'Activity', href: '#/activity' }] },
  { label: 'Requests', items: [{ label: 'All requests', href: '#/requests' }, { label: 'Waiting for a reply', href: '#/waiting' }, { label: 'Closed', href: '#/closed' }] },
  { label: 'Places', items: [{ label: 'Workshops', href: '#/workshops' }, { label: 'Equipment and shared tools for every workshop', href: '#/equipment' }] },
]
const cards = [
  { title: 'Replace the lathe belt', state: 'Late', tone: 'danger', detail: 'North workshop', due: 'Due 4 March', owner: 'Ana', progress: 20 },
  { title: 'Order safety glasses for the visiting groups and the spring open day', state: 'Waiting', tone: 'warning', detail: 'All workshops', due: 'Due 9 March', owner: 'Ben', progress: 60 },
  { title: 'Label the paint store', state: 'Done', tone: 'success', detail: 'South workshop', due: 'Closed 1 March', owner: 'Chloe', progress: 100 },
] as const
const view = ref('board')
const filtered = ref(false)
</script>

<template>
  <div class="dashboard">
    <UiSiteNav
      label="Workshop desk"
      :groups="groups"
    />
    <main class="dashboard-page">
      <header>
        <UiBreadcrumbs :items="[{ label: 'Workshop desk', href: '#/' }, { label: 'Overview' }]" />
        <h1>Workshop overview</h1>
        <p>Open requests across three workshops, 1 to 7 March</p>
      </header>
      <div class="dashboard-grid">
        <UiStatTile
          label="Open requests"
          :value="18"
          context="3 more than last week"
          href="#/requests"
        />
        <UiStatTile
          label="Late"
          :value="2"
          context="Show only late requests"
          as="button"
          :current="filtered"
          @click="filtered = !filtered"
        />
        <UiStatTile
          label="Closed"
          :value="11"
          context="This week"
        />
      </div>
      <UiTabs
        v-model="view"
        label="Requests"
        size="sm"
        :items="[{ value: 'board', label: 'Board' }, { value: 'summary', label: 'Summary' }, { value: 'history', label: 'History' }]"
      >
        <template #panel="{ value }">
          <div
            v-if="value === 'board'"
            class="dashboard-grid"
          >
            <UiCard
              v-for="card in cards"
              :key="card.title"
              :title="card.title"
              title-tag="h2"
            >
              <template #actions>
                <UiBadge :tone="card.tone">
                  {{ card.state }}
                </UiBadge>
              </template>
              <p>{{ card.detail }}</p>
              <UiProgress
                :label="card.title"
                :max="100"
                :value="card.progress"
              />
              <template #footer>
                <span>{{ card.due }}</span>
                <span>{{ card.owner }}</span>
              </template>
            </UiCard>
          </div>
          <p v-else>
            Nothing recorded
          </p>
        </template>
      </UiTabs>
      <div class="dashboard-actions">
        <UiButton>New request</UiButton>
        <UiButton
          variant="secondary"
          disabled
        >
          Export
        </UiButton>
      </div>
    </main>
  </div>
</template>
