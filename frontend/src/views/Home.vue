<script setup lang="ts">
import { ref } from 'vue'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import { MiniMap } from '@vue-flow/minimap'
import { NLayout, NLayoutHeader, NLayoutContent, NButton, NSpace, NCard } from 'naive-ui'

// Import styles
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import '@vue-flow/controls/dist/style.css'
import '@vue-flow/minimap/dist/style.css'

const { onPaneReady } = useVueFlow()

const nodes = ref([
  { id: '1', type: 'input', label: 'Start', position: { x: 250, y: 5 } },
  { id: '2', label: 'Scene 1', position: { x: 100, y: 100 } },
  { id: '3', label: 'Scene 2', position: { x: 400, y: 100 } },
])

const edges = ref([
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e1-3', source: '1', target: '3' },
])

onPaneReady(({ fitView }) => {
  fitView()
})
</script>

<template>
  <n-layout style="height: 100vh">
    <n-layout-header bordered style="height: 64px; padding: 0 24px; display: flex; align-items: center; justify-content: space-between;">
      <h2>Aimanju Storyboard</h2>
      <n-space>
        <n-button type="primary">Export</n-button>
        <n-button>Settings</n-button>
      </n-space>
    </n-layout-header>
    <n-layout-content>
      <div style="height: calc(100vh - 64px)">
        <VueFlow v-model:nodes="nodes" v-model:edges="edges" fit-view-on-init class="basicflow">
          <Background />
          <Controls />
          <MiniMap />
        </VueFlow>
      </div>
    </n-layout-content>
  </n-layout>
</template>

<style>
.basicflow {
  background: #1a1a1a;
}
</style>
