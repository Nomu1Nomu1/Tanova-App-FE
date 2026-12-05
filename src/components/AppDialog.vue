<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { closeDialog, dialogState } from '../services/dialog'

const confirmBtn = ref(null)

watch(
  () => dialogState.open,
  (isOpen) => {
    if (isOpen) nextTick(() => confirmBtn.value?.focus())
  },
)

function onKey(e) {
  if (!dialogState.open) return
  if (e.key === 'Escape') closeDialog(false)
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <Teleport to="body">
    <div v-if="dialogState.open" class="td-backdrop" @mousedown.self="closeDialog(false)">
      <div
        class="td-modal"
        :class="{ 'td-modal--danger': dialogState.tone === 'danger' }"
        role="dialog"
        aria-modal="true"
        aria-labelledby="td-dialog-title"
      >
        <header class="td-head">
          <span class="td-icon" :class="{ 'td-icon--danger': dialogState.tone === 'danger' }" aria-hidden="true">
            <svg v-if="dialogState.tone === 'danger'" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </span>
          <h2 id="td-dialog-title">{{ dialogState.title }}</h2>
          <button type="button" class="td-close" aria-label="Tutup" @click="closeDialog(false)">×</button>
        </header>

        <div class="td-body">
          <p>{{ dialogState.message }}</p>
        </div>

        <footer class="td-foot">
          <button
            v-if="dialogState.mode === 'confirm'"
            type="button"
            class="td-btn td-btn--ghost"
            @click="closeDialog(false)"
          >
            {{ dialogState.cancelText }}
          </button>
          <button
            ref="confirmBtn"
            type="button"
            class="td-btn"
            :class="dialogState.tone === 'danger' ? 'td-btn--danger' : 'td-btn--primary'"
            @click="closeDialog(true)"
          >
            {{ dialogState.confirmText }}
          </button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.td-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(23, 30, 15, 0.4);
  backdrop-filter: blur(1px);
}

.td-modal {
  width: min(420px, 100%);
  background: #fffefb;
  border-radius: 24px;
  box-shadow: 0 20px 50px rgba(40, 60, 10, 0.25);
  overflow: hidden;
  font-family: var(--font-sans, 'Kumbh Sans', system-ui, sans-serif);
}

.td-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid #f3f0d6;
}

.td-icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: none;
  color: #5c7a1a;
  background: #eef5dc;
  border-radius: 10px;
}

.td-icon--danger {
  color: #b3261e;
  background: #fdecea;
}

.td-head h2 {
  flex: 1;
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #2d3f0d;
}

.td-close {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  font-size: 20px;
  line-height: 1;
  color: #2d3f0d;
  background: none;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}

.td-close:hover {
  background: #eef5dc;
}

.td-body {
  padding: 18px 20px;
}

.td-body p {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.55;
  color: #3a442c;
  white-space: pre-line;
}

.td-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 20px;
  border-top: 1px solid #f3f0d6;
}

.td-btn {
  padding: 10px 18px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.15s;
}

.td-btn--ghost {
  color: #3a442c;
  background: #fff;
  border: 1px solid #e5e2c8;
}

.td-btn--ghost:hover {
  background: #f7f5e8;
}

.td-btn--primary {
  color: #fff;
  background: var(--green-500, #93ba39);
  border: 0;
}

.td-btn--primary:hover {
  background: var(--bg-brand, #789e29);
}

.td-btn--danger {
  color: #fff;
  background: #d93025;
  border: 0;
}

.td-btn--danger:hover {
  background: #b3261e;
}
</style>
