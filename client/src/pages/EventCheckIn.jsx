import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Scanner } from '@yudiel/react-qr-scanner'
import api from '../services/api'
import EventCodeGate from '../components/EventCodeGate'
import useAuth from '../hooks/useAuth'
import useEventCodeSession from '../hooks/useEventCodeSession'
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
  const { user } = useAuth()
  return (
    <EventCheckInForEvent
      key={`${eventId}-${user?._id || 'anonymous'}`}
      eventId={eventId}
      user={user}
    />
  )
}

function EventCheckInForEvent({ eventId, user }) {
  const session = useEventCodeSession(eventId)
  const lockEvent = session.lock
  const busyRef = useRef(false)
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [accessDenied, setAccessDenied] = useState(false)
  const [isOwner, setIsOwner] = useState(false)
  const [managementResult, setManagementResult] = useState(null)
  const [paused, setPaused] = useState(false)
  const [scanResult, setScanResult] = useState(null)
  const [cameraError, setCameraError] = useState('')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('all')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    let active = true

    const loadEvent = async () => {
      try {
        const eventResponse = await api.get(`/events/${eventId}`)
        if (!active) return

        const loadedEvent = eventResponse.data.event
        setEvent(loadedEvent)
        const creatorId = loadedEvent.createdBy?._id || loadedEvent.createdBy
        if (
          user?.role !== 'organizer' ||
          String(creatorId) !== String(user?._id)
        ) {
          setAccessDenied(true)
          setError('Only the organizer who created this event can access its scanner.')
          return
        }

        setAccessDenied(false)
        setIsOwner(true)
      } catch (err) {
        if (!active) return
        if (err.response?.status === 404) {
          setError('Event not found.')
        } else {
          setError('Could not load event check-in.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadEvent()
    return () => {
      active = false
    }
  }, [eventId, user?._id, user?.role])

  const handleEventAccessError = useCallback((err) => {
    if (err.response?.status === 401 || err.response?.status === 403) {
      lockEvent('Event PIN verification expired or was denied. Enter the 6-Digit Event PIN again.')
      return true
    }
    return false
  }, [lockEvent])

  const loadManagementData = useCallback(async () => {
    const config = {
      headers: { 'X-Event-Pin-Token': session.token },
    }
    try {
      const [registrationsResponse, analyticsResponse] = await Promise.all([
        api.get(`/events/${eventId}/registrations`, config),
        api.get(`/events/${eventId}/analytics`, config),
      ])
      setManagementResult({
        token: session.token,
        registrations: registrationsResponse.data.registrations,
        analytics: analyticsResponse.data,
        error: '',
      })
    } catch (err) {
      if (handleEventAccessError(err)) return
      setManagementResult({
        token: session.token,
        registrations: [],
        analytics: null,
        error: err.response?.data?.message || 'Could not load event management data.',
      })
    }
  }, [eventId, handleEventAccessError, session.token])

  const refreshRegistrations = useCallback(async () => {
    try {
      const response = await api.get(`/events/${eventId}/registrations`, {
        headers: { 'X-Event-Pin-Token': session.token },
      })
      setManagementResult((current) =>
        current?.token === session.token
          ? { ...current, registrations: response.data.registrations, error: '' }
          : current
      )
    } catch (err) {
      if (!handleEventAccessError(err)) {
        setManagementResult((current) =>
          current?.token === session.token
            ? {
                ...current,
                error: err.response?.data?.message || 'Could not refresh event registrations.',
              }
            : current
        )
      }
    }
  }, [eventId, handleEventAccessError, session.token])

  useEffect(() => {
    if (!isOwner || !session.isUnlocked) return undefined

    loadManagementData()
    const interval = window.setInterval(refreshRegistrations, 5000)
    return () => window.clearInterval(interval)
  }, [isOwner, loadManagementData, refreshRegistrations, session.isUnlocked])

  const submitCheckIn = async (qrValue) => {
    if (busyRef.current || !qrValue) return
    busyRef.current = true
    setPaused(true)
    setScanResult(null)

    try {
      const response = await api.post(`/events/${eventId}/checkin`, {
        registrationCode: qrValue,
      }, {
        headers: { 'X-Event-Pin-Token': session.token },
      })
      setScanResult({ type: 'success', ...response.data })
      await loadManagementData()
    } catch (err) {
      if (handleEventAccessError(err)) return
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

  const currentManagement = managementResult?.token === session.token
    ? managementResult
    : null
  const registrations = currentManagement?.registrations || []
  const analytics = currentManagement?.analytics
  const managementLoading = session.isUnlocked && !currentManagement
  const managementError = currentManagement?.error || ''
  const checkedInCount = registrations.filter((item) => item.checkedIn).length
  const dashboardPath = user?.role === 'organizer'
    ? '/organizer'
    : user?.role === 'admin'
      ? '/admin'
      : '/'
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

const formatMoney = (amount) => `₹${amount.toLocaleString('en-IN')}`

  const handleExport = async () => {
    setExporting(true)
    try {
      await downloadEventReport(eventId, event?.title || 'Event', {
        headers: { 'X-Event-Pin-Token': session.token },
      })
    } catch (err) {
      if (!handleEventAccessError(err)) {
        setManagementResult((current) =>
          current?.token === session.token
            ? {
                ...current,
                error: err.response?.data?.message || 'Could not export registrations.',
              }
            : current
        )
      }
    } finally {
      setExporting(false)
    }
  }

  if (loading) return <p>Loading event check-in...</p>

  if (accessDenied) {
    return (
      <div>
        <p className="alert alert-error">{error}</p>
        <Link to={dashboardPath}>Back to events</Link>
      </div>
    )
  }

  if (error && !event) {
    return (
      <div>
        <p className="alert alert-error">{error}</p>
        <Link to={dashboardPath}>Back to events</Link>
      </div>
    )
  }

  const isTeamEvent = event?.participationType === 'team'
  const participantName = scanResult?.team?.teamName || scanResult?.student?.name

  return (
    <main className="event-checkin-page">
      <div className="admin-header">
        <div>
          <Link to={dashboardPath} className="back-link">← Back to events</Link>
          <h2>{event?.title} — Event Management</h2>
          {session.isUnlocked && (
            <p className="admin-subtitle">
              Checked In: {checkedInCount} / {registrations.length}
            </p>
          )}
        </div>
        <div className="admin-toolbar">
          {session.isUnlocked && (
            <button type="button" className="csv-btn" onClick={() => session.lock()}>
              Lock Event
            </button>
          )}
        </div>
      </div>

      {error && <p className="alert alert-error">{error}</p>}

      <EventCodeGate eventId={eventId} session={session}>
        {managementLoading ? (
          <p>Loading event management data...</p>
        ) : (
          <>
            {managementError && <p className="alert alert-error">{managementError}</p>}
            {analytics && (
              <div className="stat-grid">
                {[
                  ['Registrations', analytics.totalRegistrations],
                  ['Checked in', analytics.checkedInCount],
                  ['Not checked in', analytics.notCheckedInCount],
                  ['Attendance rate', `${analytics.attendanceRate.toFixed(1)}%`],
                  ['Participants', analytics.totalParticipants],
                  ['Revenue', formatMoney(analytics.revenueCollected)],
                ].map(([label, value]) => (
                  <div className="stat-card" key={label}>
                    <div className="stat-label">{label}</div>
                    <div className="stat-value">{value}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="admin-toolbar">
              <button
                type="button"
                className="csv-btn"
                onClick={handleExport}
                disabled={exporting}
              >
                {exporting ? 'Exporting...' : 'Export Excel (.xlsx)'}
              </button>
            </div>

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
          </>
        )}
      </EventCodeGate>
    </main>
  )
}

export default EventCheckIn
