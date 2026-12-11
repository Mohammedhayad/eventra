const isLoopbackHost = (hostname) =>
  hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1'

const configuredApiUrl = import.meta.env.VITE_API_URL || '/api'
const parsedApiUrl = new URL(configuredApiUrl, window.location.origin)
const useLocalNetworkProxy =
  Boolean(import.meta.env.VITE_API_URL) &&
  isLoopbackHost(parsedApiUrl.hostname) &&
  !isLoopbackHost(window.location.hostname)

const configuredApiBaseUrl =
  import.meta.env.VITE_API_URL && !useLocalNetworkProxy
    ? parsedApiUrl.toString().replace(/\/$/, '')
    : '/api'

export const API_BASE_URL = configuredApiBaseUrl
export const API_ORIGIN = useLocalNetworkProxy
  ? window.location.origin
  : parsedApiUrl.origin
