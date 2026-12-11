const API_ORIGIN = new URL(
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  window.location.origin
).origin

export const getEventBannerUrl = (bannerUrl) => {
  if (!bannerUrl) return ''

  try {
    return new URL(bannerUrl, API_ORIGIN).toString()
  } catch {
    return ''
  }
}
