import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';

const CANVAS_SIZE = 900;
const UNDO_LIMIT = 100;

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

const reflectPointAcrossAxis = (point, axisAngle, center) => {
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  const cos = Math.cos(-axisAngle);
  const sin = Math.sin(-axisAngle);
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;
  const reflectedX = -rx;
  const cosBack = Math.cos(axisAngle);
  const sinBack = Math.sin(axisAngle);
  return {
    x: center.x + reflectedX * cosBack - ry * sinBack,
    y: center.y + reflectedX * sinBack + ry * cosBack,
  };
};

const getSectionRotation = (settings) => Number(settings.sectionRotation);

const getMirrorAxisAngle = (settings) =>
  settings.mirrorAxis === 'topBottom' ? Math.PI / 2 : 0;

const getMirrorLineAngle = (settings) =>
  settings.mirrorAxis === 'topBottom' ? 0 : Math.PI / 2;

const getSnapBaseAngle = (settings) => {
  if (settings.sections === 2 && settings.mirrorForTwo) {
    return getMirrorLineAngle(settings);
  }
  if (settings.sections === 4 && settings.mirrorForFour) {
    return 0;
  }
  return (getSectionRotation(settings) * Math.PI) / 180;
};

export const useDrawing = (settings) => {
  const canvasRef = ref(null);
  const guideRef = ref(null);
  const ghostRef = ref(null);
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
  const snapInfo = reactive({
    active: true,
    mode: 'none',
    angleDeg: 0,
  });

  let lastPoint = null;
  let smoothPoint = null;
  let startPoint = null;
  let shiftPoint = null;
  let shiftActive = false;
  let altActive = false;

  const backgroundStyle = computed(() => ({
    backgroundColor: toRgba(settings.backgroundColor, settings.backgroundOpacity),
  }));

  const getCanvasContext = () => {
    const canvas = canvasRef.value;
    if (!canvas) return null;
    return canvas.getContext('2d', { willReadFrequently: true });
  };

  const getGhostContext = () => {
    const canvas = ghostRef.value;
    if (!canvas) return null;
    return canvas.getContext('2d');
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

  const drawSegment = (from, to) => {
    const ctx = getCanvasContext();
    if (!ctx) return;

    const center = { x: CANVAS_SIZE / 2, y: CANVAS_SIZE / 2 };
    const count = Math.max(1, Number(settings.sections));
    const useMirrorTwo = count === 2 && settings.mirrorForTwo;
    const useMirrorFour = count === 4 && settings.mirrorForFour;
    const useMirror = useMirrorTwo || useMirrorFour;
    const axisAngle = useMirror
      ? getMirrorAxisAngle(settings)
      : (getSectionRotation(settings) * Math.PI) / 180;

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

    if (useMirrorFour) {
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      const mirrorVStart = reflectPointAcrossAxis(from, 0, center);
      const mirrorVEnd = reflectPointAcrossAxis(to, 0, center);
      ctx.beginPath();
      ctx.moveTo(mirrorVStart.x, mirrorVStart.y);
      ctx.lineTo(mirrorVEnd.x, mirrorVEnd.y);
      ctx.stroke();

      const mirrorHStart = reflectPointAcrossAxis(from, Math.PI / 2, center);
      const mirrorHEnd = reflectPointAcrossAxis(to, Math.PI / 2, center);
      ctx.beginPath();
      ctx.moveTo(mirrorHStart.x, mirrorHStart.y);
      ctx.lineTo(mirrorHEnd.x, mirrorHEnd.y);
      ctx.stroke();

      const mirrorBothStart = reflectPointAcrossAxis(mirrorVStart, Math.PI / 2, center);
      const mirrorBothEnd = reflectPointAcrossAxis(mirrorVEnd, Math.PI / 2, center);
      ctx.beginPath();
      ctx.moveTo(mirrorBothStart.x, mirrorBothStart.y);
      ctx.lineTo(mirrorBothEnd.x, mirrorBothEnd.y);
      ctx.stroke();
    } else if (useMirrorTwo) {
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      const mirrorStart = reflectPointAcrossAxis(from, axisAngle, center);
      const mirrorEnd = reflectPointAcrossAxis(to, axisAngle, center);
      ctx.beginPath();
      ctx.moveTo(mirrorStart.x, mirrorStart.y);
      ctx.lineTo(mirrorEnd.x, mirrorEnd.y);
      ctx.stroke();
    } else {
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count;
        const start = rotatePoint(from, angle, center);
        const end = rotatePoint(to, angle, center);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
    }

    ctx.restore();
  };

  const drawGhostSegment = (from, to) => {
    const ctx = getGhostContext();
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    const center = { x: CANVAS_SIZE / 2, y: CANVAS_SIZE / 2 };
    const count = Math.max(1, Number(settings.sections));
    const useMirrorTwo = count === 2 && settings.mirrorForTwo;
    const useMirrorFour = count === 4 && settings.mirrorForFour;
    const useMirror = useMirrorTwo || useMirrorFour;
    const axisAngle = useMirror
      ? getMirrorAxisAngle(settings)
      : (getSectionRotation(settings) * Math.PI) / 180;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Number(settings.brushSize);
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = settings.eraser ? 'rgba(255,255,255,0.6)' : toRgba(activeColor.value, 0.6);

    if (useMirrorFour) {
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      const mirrorVStart = reflectPointAcrossAxis(from, 0, center);
      const mirrorVEnd = reflectPointAcrossAxis(to, 0, center);
      ctx.beginPath();
      ctx.moveTo(mirrorVStart.x, mirrorVStart.y);
      ctx.lineTo(mirrorVEnd.x, mirrorVEnd.y);
      ctx.stroke();

      const mirrorHStart = reflectPointAcrossAxis(from, Math.PI / 2, center);
      const mirrorHEnd = reflectPointAcrossAxis(to, Math.PI / 2, center);
      ctx.beginPath();
      ctx.moveTo(mirrorHStart.x, mirrorHStart.y);
      ctx.lineTo(mirrorHEnd.x, mirrorHEnd.y);
      ctx.stroke();

      const mirrorBothStart = reflectPointAcrossAxis(mirrorVStart, Math.PI / 2, center);
      const mirrorBothEnd = reflectPointAcrossAxis(mirrorVEnd, Math.PI / 2, center);
      ctx.beginPath();
      ctx.moveTo(mirrorBothStart.x, mirrorBothStart.y);
      ctx.lineTo(mirrorBothEnd.x, mirrorBothEnd.y);
      ctx.stroke();
    } else if (useMirrorTwo) {
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();

      const mirrorStart = reflectPointAcrossAxis(from, axisAngle, center);
      const mirrorEnd = reflectPointAcrossAxis(to, axisAngle, center);
      ctx.beginPath();
      ctx.moveTo(mirrorStart.x, mirrorStart.y);
      ctx.lineTo(mirrorEnd.x, mirrorEnd.y);
      ctx.stroke();
    } else {
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count;
        const start = rotatePoint(from, angle, center);
        const end = rotatePoint(to, angle, center);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
    }

    ctx.restore();
  };

  const clearGhost = () => {
    const ctx = getGhostContext();
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  };

  const snapTo45 = (from, to) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    if (distance === 0) return { ...to };
    const angle = Math.atan2(dy, dx);
    const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
    return {
      x: from.x + Math.cos(snapped) * distance,
      y: from.y + Math.sin(snapped) * distance,
    };
  };

  const snapToSections = (from, to) => {
    const count = Math.max(1, Number(settings.sections));
    if (count <= 1) return { ...to };
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    if (distance === 0) return { ...to };
    const angle = Math.atan2(dy, dx);
    const step = (Math.PI * 2) / count;
    const base = getSnapBaseAngle(settings);
    const snapped = Math.round((angle - base) / step) * step + base;
    return {
      x: from.x + Math.cos(snapped) * distance,
      y: from.y + Math.sin(snapped) * distance,
    };
  };

  const snapPointToSectionLine = (point) => {
    const count = Math.max(1, Number(settings.sections));
    if (count <= 1) return { ...point };
    const center = { x: CANVAS_SIZE / 2, y: CANVAS_SIZE / 2 };
    const dx = point.x - center.x;
    const dy = point.y - center.y;
    const distance = Math.hypot(dx, dy);
    if (distance === 0) return { ...point };
    const angle = Math.atan2(dy, dx);
    const base = getSnapBaseAngle(settings);
    const step = (Math.PI * 2) / count;
    const snapped = Math.round((angle - base) / step) * step + base;
    return {
      x: center.x + Math.cos(snapped) * distance,
      y: center.y + Math.sin(snapped) * distance,
    };
  };

  const drawAltGhost = (point) => {
    const ctx = getGhostContext();
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    const center = { x: CANVAS_SIZE / 2, y: CANVAS_SIZE / 2 };
    const snapped = snapPointToSectionLine(point);

    ctx.save();
    ctx.strokeStyle = 'rgba(72, 224, 197, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(center.x, center.y);
    ctx.lineTo(snapped.x, snapped.y);
    ctx.stroke();

    ctx.fillStyle = 'rgba(72, 224, 197, 0.7)';
    ctx.beginPath();
    ctx.arc(snapped.x, snapped.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const updateSnapIndicator = (event) => {
    const isCtrl = event.ctrlKey || event.metaKey;
    const isShift = event.shiftKey;
    if (isShift && isCtrl) {
      snapInfo.mode = '45';
      snapInfo.angleDeg = 45;
    } else if (isShift) {
      snapInfo.mode = 'free';
      snapInfo.angleDeg = 0;
    } else if (isCtrl) {
      const count = Math.max(1, Number(settings.sections));
      snapInfo.mode = 'sections';
      snapInfo.angleDeg = count > 0 ? 360 / count : 0;
    } else {
      snapInfo.mode = 'none';
      snapInfo.angleDeg = 0;
    }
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

  const startStroke = (event) => {
    activeColor.value = event.button === 2 ? settings.secondaryColor : settings.primaryColor;
    updateCursor(event);
    drawing.value = true;
    startPoint = getPointerPosition(event);
    if (event.altKey) {
      const snappedPoint = snapPointToSectionLine(startPoint);
      lastPoint = snappedPoint;
      smoothPoint = { ...snappedPoint };
      altActive = true;
    } else {
      lastPoint = startPoint;
      smoothPoint = { ...lastPoint };
      altActive = false;
    }
    shiftActive = false;
    shiftPoint = null;
  };

  const moveStroke = (event) => {
    if (!drawing.value) return;
    if (event.shiftKey && startPoint) {
      shiftActive = true;
      const rawPoint = getPointerPosition(event);
      const snap45 = event.ctrlKey || event.metaKey;
      if (snap45) {
        shiftPoint = snapTo45(startPoint, rawPoint);
      } else {
        shiftPoint = rawPoint;
      }
      updateSnapIndicator(event);
      drawGhostSegment(startPoint, shiftPoint);
      return;
    }
    if ((event.ctrlKey || event.metaKey) && startPoint) {
      shiftActive = true;
      const rawPoint = getPointerPosition(event);
      shiftPoint = snapToSections(startPoint, rawPoint);
      updateSnapIndicator(event);
      drawGhostSegment(startPoint, shiftPoint);
      return;
    }
    if (event.altKey) {
      const rawPoint = getPointerPosition(event);
      const snappedPoint = snapPointToSectionLine(rawPoint);
      drawAltGhost(rawPoint);
      if (!altActive) {
        altActive = true;
        lastPoint = snappedPoint;
        smoothPoint = { ...snappedPoint };
        return;
      }
      drawSegment(lastPoint, snappedPoint);
      lastPoint = snappedPoint;
      return;
    }
    if (altActive) {
      altActive = false;
    }
    if (shiftActive) {
      shiftActive = false;
      shiftPoint = null;
      clearGhost();
      updateSnapIndicator(event);
    }
    if (!event.altKey) {
      clearGhost();
    }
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

  const handlePointerMove = (event) => {
    updateCursor(event);
    if (!drawing.value && event.altKey) {
      drawAltGhost(getPointerPosition(event));
    } else if (!drawing.value) {
      clearGhost();
    }
    moveStroke(event);
  };

  const endStroke = () => {
    if (!drawing.value) return;
    drawing.value = false;
    if (shiftActive && startPoint && shiftPoint) {
      drawSegment(startPoint, shiftPoint);
      clearGhost();
    }
    lastPoint = null;
    smoothPoint = null;
    startPoint = null;
    shiftPoint = null;
    shiftActive = false;
    altActive = false;
    updateSnapIndicator({ ctrlKey: false, metaKey: false, shiftKey: false });
    saveState();
  };

  const handlePointerLeave = () => {
    cursor.visible = false;
    clearGhost();
    updateSnapIndicator({ ctrlKey: false, metaKey: false, shiftKey: false });
    endStroke();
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
      const useMirrorTwo = settings.sections === 2 && settings.mirrorForTwo;
      const useMirrorFour = settings.sections === 4 && settings.mirrorForFour;
      const useMirror = useMirrorTwo || useMirrorFour;
      const rotationOffset = useMirror
        ? getMirrorLineAngle(settings)
        : (getSectionRotation(settings) * Math.PI) / 180;
      ctx.strokeStyle = 'rgba(72, 224, 197, 0.18)';
      ctx.beginPath();
      if (useMirrorFour) {
        ctx.moveTo(center, 0);
        ctx.lineTo(center, size);
        ctx.moveTo(0, center);
        ctx.lineTo(size, center);
      } else if (useMirrorTwo) {
        if (settings.mirrorAxis === 'leftRight') {
          ctx.moveTo(center, 0);
          ctx.lineTo(center, size);
        } else {
          ctx.moveTo(0, center);
          ctx.lineTo(size, center);
        }
      } else {
        for (let i = 0; i < settings.sections; i += 1) {
          const angle = rotationOffset + (Math.PI * 2 * i) / settings.sections;
          const x = center + Math.cos(angle) * center;
          const y = center + Math.sin(angle) * center;
          ctx.moveTo(center, center);
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    }

    if (!settings.showGuides || settings.guide === 'none') {
      ctx.restore();
      return;
    }

    const guideRotationValue = Number(settings.guideRotation);
    const guideRotation = (Number.isFinite(guideRotationValue) ? guideRotationValue : 0) *
      (Math.PI / 180);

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

  onMounted(() => {
    renderGuides();
  });

  const isEditableTarget = (target) => {
    if (!target) return false;

    const tag = target.tagName;

    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  };

  const handleKeydown = (event) => {
    if (isEditableTarget(event.target)) return;

    const isModifier = event.ctrlKey || event.metaKey;

    if (!isModifier) return;

    const code = event.code;

    if (code === 'KeyZ' && !event.shiftKey) {
      event.preventDefault();
      undo();
    } else if (code === 'KeyZ' && event.shiftKey) {
      event.preventDefault();
      redo();
    } else if (code === 'KeyY') {
      event.preventDefault();
      redo();
    }
    updateSnapIndicator(event);
  };

  const handleKeyup = (event) => {
    if (isEditableTarget(event.target)) return;
    updateSnapIndicator(event);
  };

  onMounted(() => {
    window.addEventListener('keydown', handleKeydown);
    window.addEventListener('keyup', handleKeyup);
  });

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeydown);
    window.removeEventListener('keyup', handleKeyup);
  });

  watch(
    settings,
    () => {
      renderGuides();
      updateSnapIndicator({ ctrlKey: false, metaKey: false, shiftKey: false });
    },
    { deep: true },
  );

  return {
    CANVAS_SIZE,
    setCanvasEl: (el) => {
      canvasRef.value = el;
    },
    setGuideEl: (el) => {
      guideRef.value = el;
      renderGuides();
    },
    setGhostEl: (el) => {
      ghostRef.value = el;
    },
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
  };
};
