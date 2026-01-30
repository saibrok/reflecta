<script setup>
import ControlsPanel from './components/ControlsPanel.vue';
import CanvasPanel from './components/CanvasPanel.vue';
import { useSettings } from './composables/useSettings.js';
import { useDrawing } from './composables/useDrawing.js';

const { settings } = useSettings();
const {
  CANVAS_SIZE,
  setCanvasEl,
  setGuideEl,
  setGhostEl,
  cursor,
  snapInfo,
  backgroundStyle,
  startStroke,
  handlePointerMove,
  endStroke,
  handlePointerLeave,
  updateCursor,
  undo,
  redo,
  clearCanvas,
  exportPng,
} = useDrawing(settings);
</script>

<template>
  <div class="app-shell">
    <ControlsPanel
      :settings="settings"
      :on-undo="undo"
      :on-redo="redo"
      :on-clear="clearCanvas"
      :on-export="exportPng"
    />
    <CanvasPanel
      :on-canvas-ready="setCanvasEl"
      :on-guide-ready="setGuideEl"
      :on-ghost-ready="setGhostEl"
      :snap-info="snapInfo"
      :cursor="cursor"
      :background-style="backgroundStyle"
      :canvas-size="CANVAS_SIZE"
      :on-pointer-down="startStroke"
      :on-pointer-move="handlePointerMove"
      :on-pointer-up="endStroke"
      :on-pointer-leave="handlePointerLeave"
      :on-pointer-enter="updateCursor"
    />
  </div>
</template>
