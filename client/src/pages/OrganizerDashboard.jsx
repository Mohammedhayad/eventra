import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { downloadEventReport } from '../utils/downloadEventReport'
import './Admin.css'

const formatDate = (date) =>
  new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

function OrganizerDashboard() {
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
                      <Link to={`/events/${event._id}/checkin`}>Scan QR / Check-In</Link>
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
