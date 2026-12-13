import { useEffect, useState } from 'react'
import api from '../services/api'

const formatMoney = (amount) => `₹${amount.toLocaleString('en-IN')}`

function EventAnalyticsPanel({ events }) {
  const [selectedEventIdState, setSelectedEventId] = useState('')
  const [result, setResult] = useState(null)
  const selectedEventId = events.some(
    (event) => String(event._id) === selectedEventIdState
  )
    ? selectedEventIdState
    : String(events[0]?._id || '')

  useEffect(() => {
    if (!selectedEventId) return undefined

    let active = true
    api.get(`/events/${selectedEventId}/analytics`)
      .then((response) => {
        if (active) {
          setResult({
            eventId: selectedEventId,
            analytics: response.data,
            error: '',
          })
        }
      })
      .catch((err) => {
        if (active) {
          setResult({
            eventId: selectedEventId,
            analytics: null,
            error: err.response?.data?.message || 'Could not load event analytics.',
          })
        }
      })

    return () => {
      active = false
    }
  }, [selectedEventId])

  const currentResult = result?.eventId === selectedEventId ? result : null
  const analytics = currentResult?.analytics
  const loading = Boolean(selectedEventId) && !currentResult
  const error = currentResult?.error

  if (!events.length) {
    return <p>No events available for analytics.</p>
  }

  const stats = analytics
    ? [
        { label: 'Registrations', value: analytics.totalRegistrations },
        { label: 'Checked in', value: analytics.checkedInCount },
        { label: 'Not checked in', value: analytics.notCheckedInCount },
        { label: 'Attendance rate', value: `${analytics.attendanceRate.toFixed(1)}%` },
        { label: 'Participants', value: analytics.totalParticipants },
        { label: 'Revenue', value: formatMoney(analytics.revenueCollected) },
      ]
    : []

  return (
    <section className="panel">
      <div className="admin-toolbar">
        <h3>Event analytics</h3>
        <label htmlFor="event-analytics-selector">Event</label>
        <select
          id="event-analytics-selector"
          className="admin-select"
          value={selectedEventId}
          onChange={(event) => setSelectedEventId(event.target.value)}
        >
          {events.map((event) => (
            <option key={event._id} value={event._id}>{event.title}</option>
          ))}
        </select>
      </div>

      {analytics && (
        <p className="admin-subtitle">
          {analytics.event.status} · {analytics.event.participationType} ·{' '}
          {analytics.event.fee ? formatMoney(analytics.event.fee) : 'Free'}
        </p>
      )}
      {loading && <p>Loading event analytics...</p>}
      {error && <p className="alert alert-error">{error}</p>}

      {!loading && analytics && (
        <div className="stat-grid">
          {stats.map((stat) => (
            <div className="stat-card" key={stat.label}>
              <div className="stat-label">{stat.label}</div>
              <div className="stat-value">{stat.value}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default EventAnalyticsPanel
