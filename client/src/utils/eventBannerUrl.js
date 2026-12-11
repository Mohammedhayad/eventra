import { API_ORIGIN } from './apiBaseUrl'

export const getEventBannerUrl = (bannerUrl) => {
  if (!bannerUrl) return ''

  try {
    return new URL(bannerUrl, API_ORIGIN).toString()
  } catch {
    return ''
  }
}
