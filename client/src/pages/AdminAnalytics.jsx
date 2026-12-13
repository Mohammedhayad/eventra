import { useEffect, useState } from 'react'
import api from '../services/api'
import EventAnalyticsPanel from '../components/EventAnalyticsPanel'
import './Admin.css'

function AdminAnalytics() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const response = await api.get('/events')
        setEvents(response.data.events)
      } catch {
        setError('Could not load events for analytics.')
      } finally {
        setLoading(false)
      }
    }

    fetchEvents()
  }, [])

  return (
    <div>
      <div className="admin-header">
        <div>
          <h2>Analytics</h2>
          <p className="admin-subtitle">View performance for one event at a time.</p>
        </div>
      </div>
      {loading && <p>Loading events...</p>}
      {error && <p className="alert alert-error">{error}</p>}
      {!loading && !error && <EventAnalyticsPanel events={events} />}
    </div>
  )
}

export default AdminAnalytics
