<script setup>
defineProps({
  modelValue: { type: String, default: '#ffffff' },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue']);

const onInput = (event) => {
  emit('update:modelValue', event.target.value);
};
</script>

<template>
  <label
    class="ui-color"
    :class="{ 'ui-color--disabled': disabled }"
  >
    <input
      type="color"
      :value="modelValue"
      :disabled="disabled"
      @input="onInput"
    />
    <span
      class="ui-color__swatch"
      :style="{ backgroundColor: modelValue }"
    ></span>
    <span class="ui-color__value">{{ modelValue }}</span>
  </label>
</template>

<style scoped>
.ui-color {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: rgba(255, 255, 255, 0.04);
  cursor: pointer;
  min-height: 42px;
}

.ui-color input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.ui-color__swatch {
  width: 24px;
  height: 24px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
}

.ui-color__value {
  font-size: 12px;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.ui-color--disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
