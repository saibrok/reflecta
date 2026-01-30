<script setup>
import BaseButton from '../ui/BaseButton.vue';
import BaseColor from '../ui/BaseColor.vue';
import BaseRange from '../ui/BaseRange.vue';
import BaseSelect from '../ui/BaseSelect.vue';
import BaseToggle from '../ui/BaseToggle.vue';

defineProps({
  settings: { type: Object, required: true },
  onUndo: { type: Function, required: true },
  onRedo: { type: Function, required: true },
  onClear: { type: Function, required: true },
  onExport: { type: Function, required: true },
});
</script>

<template>
  <section class="panel">
    <div class="panel-header">
      <h1>Reflecta</h1>
      <p>Radial symmetry drawing lab.</p>
    </div>

    <div class="stack">
      <div class="field">
        <label>Sections</label>
        <input
          v-model.number="settings.sections"
          class="ui-input"
          type="number"
          min="1"
          max="24"
        />
      </div>

      <div
        v-if="settings.sections === 2"
        class="field"
      >
        <BaseToggle v-model="settings.mirrorForTwo">Mirror</BaseToggle>
      </div>

      <div
        v-if="settings.sections === 2 && settings.mirrorForTwo"
        class="field"
      >
        <label>Mirror axis</label>
        <BaseSelect v-model="settings.mirrorAxis">
          <option value="leftRight">Left/Right</option>
          <option value="topBottom">Top/Bottom</option>
        </BaseSelect>
      </div>

      <div
        v-if="settings.sections === 4"
        class="field"
      >
        <BaseToggle v-model="settings.mirrorForFour">Mirror</BaseToggle>
      </div>

      <div class="field">
        <label>
          <div class="brush-size-label">
            <div>Brush size</div>
            <div>{{ settings.brushSize }} px</div>
          </div>
        </label>
        <BaseRange
          v-model="settings.brushSize"
          min="1"
          max="60"
          step="1"
        />
      </div>

      <div class="field">
        <BaseToggle v-model="settings.smoothingEnabled">Smoothing</BaseToggle>
      </div>

      <div class="field">
        <label>Colors</label>
        <div class="color-row">
          <div class="color-item">
            <span class="color-label">LMB</span>
            <BaseColor v-model="settings.primaryColor" />
          </div>
          <div class="color-item">
            <span class="color-label">RMB</span>
            <BaseColor v-model="settings.secondaryColor" />
          </div>
        </div>
      </div>

      <div class="field">
        <label>Opacity</label>
        <BaseRange
          v-model="settings.opacity"
          min="0.05"
          max="1"
          step="0.05"
        />
      </div>

      <div class="field">
        <label>Background</label>
        <div class="color-row">
          <div class="color-item">
            <BaseColor v-model="settings.backgroundColor" />
          </div>
        </div>
        <label class="sub-label">Background opacity</label>
        <BaseRange
          v-model="settings.backgroundOpacity"
          min="0"
          max="1"
          step="0.05"
        />
        <BaseToggle v-model="settings.exportBackground">Export background</BaseToggle>
      </div>

      <div class="field">
        <label>Overlays</label>
        <div class="toggle-list">
          <BaseToggle v-model="settings.showSections">Show sections</BaseToggle>
          <BaseToggle v-model="settings.showGuides">Show guides</BaseToggle>
        </div>
      </div>

      <div
        v-if="settings.showSections && !(
          (settings.sections === 2 && settings.mirrorForTwo) ||
          (settings.sections === 4 && settings.mirrorForFour)
        )"
        class="field"
      >
        <label>Section rotation</label>
        <BaseRange
          v-model="settings.sectionRotation"
          min="0"
          max="360"
          step="1"
        />
        <p class="hint">{{ settings.sectionRotation }}°</p>
      </div>

      <div
        v-if="settings.showGuides"
        class="field"
      >
        <label>Guides</label>
        <BaseSelect v-model="settings.guide">
          <option value="none">None</option>
          <option value="grid-2">Grid 2x2</option>
          <option value="grid-3">Grid 3x3</option>
          <option value="circles">Circles</option>
          <option value="spiral">Spiral</option>
        </BaseSelect>
        <p class="hint">Overlay guides are not exported.</p>
      </div>

      <div
        v-if="settings.showGuides"
        class="field"
      >
        <label>Guide rotation</label>
        <BaseRange
          v-model="settings.guideRotation"
          min="0"
          max="360"
          step="1"
        />
        <p class="hint">{{ settings.guideRotation }}°</p>
      </div>

      <div class="field">
        <label>Tools</label>
        <div class="tool-row">
          <BaseButton
            :variant="settings.eraser ? 'primary' : 'ghost'"
            size="sm"
            @click="settings.eraser = !settings.eraser"
          >
            {{ settings.eraser ? 'Eraser on' : 'Eraser off' }}
          </BaseButton>
        </div>
      </div>

      <div class="field">
        <label>Actions</label>
        <div class="actions-row">
          <BaseButton
            size="sm"
            variant="ghost"
            @click="onUndo"
            >Undo</BaseButton
          >
          <BaseButton
            size="sm"
            variant="ghost"
            @click="onRedo"
            >Redo</BaseButton
          >
          <BaseButton
            size="sm"
            variant="ghost"
            @click="onClear"
            >Clear</BaseButton
          >
          <BaseButton
            size="sm"
            @click="onExport"
            >Export PNG</BaseButton
          >
        </div>
      </div>
    </div>
  </section>
</template>

<style>
.brush-size-label {
  display: flex;
  justify-content: space-between;
}
</style>
