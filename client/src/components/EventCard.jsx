import { Link } from 'react-router-dom'
import EventBanner from './EventBanner'
import './EventCard.css'

function EventCard({ event }) {
  const formattedDate = new Date(event.date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  const isFree = !event.registrationFee

  return (
    <div className="event-card">
      <EventBanner event={event} />
      <div className="event-body">
        <h3>{event.title}</h3>
        <p className="event-meta">📅 {formattedDate} · {event.time}</p>
        <p className="event-meta">📍 {event.venue}</p>
        <p className="event-meta">
          {event.participationType === 'team'
            ? `Team · ${event.minTeamSize}–${event.maxTeamSize} members`
            : 'Individual'}
        </p>
        <p className="event-desc">{event.description}</p>
        <div className="event-footer">
          <span className={isFree ? 'badge badge-free' : 'badge badge-paid'}>
            {isFree ? 'Free' : `₹${event.registrationFee}`}
          </span>
          <Link to={`/events/${event._id}`} className="card-btn">
            View details
          </Link>
        </div>
      </div>
    </div>
  )
}

export default EventCard