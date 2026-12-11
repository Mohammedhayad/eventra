import { useState } from 'react'
import { getEventBannerUrl } from '../utils/eventBannerUrl'
import './EventBanner.css'

function EventBanner({ event, className = '' }) {
  const imageUrl = getEventBannerUrl(event.bannerUrl || event.imageUrl)
  const [failedUrl, setFailedUrl] = useState('')

  return (
    <div className={`event-banner-media ${className}`}>
      {imageUrl && failedUrl !== imageUrl ? (
        <img
          src={imageUrl}
          alt={`${event.title} banner`}
          onError={() => setFailedUrl(imageUrl)}
        />
      ) : (
        <div className="event-banner-fallback">
          <span>{event.category || 'Eventra event'}</span>
        </div>
      )}
    </div>
  )
}

export default EventBanner
