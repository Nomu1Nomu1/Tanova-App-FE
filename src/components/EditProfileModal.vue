<script setup>
import { nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { api } from '../services/api'

const props = defineProps({
  user: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['close', 'saved'])

function normalizeLocalPhone(value) {
  let digits = String(value || '').replace(/\D/g, '')
  if (digits.startsWith('62')) digits = digits.slice(2)
  else if (digits.startsWith('0')) digits = digits.slice(1)
  return digits
}

const form = reactive({
  name: props.user?.name || '',
  username: props.user?.username || '',
  email: props.user?.email || '',
  phone: normalizeLocalPhone(props.user?.phone),
  current_password: '',
})

const isSaving = ref(false)
const errorMsg = ref('')
const showConfirmModal = ref(false)
const confirmError = ref('')
const pendingBody = ref(null)
const confirmPassInput = ref(null)

function buildChangedBody() {
  const body = {}
  const fields = ['name', 'username', 'email']
  for (const key of fields) {
    const value = form[key].trim()
    if (value !== (props.user?.[key] || '')) body[key] = value
  }
  const localPhone = normalizeLocalPhone(form.phone)
  const fullPhone = localPhone ? `+62${localPhone}` : ''
  if (fullPhone !== (props.user?.phone || '')) body.phone = fullPhone
  return body
}

async function onSave() {
  errorMsg.value = ''

  if (!form.username.trim() || !form.email.trim()) {
    errorMsg.value = 'Username dan email wajib diisi.'
    return
  }

  // Kirim hanya field yang berubah
  const body = buildChangedBody()
  if (Object.keys(body).length === 0) {
    emit('close')
    return
  }

  // Minta konfirmasi password saat ini melalui modal terpisah
  pendingBody.value = body
  form.current_password = ''
  confirmError.value = ''
  showConfirmModal.value = true
  await nextTick()
  confirmPassInput.value?.focus()
}

function closeConfirmModal() {
  if (isSaving.value) return
  showConfirmModal.value = false
  form.current_password = ''
  confirmError.value = ''
}

async function onConfirmSave() {
  confirmError.value = ''

  // Backend mewajibkan password saat ini untuk setiap perubahan profil
  if (!form.current_password) {
    confirmError.value = 'Password saat ini wajib diisi untuk menyimpan perubahan.'
    return
  }

  try {
    isSaving.value = true
    await api.patchMe({
      ...pendingBody.value,
      current_password: form.current_password,
    })

    const fresh = await api.getMe()
    localStorage.setItem('tanova_user', JSON.stringify(fresh))
    emit('saved', fresh)
    showConfirmModal.value = false
    emit('close')
  } catch (error) {
    confirmError.value = error.message || 'Gagal menyimpan perubahan.'
  } finally {
    isSaving.value = false
  }
}

function onKey(e) {
  if (e.key !== 'Escape') return
  if (showConfirmModal.value) closeConfirmModal()
  else emit('close')
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <Teleport to="body">
    <div class="overlay" @mousedown.self="emit('close')">
      <form class="modal" role="dialog" aria-labelledby="edit-profile-title" @submit.prevent="onSave">
        <header class="modal__head">
          <h2 id="edit-profile-title">
            <span class="modal__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </span>
            Edit Informasi Akun
          </h2>
          <button type="button" class="modal__close" aria-label="Tutup" @click="emit('close')">×</button>
        </header>

        <div class="modal__body">
          <div class="field">
            <label for="ep-name">Nama Lengkap</label>
            <input id="ep-name" v-model="form.name" type="text" />
          </div>

          <div class="grid">
            <div class="field">
              <label for="ep-username">Username</label>
              <input id="ep-username" v-model="form.username" type="text" autocomplete="username" required />
            </div>
            <div class="field">
              <label for="ep-email">Email</label>
              <input id="ep-email" v-model="form.email" type="email" autocomplete="email" required />
            </div>
          </div>

          <div class="field">
            <label for="ep-phone">Nomor Telepon</label>
            <div class="phone-group">
              <span class="phone-prefix" aria-hidden="true">+62</span>
              <input
                id="ep-phone"
                :value="form.phone"
                type="tel"
                inputmode="numeric"
                placeholder="81234567890"
                @input="form.phone = normalizeLocalPhone($event.target.value)"
              />
            </div>
          </div>

          <p v-if="errorMsg" class="error" role="alert">{{ errorMsg }}</p>
        </div>

        <footer class="modal__foot">
          <button type="button" class="btn-cancel" @click="emit('close')">Batal</button>
          <button type="submit" class="btn-save">Simpan Perubahan</button>
        </footer>
      </form>
    </div>

    <div v-if="showConfirmModal" class="overlay overlay--confirm" @mousedown.self="closeConfirmModal">
      <form class="modal modal--confirm" role="dialog" aria-labelledby="confirm-profile-title" @submit.prevent="onConfirmSave">
        <header class="modal__head">
          <h2 id="confirm-profile-title">
            <span class="modal__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </span>
            Konfirmasi Password
          </h2>
          <button type="button" class="modal__close" aria-label="Tutup" :disabled="isSaving" @click="closeConfirmModal">×</button>
        </header>

        <div class="modal__body">
          <p class="confirm-desc">
            Masukkan password akun Anda saat ini untuk menyimpan perubahan informasi profil.
          </p>

          <div class="field">
            <label for="ep-pass">Password saat ini</label>
            <input
              id="ep-pass"
              ref="confirmPassInput"
              v-model="form.current_password"
              type="password"
              autocomplete="current-password"
              placeholder="Masukkan password akun Anda"
              required
            />
          </div>

          <p v-if="confirmError" class="error" role="alert">{{ confirmError }}</p>
        </div>

        <footer class="modal__foot">
          <button type="button" class="btn-cancel" :disabled="isSaving" @click="closeConfirmModal">Kembali</button>
          <button type="submit" class="btn-save" :disabled="isSaving">
            {{ isSaving ? 'Menyimpan...' : 'Konfirmasi & Simpan' }}
          </button>
        </footer>
      </form>
    </div>
  </Teleport>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(23, 30, 15, 0.2);
  backdrop-filter: blur(1px);
}

.modal {
  width: min(560px, 100%);
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  background: #fffefb;
  border-radius: 24px;
  box-shadow: 0 20px 50px rgba(40, 60, 10, 0.25);
  font-family: var(--font-sans, 'Kumbh Sans', system-ui, sans-serif);
  color: #2d3f0d;
}

.modal__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-bottom: 1px solid #f3f0d6;
}
.modal__head h2 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: #2d3f0d;
}
.modal__icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: none;
  color: #5c7a1a;
  background: #eef5dc;
  border-radius: 10px;
}
.modal__close {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  font-size: 22px;
  line-height: 1;
  color: #2d3f0d;
  background: none;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}
.modal__close:hover {
  background: #eef5dc;
}

.modal__body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 20px 22px;
}

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
@media (max-width: 480px) {
  .grid {
    grid-template-columns: 1fr;
  }
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.field label {
  font-size: 13px;
  font-weight: 700;
  color: #333;
}
.opt {
  font-weight: 400;
  color: #888;
}
.field input {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  font: inherit;
  font-size: 14px;
  background: #fff;
  border: 1px solid #e5e2c8;
  border-radius: 10px;
}
.field input:focus {
  border-color: var(--green-500, #93ba39);
  outline: none;
  box-shadow: 0 0 0 3px rgba(147, 186, 57, 0.2);
}

.phone-group {
  display: flex;
  align-items: stretch;
  border: 1px solid #e5e2c8;
  border-radius: 10px;
  background: #fff;
  overflow: hidden;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.phone-group:focus-within {
  border-color: var(--green-500, #93ba39);
  box-shadow: 0 0 0 3px rgba(147, 186, 57, 0.2);
}
.phone-prefix {
  display: flex;
  align-items: center;
  padding: 0 12px;
  font-size: 14px;
  font-weight: 700;
  color: #5c7a1a;
  background: #eef5dc;
  border-right: 1px solid #e5e2c8;
  user-select: none;
}
.phone-group input {
  flex: 1;
  min-width: 0;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}
.phone-group input:focus {
  box-shadow: none;
}

.error {
  margin: 0;
  padding: 9px 12px;
  font-size: 13px;
  color: #b3261e;
  background: #fdecea;
  border-radius: 8px;
}

.overlay--confirm {
  z-index: 110;
  background: rgba(23, 30, 15, 0.35);
}

.modal--confirm {
  width: min(420px, 100%);
}

.confirm-desc {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: #556146;
}

.modal__foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 20px;
  border-top: 1px solid #f3f0d6;
}
.btn-cancel,
.btn-save {
  padding: 10px 18px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  border-radius: 10px;
  cursor: pointer;
}
.btn-cancel {
  color: #3a442c;
  background: #fff;
  border: 1px solid #e5e2c8;
}
.btn-cancel:hover {
  background: #f7f5e8;
}
.btn-save {
  color: #fff;
  background: var(--green-500, #93ba39);
  border: 0;
}
.btn-save:hover:not(:disabled) {
  background: var(--bg-brand, #789e29);
}
.btn-save:disabled {
  opacity: 0.6;
  cursor: wait;
}
</style>