<script setup>
import { computed } from 'vue';

const props = defineProps({
  modelValue: { type: [Number, String], default: 0 },
  min: { type: [Number, String], default: 0 },
  max: { type: [Number, String], default: 100 },
  step: { type: [Number, String], default: 1 },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue']);

const onInput = (event) => {
  emit('update:modelValue', Number(event.target.value));
};

const progress = computed(() => {
  const min = Number(props.min);
  const max = Number(props.max);
  const value = Number(props.modelValue);
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return 0;
  const clamped = Math.min(max, Math.max(min, value));
  return ((clamped - min) / (max - min)) * 100;
});
</script>

<template>
  <div
    class="ui-range"
    :style="{ '--range-percent': `${progress}%` }"
  >
    <input
      type="range"
      :value="modelValue"
      :min="min"
      :max="max"
      :step="step"
      :disabled="disabled"
      @input="onInput"
    />
  </div>
</template>

<style scoped>
.ui-range input {
  width: 100%;
  appearance: none;
  background: linear-gradient(
    to right,
    rgba(72, 224, 197, 0.85) 0%,
    rgba(72, 224, 197, 0.85) var(--range-percent),
    rgba(255, 255, 255, 0.12) var(--range-percent),
    rgba(255, 255, 255, 0.12) 100%
  );
  border-radius: 999px;
  cursor: pointer;
}

.ui-range input:focus {
  outline: none;
}

.ui-range input::-webkit-slider-runnable-track {
  height: 6px;
  border-radius: 999px;
  background: transparent;
}

.ui-range input::-webkit-slider-thumb {
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--accent-2);
  margin-top: -6px;
  box-shadow: 0 6px 16px rgba(72, 224, 197, 0.4);
}

.ui-range input::-moz-range-track {
  height: 6px;
  border-radius: 999px;
  background: transparent;
}

.ui-range input::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--accent-2);
  border: none;
}

.ui-range input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
