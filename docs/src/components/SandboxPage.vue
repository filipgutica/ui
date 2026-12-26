<template>
  <article class="content-page sandbox-page">
    <header class="page-heading">
      <div>
        <h1 tabindex="-1">
          {{ component.title }} sandbox
        </h1>
        <p class="lede">
          {{ intro }}
        </p>
        <code class="component-name">{{ component.name }}</code>
      </div>
      <a
        class="fg-button"
        data-variant="secondary"
        data-size="md"
        :href="`#/components/${component.slug}`"
      >
        View documentation
      </a>
    </header>
    <ComponentPlayground
      :key="component.slug"
      :slug="component.slug"
    />
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { ComponentDoc } from '../component-docs.js'
import { hasSandboxControls } from '../sandbox.js'
import ComponentPlayground from './ComponentPlayground.vue'

const { component } = defineProps<{
  component: ComponentDoc
}>()

const intro = computed(() => hasSandboxControls(component.slug)
  ? 'Change the controls and inspect the component in the active theme.'
  : `Try the ${component.title.toLowerCase()} in the active theme.`)
</script>
