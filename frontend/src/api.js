import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({ baseURL: BASE_URL })

// Attach JWT token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ── Auth ──────────────────────────────────────────────────────────────────────
export const signup = (email, password) =>
  api.post('/auth/signup', { email, password })

export const login = (email, password) =>
  api.post('/auth/login', { email, password })

// ── Wallet ────────────────────────────────────────────────────────────────────
export const getWallet = () => api.get('/wallet')

// ── Payment ───────────────────────────────────────────────────────────────────
export const createOrder = (amount) =>
  api.post('/payment/create-order', { amount })

export const verifyPayment = (data) =>
  api.post('/payment/verify', data)

// ── Transactions ──────────────────────────────────────────────────────────────
export const getTransactions = () => api.get('/transactions')

export default api
