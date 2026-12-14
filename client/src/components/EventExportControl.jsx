import { useState } from 'react'
import useEventCodeSession from '../hooks/useEventCodeSession'
import EventCodeGate from './EventCodeGate'
import { downloadEventReport } from '../utils/downloadEventReport'

function EventExportControl({ event, session: providedSession }) {
  const ownSession = useEventCodeSession(event._id)
  const session = providedSession || ownSession
  const [open, setOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')

  const handleExport = async () => {
    setExporting(true)
    setError('')
    try {
      await downloadEventReport(event._id, event.title, {
        headers: { 'X-Event-Pin-Token': session.token },
      })
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        session.lock('Event PIN verification expired or was denied. Enter the 6-Digit Event PIN again.')
        setOpen(true)
      } else {
        setError(err.response?.data?.message || 'Could not export registrations.')
      }
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="event-export-control">
      <button
        type="button"
        className="csv-btn"
        onClick={() => {
          setOpen(true)
          if (session.isUnlocked) handleExport()
        }}
        disabled={exporting}
      >
        {exporting ? 'Exporting...' : 'Export Excel (.xlsx)'}
      </button>
      {open && (
        <EventCodeGate eventId={event._id} session={session}>
          <div className="admin-toolbar">
            <button type="button" onClick={handleExport} disabled={exporting}>
              {exporting ? 'Exporting...' : 'Download Excel'}
            </button>
            <button type="button" onClick={() => session.lock()}>Lock Event</button>
          </div>
        </EventCodeGate>
      )}
      {error && <p className="alert alert-error">{error}</p>}
    </div>
  )
}

export default EventExportControl
