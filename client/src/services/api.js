import axios from 'axios'
import { getToken } from '../utils/storage'
import { API_BASE_URL } from '../utils/apiBaseUrl'

const api = axios.create({
  baseURL: API_BASE_URL,
})

// Runs before every request: attaches the login token if we have one
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default api