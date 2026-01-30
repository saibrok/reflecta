<script setup>
defineProps({
  modelValue: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue']);

const onChange = (event) => {
  emit('update:modelValue', event.target.checked);
};
</script>

<template>
  <label
    class="ui-toggle"
    :class="{ 'ui-toggle--disabled': disabled }"
  >
    <input
      type="checkbox"
      :checked="modelValue"
      :disabled="disabled"
      @change="onChange"
    />
    <span class="ui-toggle__track">
      <span class="ui-toggle__thumb"></span>
    </span>
    <span
      v-if="$slots.default"
      class="ui-toggle__label"
      ><slot
    /></span>
  </label>
</template>

<style scoped>
.ui-toggle {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  color: var(--text);
  cursor: pointer;
  user-select: none;
}

.ui-toggle input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.ui-toggle__track {
  width: 44px;
  height: 26px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid var(--border);
  display: inline-flex;
  align-items: center;
  padding: 3px;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;
}

.ui-toggle__thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--text);
  transform: translateX(0);
  transition:
    transform 0.2s ease,
    background 0.2s ease;
}

.ui-toggle input:checked + .ui-toggle__track {
  background: rgba(72, 224, 197, 0.25);
  border-color: rgba(72, 224, 197, 0.55);
}

.ui-toggle input:checked + .ui-toggle__track .ui-toggle__thumb {
  transform: translateX(18px);
  background: var(--accent-2);
}

.ui-toggle--disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.ui-toggle__label {
  color: var(--muted);
}
</style>
