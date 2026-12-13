import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import api from '../services/api'
import useAuth from '../hooks/useAuth'
import EventAnalyticsPanel from '../components/EventAnalyticsPanel'
import { downloadEventReport } from '../utils/downloadEventReport'
import './Admin.css'

const formatDate = (date) =>
  new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

function CheckInPinBadge({ eventId }) {
  const [pin, setPin] = useState('')
  const [visible, setVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [newPin, setNewPin] = useState('')

  const togglePin = async () => {
    if (editing) return
    if (visible) {
      setVisible(false)
      return
    }
    if (pin) {
      setVisible(true)
      return
    }

    setLoading(true)
    setError('')
    try {
      const response = await api.get(`/events/${eventId}/my-pin`)
      setPin(response.data.pin)
      setVisible(true)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load check-in PIN.')
    } finally {
      setLoading(false)
    }
  }

  const savePin = async (event) => {
    event.preventDefault()
    setError('')
    if (newPin.length !== 6 || !/^\d{6}$/.test(newPin)) {
      setError('Enter exactly 6 digits.')
      return
    }

    setLoading(true)
    try {
      await api.put(`/events/${eventId}/my-pin`, { pin: newPin })
      setPin(newPin)
      setVisible(true)
      setEditing(false)
      setNewPin('')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update check-in PIN.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="checkin-pin-badge">
      <span><strong>Check-In PIN:</strong> {visible ? pin : '••••••'}</span>
      {!editing && (
        <>
          <button
            type="button"
            aria-label={visible ? 'Hide check-in PIN' : 'Show check-in PIN'}
            aria-expanded={visible}
            onClick={togglePin}
            disabled={loading}
          >
            {loading
              ? 'Loading...'
              : visible
                ? <EyeOff size={16} aria-hidden="true" />
                : <Eye size={16} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setVisible(false)
              setEditing(true)
            }}
          >
            Set / Change
          </button>
        </>
      )}
      {editing && (
        <form className="checkin-pin-edit" onSubmit={savePin}>
          <input
            className="admin-select"
            type="password"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            aria-label="New 6-digit check-in PIN"
            placeholder="New 6-digit PIN"
            value={newPin}
            onChange={(event) => setNewPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
            required
          />
          <button type="submit" disabled={loading}>
            {loading ? 'Saving...' : 'Save'}
          </button>
          <button type="button" onClick={() => setEditing(false)}>Cancel</button>
        </form>
      )}
      {error && <span className="checkin-pin-error">{error}</span>}
    </div>
  )
}

function OrganizerDashboard() {
  const { user } = useAuth()
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [exportingEvent, setExportingEvent] = useState('')

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await api.get('/events/mine')
        setEvents(response.data.events)
      } catch {
        setError('Could not load your events.')
      } finally {
        setLoading(false)
      }
    }

    fetchEvents()
  }, [])

  const handleExport = async (event) => {
    setError('')
    setExportingEvent(event._id)
    try {
      await downloadEventReport(event._id, event.title)
    } catch {
      setError('Could not export registrations.')
    } finally {
      setExportingEvent('')
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-8">
      <div className="admin-header">
        <div>
          <h1>My Events</h1>
          <p className="admin-subtitle">Manage your events and check-ins.</p>
        </div>
        <Link to="/organizer/events/new" className="btn">+ Create Event</Link>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {loading && <p>Loading your events...</p>}
      {!loading && events.length > 0 && <EventAnalyticsPanel events={events} />}
      {!loading && events.length === 0 && !error && (
        <div className="table-wrapper">
          <p className="empty-state">You have not created any events yet.</p>
        </div>
      )}
      {!loading && events.length > 0 && (
        <div className="table-wrapper">
          <table className="events-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Date</th>
                <th>Participation</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event._id}>
                  <td>{event.title}</td>
                  <td>{event.category}</td>
                  <td>{formatDate(event.date)}</td>
                  <td>
                    {event.participationType === 'team'
                      ? `Team (${event.minTeamSize}–${event.maxTeamSize})`
                      : 'Individual'}
                  </td>
                  <td>
                    <div className="table-actions">
                      <Link to={`/organizer/events/${event._id}/edit`}>Edit</Link>
                      {user?.role === 'organizer' &&
                        String(event.createdBy?._id || event.createdBy) === String(user._id) && (
                          <>
                            <Link to={`/events/${event._id}/checkin`}>Scan QR / Check-In</Link>
                            <CheckInPinBadge eventId={event._id} />
                          </>
                        )}
                      <button
                        type="button"
                        disabled={exportingEvent === event._id}
                        onClick={() => handleExport(event)}
                      >
                        {exportingEvent === event._id ? 'Exporting...' : 'Export Excel'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}

export default OrganizerDashboard
