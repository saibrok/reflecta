<script setup>
import { onMounted, ref } from 'vue';

const props = defineProps({
  onCanvasReady: { type: Function, required: true },
  onGuideReady: { type: Function, required: true },
  onGhostReady: { type: Function, required: true },
  snapInfo: { type: Object, required: true },
  cursor: { type: Object, required: true },
  backgroundStyle: { type: Object, required: true },
  canvasSize: { type: Number, required: true },
  onPointerDown: { type: Function, required: true },
  onPointerMove: { type: Function, required: true },
  onPointerUp: { type: Function, required: true },
  onPointerLeave: { type: Function, required: true },
  onPointerEnter: { type: Function, required: true },
});

const canvasEl = ref(null);
const guideEl = ref(null);
const ghostEl = ref(null);

onMounted(() => {
  props.onCanvasReady(canvasEl.value);
  props.onGuideReady(guideEl.value);
  props.onGhostReady(ghostEl.value);
});
</script>

<template>
  <section class="panel panel-canvas">
    <div class="panel-header panel-header--canvas">
      <div>
        <h2>Canvas</h2>
        <p>Fixed square, transparent background.</p>
      </div>
      <div class="snap-indicator">
        <span class="snap-label">Snap</span>
        <span class="snap-mode">{{ snapInfo.mode }}</span>
        <span class="snap-angle">{{ Math.round(snapInfo.angleDeg) }}°</span>
      </div>
    </div>
    <div
      class="canvas-wrap"
      @contextmenu.prevent
    >
      <div
        class="canvas-bg"
        :style="backgroundStyle"
      ></div>
      <canvas
        ref="canvasEl"
        class="draw-canvas"
        :width="canvasSize"
        :height="canvasSize"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointerleave="onPointerLeave"
        @pointercancel="onPointerLeave"
        @pointerenter="onPointerEnter"
      ></canvas>
      <canvas
        ref="guideEl"
        class="guide-canvas"
        :width="canvasSize"
        :height="canvasSize"
      ></canvas>
      <canvas
        ref="ghostEl"
        class="ghost-canvas"
        :width="canvasSize"
        :height="canvasSize"
      ></canvas>
      <div
        v-if="cursor.visible"
        class="brush-cursor"
        :style="{
          left: `${cursor.xPercent}%`,
          top: `${cursor.yPercent}%`,
          width: `${cursor.sizePx}px`,
          height: `${cursor.sizePx}px`,
        }"
      ></div>
    </div>
  </section>
</template>
