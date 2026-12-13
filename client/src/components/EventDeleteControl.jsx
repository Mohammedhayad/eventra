import { useState } from 'react'
import api from '../services/api'
import useEventCodeSession from '../hooks/useEventCodeSession'
import EventCodeGate from './EventCodeGate'

function EventDeleteDialog({ event, onDeleted }) {
  const session = useEventCodeSession(event._id)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  const deleteEvent = async () => {
    setDeleting(true)
    setError('')
    try {
      await api.delete(`/events/${event._id}`, {
        headers: { 'X-Event-Pin-Token': session.token },
      })
      onDeleted(event._id)
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        session.lock('Event PIN verification expired or was denied.')
      } else {
        setError(err.response?.data?.message || 'Could not delete the event.')
      }
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="manual-box">
      <EventCodeGate eventId={event._id} session={session}>
        <button type="button" onClick={() => session.lock()}>Lock Event</button>
        <p>
          Delete <strong>{event.title}</strong>? This cannot be undone.
        </p>
        {error && <p className="alert alert-error">{error}</p>}
        <button type="button" className="link-btn-danger" onClick={deleteEvent} disabled={deleting}>
          {deleting ? 'Deleting...' : 'Confirm Delete Event'}
        </button>
      </EventCodeGate>
    </div>
  )
}

function EventDeleteControl({ event, onDeleted }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="event-delete-control">
      <button
        type="button"
        className="link-btn-danger"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? 'Cancel Delete' : 'Delete Event'}
      </button>
      {open && <EventDeleteDialog event={event} onDeleted={onDeleted} />}
    </div>
  )
}

export default EventDeleteControl
