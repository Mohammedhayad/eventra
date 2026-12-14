import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../services/api'
import useAuth from '../hooks/useAuth'
import useEventCodeSession from '../hooks/useEventCodeSession'
import EventCodeGate from '../components/EventCodeGate'
import EventExportControl from '../components/EventExportControl'
import './Admin.css'

const formatMoney = (amount) =>
  `₹${Number(amount || 0).toLocaleString('en-IN')}`

function AdminAnalytics() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedEventId = searchParams.get('eventId') || ''
  const [events, setEvents] = useState([])
  const [eventsLoading, setEventsLoading] = useState(true)
  const [eventsError, setEventsError] = useState('')
  const [analyticsResult, setAnalyticsResult] = useState(null)
  const manageableEvents = events.filter(
    (event) =>
      user?.role === 'admin' ||
      String(event.createdBy?._id || event.createdBy) === String(user?._id)
  )
  const selectedEvent = manageableEvents.find((event) => event._id === selectedEventId)
  const eventId = selectedEvent?._id || ''
  const session = useEventCodeSession(eventId || 'admin-analytics-none')
  const { isUnlocked, lock, token } = session

  useEffect(() => {
    let active = true

    const fetchEvents = async () => {
      try {
        const response = await api.get('/events')
        if (active) setEvents(response.data.events)
      } catch {
        if (active) setEventsError('Could not load events.')
      } finally {
        if (active) setEventsLoading(false)
      }
    }

    fetchEvents()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!eventId || !isUnlocked) return undefined

    let active = true
    const fetchAnalytics = async () => {
      try {
        const response = await api.get(`/events/${eventId}/analytics`, {
          headers: { 'X-Event-Pin-Token': token },
        })
        if (active) {
          setAnalyticsResult({
            eventId,
            token,
            data: response.data,
            error: '',
          })
        }
      } catch (error) {
        if (!active) return
        if (error.response?.status === 401 || error.response?.status === 403) {
          lock('Event PIN verification expired or was denied. Enter the 6-Digit Event PIN again.')
          return
        }
        setAnalyticsResult({
          eventId,
          token,
          data: null,
          error: error.response?.data?.message || 'Could not load event analytics.',
        })
      }
    }

    fetchAnalytics()
    return () => {
      active = false
    }
  }, [eventId, isUnlocked, lock, token])

  const currentResult =
    analyticsResult?.eventId === eventId && analyticsResult?.token === token
      ? analyticsResult
      : null

  const handleEventChange = (event) => {
    const nextEventId = event.target.value
    setSearchParams(nextEventId ? { eventId: nextEventId } : {}, { replace: true })
  }

  return (
    <div>
      <div className="admin-header">
        <div>
          <h2>Event Analytics</h2>
          <p className="admin-subtitle">View metrics for one event at a time.</p>
        </div>
      </div>

      <div className="admin-toolbar">
        <label htmlFor="analytics-event">Event</label>
        <select
          id="analytics-event"
          className="admin-select"
          value={eventId}
          onChange={handleEventChange}
          disabled={eventsLoading || manageableEvents.length === 0}
        >
          <option value="">Select an event</option>
          {manageableEvents.map((event) => (
            <option key={event._id} value={event._id}>{event.title}</option>
          ))}
        </select>
      </div>

      {eventsError && <p className="alert alert-error">{eventsError}</p>}
      {eventsLoading && <p>Loading events...</p>}
      {!eventsLoading && !eventsError && manageableEvents.length === 0 && (
        <p className="empty-state">There are no events available to analyze.</p>
      )}
      {!eventsLoading && manageableEvents.length > 0 && !eventId && (
        <p className="empty-state">Select an event to view its analytics.</p>
      )}

      {eventId && (
        <EventCodeGate eventId={eventId} session={session}>
          <div className="admin-toolbar">
            <button type="button" className="csv-btn" onClick={() => lock()}>
              Lock Event
            </button>
            {selectedEvent && (
              <EventExportControl event={selectedEvent} session={session} />
            )}
          </div>
          {!currentResult && <p>Loading event analytics...</p>}
          {currentResult?.error && (
            <p className="alert alert-error">{currentResult.error}</p>
          )}
          {currentResult?.data && (
            <>
              <h3>{currentResult.data.event.title}</h3>
              <p className="admin-subtitle">
                {currentResult.data.event.participationType} · {currentResult.data.event.status}
                {' · '}{currentResult.data.event.club?.name || 'General'}
              </p>
              <div className="stat-grid">
                {[
                  ['Registrations', currentResult.data.totalRegistrations],
                  ['Checked in', currentResult.data.checkedInCount],
                  ['Not checked in', currentResult.data.notCheckedInCount],
                  ['Attendance rate', `${currentResult.data.attendanceRate.toFixed(1)}%`],
                  ['Participants', currentResult.data.totalParticipants],
                  ['Revenue', formatMoney(currentResult.data.revenueCollected)],
                ].map(([label, value]) => (
                  <div className="stat-card" key={label}>
                    <div className="stat-label">{label}</div>
                    <div className="stat-value">{value}</div>
                  </div>
                ))}
              </div>
              <div className="table-wrapper">
                <table className="events-table">
                  <thead>
                    <tr>
                      <th>Participant / Team</th>
                      <th>Email</th>
                      <th>Registered</th>
                      <th>Check-in</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentResult.data.registrations.map((registration) => (
                      <tr key={registration._id}>
                        <td>
                          {registration.teamName ||
                            registration.teamLeader?.name ||
                            registration.student?.name ||
                            'Participant'}
                        </td>
                        <td>
                          {registration.teamLeader?.collegeEmail ||
                            registration.student?.email ||
                            '—'}
                        </td>
                        <td>
                          {registration.registeredAt
                            ? new Date(registration.registeredAt).toLocaleDateString('en-IN')
                            : '—'}
                        </td>
                        <td>{registration.checkedIn ? 'Checked in' : 'Not checked in'}</td>
                      </tr>
                    ))}
                    {currentResult.data.registrations.length === 0 && (
                      <tr><td colSpan="4">No registrations found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </EventCodeGate>
      )}
    </div>
  )
}

export default AdminAnalytics
