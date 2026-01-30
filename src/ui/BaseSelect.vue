<script setup>
const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue']);

const onChange = (event) => {
  emit('update:modelValue', event.target.value);
};
</script>

<template>
  <div
    class="ui-select"
    :class="{ 'ui-select--disabled': disabled }"
  >
    <select
      :value="modelValue"
      :disabled="disabled"
      @change="onChange"
    >
      <slot />
    </select>
    <span
      class="ui-select__icon"
      aria-hidden="true"
      >▾</span
    >
  </div>
</template>

<style scoped>
.ui-select {
  position: relative;
  display: inline-flex;
  width: 100%;
}

.ui-select select {
  appearance: none;
  width: 100%;
  min-height: 42px;
  padding: 10px 38px 10px 14px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: #101521;
  color: var(--text);
  font-size: 14px;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease;
}

.ui-select select:focus {
  outline: none;
  border-color: rgba(255, 255, 255, 0.3);
  box-shadow: 0 0 0 3px rgba(72, 224, 197, 0.18);
}

.ui-select__icon {
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--muted);
  pointer-events: none;
  font-size: 12px;
}

.ui-select select option {
  background: #101521;
  color: var(--text);
}

.ui-select--disabled select {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
