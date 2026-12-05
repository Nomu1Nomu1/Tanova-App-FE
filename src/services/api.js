const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

let refreshPromise = null

function clearAuthStorage() {
  localStorage.removeItem('tanova_token')
  localStorage.removeItem('tanova_refresh_token')
  localStorage.removeItem('tanova_user')
  window.dispatchEvent(new Event('tanova:unauthorized'))
}

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise

  const refreshToken = localStorage.getItem('tanova_refresh_token')
  if (!refreshToken) {
    clearAuthStorage()
    return null
  }

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      })
      if (!res.ok) {
        clearAuthStorage()
        return null
      }
      const data = await res.json()
      const newToken = data.access_token || data.token
      if (newToken) localStorage.setItem('tanova_token', newToken)
      if (data.refresh_token) localStorage.setItem('tanova_refresh_token', data.refresh_token)
      return newToken || null
    } catch {
      return null
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

async function authFetch(url, options = {}, { allowRefresh = true } = {}) {
  const buildHeaders = () => {
    const headers = { ...options.headers }
    const token = localStorage.getItem('tanova_token')
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    return headers
  }

  let response = await fetch(url, { ...options, headers: buildHeaders() })

  if (response.status === 401 && allowRefresh && !options.signal?.aborted) {
    const newToken = await refreshAccessToken()
    if (newToken) {
      response = await fetch(url, { ...options, headers: buildHeaders() })
    }
  }

  return response
}

async function request(endpoint, options = {}) {
  const headers = {}

  if (options.body) {
    headers['Content-Type'] = 'application/json'
  }

  if (options.headers) {
    Object.assign(headers, options.headers)
  }

  const isAuthRoute = endpoint.startsWith('/auth/') && endpoint !== '/auth/change-password'

  try {
    const response = await authFetch(
      `${API_BASE_URL}${endpoint}`,
      { ...options, headers },
      { allowRefresh: !isAuthRoute },
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(
        errorData.message ||
        errorData.detail ||
        `Terjadi kesalahan server: ${response.status}`,
      )
    }

    if (response.status === 204) return null

    return response.json()
  } catch (error) {
    console.error('API Request Error:', error)
    throw error
  }
}

export const api = {
  // AUTH
  async login(credentials) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    })
  },

  async refreshToken(refreshToken) {
    return request('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
  },

  async forgotPassword(email) {
    return request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
  },

  async resetPassword(email, otp, newPassword) {
    return request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, otp, new_password: newPassword }),
    })
  },

  // USERS
  async getMe() {
    return request('/users/me')
  },

  // Ubah profil akun sendiri: name, username, email, phone, current_password
  async patchMe(data) {
    return request('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  },

  async getUsers() {
    return request('/users')
  },

  async createUser(userData) {
    return request('/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    })
  },

  async patchUser(id, userData) {
    return request(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(userData),
    })
  },

  async updateUser(id, userData) {
    return this.patchUser(id, userData)
  },

  async resetUserPassword(id, passwordData) {
    return request(`/users/${id}/password`, {
      method: 'PUT',
      body: JSON.stringify(passwordData),
    })
  },

  async deleteUser(id) {
    return request(`/users/${id}`, {
      method: 'DELETE',
    })
  },

  async assignUserGreenhouses(id, greenhouseIds) {
    return request(`/users/${id}/greenhouses`, {
      method: 'PUT',
      body: JSON.stringify({ greenhouse_ids: greenhouseIds }),
    })
  },

  // GREENHOUSES
  async getGreenhouses() {
    return request('/greenhouses')
  },

  async createGreenhouse(data) {
    return request('/greenhouses', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async patchGreenhouse(id, data) {
    return request(`/greenhouses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  },

  async deleteGreenhouse(id) {
    return request(`/greenhouses/${id}`, {
      method: 'DELETE',
    })
  },

  // DEVICES
  async getDevices() {
    return request('/devices')
  },

  async addDevice(deviceData) {
    return request('/devices', {
      method: 'POST',
      body: JSON.stringify(deviceData),
    })
  },

  async patchDevice(id, deviceData) {
    return request(`/devices/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(deviceData),
    })
  },

  async deleteDevice(id) {
    return request(`/devices/${id}`, {
      method: 'DELETE',
    })
  },

  // THINGSBOARD CONNECTION
  async testDeviceConnection(data) {
    return request('/devices/connection/test', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  async testSavedDeviceConnection(id) {
    return request(`/devices/${id}/connection/test`, {
      method: 'POST',
    })
  },

  async updateDeviceConnection(id, data) {
    return request(`/devices/${id}/connection`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  // DASHBOARD OVERVIEW
  async getDashboardOverview(deviceId) {
    const params = new URLSearchParams()

    if (deviceId) {
      params.set('device_id', deviceId)
    }

    const query = params.toString()
    return request(`/dashboard/overview${query ? `?${query}` : ''}`)
  },

  // DASHBOARD REALTIME SSE
  async getDashboardStream(deviceId, signal, interval = 5) {
    const token = localStorage.getItem('tanova_token')

    if (!token) {
      throw new Error('Token autentikasi tidak ditemukan. Silakan login ulang.')
    }

    const params = new URLSearchParams({
      device_id: deviceId,
      interval: String(interval),
    })

    return authFetch(`${API_BASE_URL}/dashboard/stream?${params.toString()}`, {
      method: 'GET',
      headers: {
        Accept: 'text/event-stream',
      },
      signal,
    })
  },

  // TELEMETRY HISTORY
  async getTelemetryHistory(deviceId, options = {}) {
    const params = new URLSearchParams({
      device_id: deviceId,
    })

    if (options.metrics) params.set('metrics', options.metrics)
    if (options.from) params.set('from', options.from)
    if (options.to) params.set('to', options.to)
    if (options.interval) params.set('interval', options.interval)
    if (options.agg) params.set('agg', options.agg)
    if (options.limit) params.set('limit', String(options.limit))

    return request(`/telemetry/history?${params.toString()}`)
  },

  // ACTUATORS CONTROL
  async controlActuator(actuatorId, payload) {
    return request(`/actuators/${actuatorId}/control`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async setDeviceMode(deviceId, mode) {
    return request(`/devices/${deviceId}/mode`, {
      method: 'PUT',
      body: JSON.stringify({ mode }),
    })
  },

  // CALIBRATIONS
  async getCalibrations(deviceId, greenhouseId) {
    const params = new URLSearchParams()
    if (deviceId) params.set('device_id', deviceId)
    if (greenhouseId) params.set('greenhouse_id', greenhouseId)
    const query = params.toString()
    return request(`/calibrations${query ? `?${query}` : ''}`)
  },

  // ALERTS & NOTIFICATIONS
  async getAlertNotifications(options = {}) {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(options)) {
      if (v !== undefined && v !== null && v !== '') {
        params.set(k, String(v))
      }
    }
    const query = params.toString()
    return request(`/alerts/notifications${query ? `?${query}` : ''}`)
  },

  async createAlertRule(ruleData) {
    return request('/alerts/rules', {
      method: 'POST',
      body: JSON.stringify(ruleData),
    })
  },

  async deleteAlertNotification(id) {
    return request(`/alerts/notifications/${id}`, {
      method: 'DELETE',
    })
  },

  async clearAlertNotifications(greenhouseId) {
    const query = greenhouseId ? `?${new URLSearchParams({ greenhouse_id: greenhouseId })}` : ''
    return request(`/alerts/notifications${query}`, {
      method: 'DELETE',
    })
  },

  // ACTIVITY LOGS
  async getActivityLogs(options = {}) {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(options)) {
      if (v !== undefined && v !== null && v !== '') {
        params.set(k, String(v))
      }
    }
    const query = params.toString()
    return request(`/activity-logs${query ? `?${query}` : ''}`)
  },

  async exportActivityLogs(options = {}) {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(options)) {
      if (v !== undefined && v !== null && v !== '') {
        params.set(k, String(v))
      }
    }
    const query = params.toString()
    const res = await authFetch(`${API_BASE_URL}/activity-logs/export${query ? `?${query}` : ''}`)
    if (!res.ok) throw new Error('Gagal mengekspor log aktivitas.')
    return res.blob()
  },

  // TELEMETRY EXPORT
  async exportTelemetryCsv(deviceId, options = {}) {
    const params = new URLSearchParams({ device_id: deviceId })
    for (const [k, v] of Object.entries(options)) {
      if (v !== undefined && v !== null && v !== '') {
        params.set(k, String(v))
      }
    }
    const res = await authFetch(`${API_BASE_URL}/telemetry/export?${params.toString()}`)
    if (!res.ok) throw new Error('Gagal mengekspor data telemetri.')
    return res.blob()
  },

  // AI DIAGNOSES & RECOMMENDATIONS
  async getAiDiagnoses(options = {}) {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(options)) {
      if (v !== undefined && v !== null && v !== '') {
        params.set(k, String(v))
      }
    }
    const query = params.toString()
    return request(`/ai/diagnoses${query ? `?${query}` : ''}`)
  },

  async getAiRecommendations(options = {}) {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(options)) {
      if (v !== undefined && v !== null && v !== '') {
        params.set(k, String(v))
      }
    }
    const query = params.toString()
    return request(`/ai/recommendations${query ? `?${query}` : ''}`)
  },
}