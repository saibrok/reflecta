<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import BaseButton from './ui/BaseButton.vue';
import BaseSelect from './ui/BaseSelect.vue';
import BaseToggle from './ui/BaseToggle.vue';

const CANVAS_SIZE = 900;
const UNDO_LIMIT = 100;
const SETTINGS_KEY = 'reflecta:settings';

const canvasRef = ref(null);
const guideRef = ref(null);

const settings = reactive({
  sections: 6,
  sectionRotation: 0,
  showSections: true,
  guideRotation: 0,
  showGuides: true,
  brushSize: 6,
  opacity: 0.85,
  smoothingEnabled: false,
  primaryColor: '#ff7a59',
  secondaryColor: '#48e0c5',
  backgroundColor: '#0f1115',
  backgroundOpacity: 1,
  exportBackground: false,
  eraser: false,
  guide: 'none',
});

const undoStack = ref([]);
const redoStack = ref([]);

const drawing = ref(false);
const activeColor = ref(settings.primaryColor);
const cursor = reactive({
  xPercent: 50,
  yPercent: 50,
  sizePx: settings.brushSize,
  visible: false,
});
let lastPoint = null;
let smoothPoint = null;

const loadSettings = () => {
  const stored = localStorage.getItem(SETTINGS_KEY);
  if (!stored) return;
  try {
    const parsed = JSON.parse(stored);
    Object.assign(settings, parsed);
  } catch (error) {
    console.warn('Reflecta settings load failed', error);
  }
};

const saveSettings = () => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

const getCanvasContext = () => {
  const canvas = canvasRef.value;
  if (!canvas) return null;
  return canvas.getContext('2d');
};

const rotatePoint = (point, angle, center) => {
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
};

const drawSegment = (from, to) => {
  const ctx = getCanvasContext();
  if (!ctx) return;

  const center = { x: CANVAS_SIZE / 2, y: CANVAS_SIZE / 2 };
  const count = Math.max(1, Number(settings.sections));
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Number(settings.brushSize);
  ctx.globalAlpha = Number(settings.opacity);

  if (settings.eraser) {
    ctx.globalCompositeOperation = 'destination-out';
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = activeColor.value;
  }

  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count;
    const start = rotatePoint(from, angle, center);
    const end = rotatePoint(to, angle, center);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  }

  ctx.restore();
};

const getPointerPosition = (event) => {
  const canvas = canvasRef.value;
  const rect = canvas.getBoundingClientRect();
  const scale = canvas.width / rect.width;
  return {
    x: (event.clientX - rect.left) * scale,
    y: (event.clientY - rect.top) * scale,
  };
};

const startStroke = (event) => {
  if (event.button === 2) {
    activeColor.value = settings.secondaryColor;
  } else {
    activeColor.value = settings.primaryColor;
  }
  updateCursor(event);
  drawing.value = true;
  lastPoint = getPointerPosition(event);
  smoothPoint = { ...lastPoint };
};

const moveStroke = (event) => {
  if (!drawing.value) return;
  const rawPoint = getPointerPosition(event);
  const smoothing = settings.smoothingEnabled ? 0.95 : 0;
  const alpha = 1 - smoothing;
  smoothPoint = {
    x: smoothPoint.x + (rawPoint.x - smoothPoint.x) * alpha,
    y: smoothPoint.y + (rawPoint.y - smoothPoint.y) * alpha,
  };
  drawSegment(lastPoint, smoothPoint);
  lastPoint = smoothPoint;
};

const updateCursor = (event) => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const pos = getPointerPosition(event);
  const rect = canvas.getBoundingClientRect();
  const scale = rect.width / CANVAS_SIZE;
  cursor.xPercent = (pos.x / CANVAS_SIZE) * 100;
  cursor.yPercent = (pos.y / CANVAS_SIZE) * 100;
  cursor.sizePx = Math.max(2, Number(settings.brushSize) * scale);
  cursor.visible = true;
};

const handlePointerMove = (event) => {
  updateCursor(event);
  moveStroke(event);
};

const handlePointerLeave = () => {
  cursor.visible = false;
  endStroke();
};

const endStroke = () => {
  if (!drawing.value) return;
  drawing.value = false;
  lastPoint = null;
  smoothPoint = null;
  saveState();
};

const saveState = () => {
  const ctx = getCanvasContext();
  if (!ctx) return;
  const snapshot = ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  undoStack.value.push(snapshot);
  if (undoStack.value.length > UNDO_LIMIT) {
    undoStack.value.shift();
  }
  redoStack.value = [];
};

const undo = () => {
  const ctx = getCanvasContext();
  if (!ctx || undoStack.value.length === 0) return;
  const current = undoStack.value.pop();
  redoStack.value.push(current);
  const previous = undoStack.value[undoStack.value.length - 1];
  if (previous) {
    ctx.putImageData(previous, 0, 0);
  } else {
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  }
};

const redo = () => {
  const ctx = getCanvasContext();
  if (!ctx || redoStack.value.length === 0) return;
  const next = redoStack.value.pop();
  undoStack.value.push(next);
  ctx.putImageData(next, 0, 0);
};

const clearCanvas = () => {
  const ctx = getCanvasContext();
  if (!ctx) return;
  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  saveState();
};

const exportPng = () => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  let exportCanvas = canvas;
  if (settings.exportBackground) {
    exportCanvas = document.createElement('canvas');
    exportCanvas.width = CANVAS_SIZE;
    exportCanvas.height = CANVAS_SIZE;
    const ctx = exportCanvas.getContext('2d');
    ctx.fillStyle = toRgba(settings.backgroundColor, settings.backgroundOpacity);
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.drawImage(canvas, 0, 0);
  }
  const link = document.createElement('a');
  link.download = 'reflecta.png';
  link.href = exportCanvas.toDataURL('image/png');
  link.click();
};

const renderGuides = () => {
  const canvas = guideRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1;

  const size = CANVAS_SIZE;
  const center = size / 2;

  if (settings.showSections && settings.sections > 1) {
    const rotationOffset = (Number(settings.sectionRotation) * Math.PI) / 180;
    ctx.strokeStyle = 'rgba(72, 224, 197, 0.18)';
    ctx.beginPath();
    for (let i = 0; i < settings.sections; i += 1) {
      const angle = rotationOffset + (Math.PI * 2 * i) / settings.sections;
      const x = center + Math.cos(angle) * center;
      const y = center + Math.sin(angle) * center;
      ctx.moveTo(center, center);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  }

  if (!settings.showGuides || settings.guide === 'none') {
    ctx.restore();
    return;
  }

  const guideRotation = (Number(settings.guideRotation) * Math.PI) / 180;

  if (settings.guide === 'grid-2') {
    ctx.beginPath();
    const half = size / 2;
    const points = [
      { x: half, y: 0 },
      { x: half, y: size },
      { x: 0, y: half },
      { x: size, y: half },
    ];
    const r0 = rotatePoint(points[0], guideRotation, { x: half, y: half });
    const r1 = rotatePoint(points[1], guideRotation, { x: half, y: half });
    const r2 = rotatePoint(points[2], guideRotation, { x: half, y: half });
    const r3 = rotatePoint(points[3], guideRotation, { x: half, y: half });
    ctx.moveTo(r0.x, r0.y);
    ctx.lineTo(r1.x, r1.y);
    ctx.moveTo(r2.x, r2.y);
    ctx.lineTo(r3.x, r3.y);
    ctx.stroke();
  }

  if (settings.guide === 'grid-3') {
    ctx.beginPath();
    const one = size / 3;
    const two = (size * 2) / 3;
    const centerPoint = { x: center, y: center };
    const lines = [
      [
        { x: one, y: 0 },
        { x: one, y: size },
      ],
      [
        { x: two, y: 0 },
        { x: two, y: size },
      ],
      [
        { x: 0, y: one },
        { x: size, y: one },
      ],
      [
        { x: 0, y: two },
        { x: size, y: two },
      ],
    ];
    lines.forEach(([a, b]) => {
      const ra = rotatePoint(a, guideRotation, centerPoint);
      const rb = rotatePoint(b, guideRotation, centerPoint);
      ctx.moveTo(ra.x, ra.y);
      ctx.lineTo(rb.x, rb.y);
    });
    ctx.stroke();
  }

  if (settings.guide === 'circles') {
    const steps = 4;
    for (let i = 1; i <= steps; i += 1) {
      const radius = (center / steps) * i;
      ctx.beginPath();
      ctx.arc(center, center, radius, guideRotation, guideRotation + Math.PI * 2);
      ctx.stroke();
    }
  }

  if (settings.guide === 'spiral') {
    const turns = 4;
    const maxRadius = center * 0.9;
    ctx.beginPath();
    for (let t = 0; t <= turns * Math.PI * 2; t += 0.15) {
      const radius = (maxRadius * t) / (turns * Math.PI * 2);
      const x = center + Math.cos(t + guideRotation) * radius;
      const y = center + Math.sin(t + guideRotation) * radius;
      if (t === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  }

  ctx.restore();
};

const toRgba = (hex, alpha = 1) => {
  const normalized = hex.replace('#', '').trim();
  const value =
    normalized.length === 3
      ? normalized
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : normalized;
  const int = parseInt(value, 16);
  if (Number.isNaN(int)) return `rgba(0,0,0,${alpha})`;
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const backgroundStyle = computed(() => ({
  backgroundColor: toRgba(settings.backgroundColor, settings.backgroundOpacity),
}));

onMounted(() => {
  loadSettings();
  renderGuides();
});

watch(
  settings,
  () => {
    saveSettings();
    renderGuides();
  },
  { deep: true },
);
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
          <label>Sections</label>
          <input
            v-model.number="settings.sections"
            class="ui-input"
            type="number"
            min="1"
            max="24"
          />
          <p class="hint">Any integer, odd or even.</p>
        </div>

        <div class="field">
          <label>Brush size</label>
          <input
            v-model.number="settings.brushSize"
            class="ui-range"
            type="range"
            min="1"
            max="60"
            step="1"
          />
          <p class="hint">{{ settings.brushSize }} px</p>
        </div>

        <div class="field">
          <BaseToggle v-model="settings.smoothingEnabled">Smoothing</BaseToggle>
        </div>

        <div class="field">
          <label>Colors</label>
          <div class="color-row">
            <label class="color-swatch">
              <span>LMB</span>
              <input
                v-model="settings.primaryColor"
                type="color"
              />
            </label>
            <label class="color-swatch">
              <span>RMB</span>
              <input
                v-model="settings.secondaryColor"
                type="color"
              />
            </label>
          </div>
        </div>

        <div class="field">
          <label>Opacity</label>
          <input
            v-model.number="settings.opacity"
            class="ui-range"
            type="range"
            min="0.05"
            max="1"
            step="0.05"
          />
        </div>

        <div class="field">
          <label>Background</label>
          <div class="color-row">
            <label class="color-swatch">
              <input
                v-model="settings.backgroundColor"
                type="color"
              />
            </label>
          </div>
          <label class="sub-label">Background opacity</label>
          <input
            v-model.number="settings.backgroundOpacity"
            class="ui-range"
            type="range"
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
          v-if="settings.showSections"
          class="field"
        >
          <label>Section rotation</label>
          <input
            v-model.number="settings.sectionRotation"
            class="ui-range"
            type="range"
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
          <input
            v-model.number="settings.guideRotation"
            class="ui-range"
            type="range"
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
              @click="undo"
              >Undo</BaseButton
            >
            <BaseButton
              size="sm"
              variant="ghost"
              @click="redo"
              >Redo</BaseButton
            >
            <BaseButton
              size="sm"
              variant="ghost"
              @click="clearCanvas"
              >Clear</BaseButton
            >
            <BaseButton
              size="sm"
              @click="exportPng"
              >Export PNG</BaseButton
            >
          </div>
        </div>
      </div>
    </section>

    <section class="panel panel-canvas">
      <div class="panel-header">
        <h2>Canvas</h2>
        <p>Fixed square, transparent background.</p>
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
          ref="canvasRef"
          class="draw-canvas"
          :width="CANVAS_SIZE"
          :height="CANVAS_SIZE"
          @pointerdown="startStroke"
          @pointermove="handlePointerMove"
          @pointerup="endStroke"
          @pointerleave="handlePointerLeave"
          @pointercancel="handlePointerLeave"
          @pointerenter="updateCursor"
        ></canvas>
        <canvas
          ref="guideRef"
          class="guide-canvas"
          :width="CANVAS_SIZE"
          :height="CANVAS_SIZE"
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
  </div>
</template>
