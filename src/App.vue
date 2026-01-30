<script setup>
import { ref } from 'vue'
import BaseButton from './ui/BaseButton.vue'
import BaseSelect from './ui/BaseSelect.vue'

const grid = ref('none')
</script>

<template>
  <div class="app-shell">
    <section class="panel">
      <div class="panel-header">
        <h1>Reflecta</h1>
        <p>Radial symmetry drawing lab.</p>
      </div>

      <div class="stack">
        <div class="field">
          <label>Guides</label>
          <BaseSelect v-model="grid">
            <option value="none">None</option>
            <option value="grid-2">Grid 2x2</option>
            <option value="grid-3">Grid 3x3</option>
            <option value="circles">Circles</option>
            <option value="spiral">Spiral</option>
          </BaseSelect>
          <p class="hint">Overlay guides are not exported.</p>
        </div>

        <div class="field">
          <label>Actions</label>
          <div class="stack">
            <BaseButton>Export PNG</BaseButton>
            <BaseButton variant="ghost">Clear</BaseButton>
          </div>
        </div>
      </div>
    </section>

    <section class="panel">
      <div class="panel-header">
        <h2>Canvas</h2>
        <p>Fixed square, transparent background.</p>
      </div>
      <div class="hint">Canvas implementation is next.</div>
    </section>
  </div>
</template>
