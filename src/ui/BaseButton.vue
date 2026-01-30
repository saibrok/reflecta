<script setup>
defineProps({
  variant: { type: String, default: 'primary' },
  size: { type: String, default: 'md' },
  type: { type: String, default: 'button' },
  disabled: { type: Boolean, default: false },
});
</script>

<template>
  <button
    class="ui-button"
    :class="[`ui-button--${variant}`, `ui-button--${size}`]"
    :type="type"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>

<style scoped>
.ui-button {
  border: 1px solid transparent;
  border-radius: 999px;
  padding: 10px 18px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease,
    border-color 0.15s ease;
  color: var(--text);
}

.ui-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ui-button--primary {
  background: linear-gradient(130deg, var(--accent), #ff9d6d);
  box-shadow: 0 10px 20px rgba(255, 122, 89, 0.28);
}

.ui-button--primary:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 14px 24px rgba(255, 122, 89, 0.35);
}

.ui-button--ghost {
  background: transparent;
  border-color: var(--border);
  color: var(--text);
}

.ui-button--ghost:hover:not(:disabled) {
  border-color: rgba(255, 255, 255, 0.24);
}

.ui-button--md {
  min-height: 42px;
}

.ui-button--sm {
  min-height: 34px;
  padding: 8px 14px;
  font-size: 13px;
}
</style>
