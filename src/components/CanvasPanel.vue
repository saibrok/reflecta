<script setup>
defineProps({
  canvasRef: { type: Object, required: true },
  guideRef: { type: Object, required: true },
  cursor: { type: Object, required: true },
  backgroundStyle: { type: Object, required: true },
  canvasSize: { type: Number, required: true },
  onPointerDown: { type: Function, required: true },
  onPointerMove: { type: Function, required: true },
  onPointerUp: { type: Function, required: true },
  onPointerLeave: { type: Function, required: true },
  onPointerEnter: { type: Function, required: true },
});
</script>

<template>
  <section class="panel panel-canvas">
    <div class="panel-header">
      <h2>Canvas</h2>
      <p>Fixed square, transparent background.</p>
    </div>
    <div class="canvas-wrap" @contextmenu.prevent>
      <div class="canvas-bg" :style="backgroundStyle"></div>
      <canvas
        ref="canvasRef"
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
        ref="guideRef"
        class="guide-canvas"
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
