import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Scanner } from '@yudiel/react-qr-scanner'
import api from '../services/api'
import { downloadEventReport } from '../utils/downloadEventReport'
import './Auth.css'
import './CheckIn.css'

const formatDateTime = (date) =>
  date
    ? new Date(date).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Unknown time'

function EventCheckIn() {
  const { eventId } = useParams()
  const busyRef = useRef(false)
  const [event, setEvent] = useState(null)
  const [registrations, setRegistrations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [paused, setPaused] = useState(false)
  const [scanResult, setScanResult] = useState(null)
  const [cameraError, setCameraError] = useState('')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('all')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    let active = true
    let interval

    const refresh = async (includeEvent = false) => {
      try {
        const [eventResponse, registrationsResponse] = await Promise.all([
          includeEvent ? api.get(`/events/${eventId}`) : Promise.resolve(null),
          api.get(`/events/${eventId}/registrations`),
        ])
        if (!active) return
        if (eventResponse) setEvent(eventResponse.data.event)
        setRegistrations(registrationsResponse.data.registrations)
        setError('')
      } catch (err) {
        if (!active) return
        if (err.response?.status === 403) {
          setError('You are not authorized to check in this event.')
        } else if (err.response?.status === 404) {
          setError('Event not found.')
        } else {
          setError('Could not load event registrations.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    refresh(true)
    interval = window.setInterval(() => refresh(), 5000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [eventId])

  const submitCheckIn = async (qrValue) => {
    if (busyRef.current || !qrValue) return
    busyRef.current = true
    setPaused(true)
    setScanResult(null)

    try {
      const response = await api.post(`/events/${eventId}/checkin`, {
        registrationCode: qrValue,
      })
      setScanResult({ type: 'success', ...response.data })
      const registrationsResponse = await api.get(`/events/${eventId}/registrations`)
      setRegistrations(registrationsResponse.data.registrations)
    } catch (err) {
      const data = err.response?.data
      const type = err.response?.status === 409
        ? 'warning'
        : err.response?.status === 400 || err.response?.status === 404
          ? 'error'
          : 'error'
      setScanResult({
        type,
        message: data?.message || 'Could not check in this pass.',
        student: data?.student,
        event: data?.event,
        team: data?.team,
        registration: data?.registration,
        checkInTime: data?.checkInTime,
      })
    } finally {
      busyRef.current = false
    }
  }

  const checkedInCount = registrations.filter((item) => item.checkedIn).length
  const term = search.trim().toLowerCase()
  const visibleRegistrations = registrations.filter((registration) => {
    if (tab === 'checked-in' && !registration.checkedIn) return false
    if (tab === 'not-checked-in' && registration.checkedIn) return false
    const team = [
      registration.teamName,
      registration.teamLeader?.name,
      registration.teamLeader?.collegeEmail,
      ...(registration.teamMembers || []),
    ].join(' ')
    const student = [
      registration.student?.name,
      registration.student?.email,
    ].join(' ')
    return `${team} ${student}`.toLowerCase().includes(term)
  })

  const handleExport = async () => {
    setExporting(true)
    setError('')
    try {
      await downloadEventReport(eventId, event?.title || 'Event')
    } catch {
      setError('Could not export registrations. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  if (loading) return <p>Loading event check-in...</p>

  if (error && !event) {
    return (
      <div>
        <p className="alert alert-error">{error}</p>
        <Link to="/admin">Back to events</Link>
      </div>
    )
  }

  const isTeamEvent = event?.participationType === 'team'
  const participantName = scanResult?.team?.teamName || scanResult?.student?.name

  return (
    <main className="event-checkin-page">
      <div className="admin-header">
        <div>
          <Link to="/admin" className="back-link">← Back to events</Link>
          <h2>{event?.title} — QR Check-In</h2>
          <p className="admin-subtitle">
            Checked In: {checkedInCount} / {registrations.length}
          </p>
        </div>
        <button type="button" className="csv-btn" onClick={handleExport} disabled={exporting}>
          {exporting ? 'Exporting...' : 'Export Excel (.xlsx)'}
        </button>
      </div>

      {error && <p className="alert alert-error">{error}</p>}

      <div className="checkin-grid">
        <section>
          <div className="scanner-box">
            <Scanner
              onScan={(codes) => codes?.[0]?.rawValue && submitCheckIn(codes[0].rawValue)}
              onError={() =>
                setCameraError('Could not open the camera. Allow access or try again.')
              }
              paused={paused}
              formats={['qr_code']}
            />
          </div>
          {cameraError && <p className="scanner-note">{cameraError}</p>}
          <p className="scanner-note">Only passes registered for {event?.title} can be checked in here.</p>
          {scanResult && (
            <div className={`result-card result-${scanResult.type}`}>
              <h3>
                {scanResult.type === 'success'
                  ? '✓ Valid pass checked in'
                  : scanResult.type === 'warning'
                    ? 'Already checked in'
                    : 'Invalid QR / check-in failed'}
              </h3>
              {scanResult.type !== 'success' && <p>{scanResult.message}</p>}
              {participantName && <p><strong>{participantName}</strong></p>}
              {scanResult.team && (
                <>
                  <p>Leader: {scanResult.team.teamLeader?.name} · {scanResult.team.teamLeader?.collegeEmail}</p>
                  <p>Contact: {scanResult.team.teamLeader?.contactNumber}</p>
                  <p>Members: {scanResult.team.teamMembers?.join(', ') || 'None'}</p>
                </>
              )}
              {scanResult.checkInTime && (
                <p>Checked in at {formatDateTime(scanResult.checkInTime)}</p>
              )}
              <button type="button" className="auth-btn" onClick={() => {
                setScanResult(null)
                setPaused(false)
              }}>
                Scan next pass
              </button>
            </div>
          )}
        </section>

        <section className="event-registration-panel">
          <div className="admin-header">
            <h3>Event registrations</h3>
            <input
              type="search"
              aria-label="Search registrations"
              placeholder="Search names or teams"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="event-registration-tabs" role="tablist" aria-label="Registration status">
            {[
              ['all', 'All'],
              ['checked-in', 'Checked In'],
              ['not-checked-in', 'Not Checked In'],
            ].map(([value, label]) => (
              <button
                type="button"
                role="tab"
                aria-selected={tab === value}
                className={tab === value ? 'active' : ''}
                key={value}
                onClick={() => setTab(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="table-wrapper">
            <table className="events-table">
              <thead>
                <tr>
                  <th>{isTeamEvent ? 'Team / Leader' : 'Student'}</th>
                  {isTeamEvent && <th>Members</th>}
                  <th>College Email</th>
                  <th>Status</th>
                  <th>Checked-In Time</th>
                </tr>
              </thead>
              <tbody>
                {visibleRegistrations.map((registration) => (
                  <tr key={registration._id}>
                    <td>
                      {isTeamEvent
                        ? <>{registration.teamName}<br /><small>{registration.teamLeader?.name}</small></>
                        : registration.student?.name}
                    </td>
                    {isTeamEvent && (
                      <td>{registration.teamMembers?.join(', ') || 'None'}</td>
                    )}
                    <td>
                      {isTeamEvent
                        ? registration.teamLeader?.collegeEmail
                        : registration.student?.email}
                    </td>
                    <td>{registration.checkedIn ? 'Checked In' : 'Not Checked In'}</td>
                    <td>{formatDateTime(registration.checkedInAt || registration.checkInTime)}</td>
                  </tr>
                ))}
                {visibleRegistrations.length === 0 && (
                  <tr>
                    <td colSpan={isTeamEvent ? 5 : 4}>No registrations found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  )
}

export default EventCheckIn
