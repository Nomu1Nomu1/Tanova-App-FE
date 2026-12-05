import { reactive } from 'vue'

export const dialogState = reactive({
  open: false,
  mode: 'alert', // 'alert' | 'confirm'
  title: '',
  message: '',
  confirmText: 'OK',
  cancelText: 'Batal',
  tone: 'info', // 'info' | 'danger'
  resolve: null,
})

function openDialog(opts) {
  // Tutup dialog sebelumnya jika masih terbuka agar promise tidak menggantung.
  if (dialogState.resolve) dialogState.resolve(false)
  return new Promise((resolve) => {
    Object.assign(dialogState, {
      open: true,
      mode: opts.mode || 'alert',
      title: opts.title || (opts.mode === 'confirm' ? 'Konfirmasi' : 'Informasi'),
      message: String(opts.message || ''),
      confirmText: opts.confirmText || (opts.mode === 'confirm' ? 'Ya, Lanjutkan' : 'OK'),
      cancelText: opts.cancelText || 'Batal',
      tone: opts.tone || 'info',
      resolve,
    })
  })
}

export function closeDialog(result) {
  const res = dialogState.resolve
  dialogState.open = false
  dialogState.resolve = null
  if (res) res(Boolean(result))
}

export function showAlert(message, title = 'Informasi', tone = 'info') {
  return openDialog({ mode: 'alert', message, title, tone })
}

export function showConfirm(message, title = 'Konfirmasi', opts = {}) {
  return openDialog({ mode: 'confirm', message, title, ...opts })
}
