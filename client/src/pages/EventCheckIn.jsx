import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Scanner } from '@yudiel/react-qr-scanner'
import api from '../services/api'
import useAuth from '../hooks/useAuth'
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
  const sessionKey = `eventra:checkin:${eventId}:${user?._id || 'anonymous'}`
  const busyRef = useRef(false)
  const [event, setEvent] = useState(null)
  const [registrations, setRegistrations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [accessDenied, setAccessDenied] = useState(false)
  const [checkInToken, setCheckInToken] = useState('')
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [verifyingPin, setVerifyingPin] = useState(false)
  const [paused, setPaused] = useState(false)
  const [scanResult, setScanResult] = useState(null)
  const [cameraError, setCameraError] = useState('')
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState('all')
  const [exporting, setExporting] = useState(false)

  const lockScanner = useCallback(() => {
    sessionStorage.removeItem(sessionKey)
    setCheckInToken('')
    setPin('')
    setPaused(false)
    setScanResult(null)
  }, [sessionKey])

  useEffect(() => {
    const lockWhenHidden = () => {
      if (document.visibilityState === 'hidden') lockScanner()
    }

    document.addEventListener('visibilitychange', lockWhenHidden)
    window.addEventListener('pagehide', lockScanner)
    return () => {
      document.removeEventListener('visibilitychange', lockWhenHidden)
      window.removeEventListener('pagehide', lockScanner)
    }
  }, [lockScanner])

  useEffect(() => {
    let active = true
    let interval

    const refreshRegistrations = async () => {
      try {
        const registrationsResponse = await api.get(`/events/${eventId}/registrations`)
        if (!active) return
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
      }
    }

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
        if (document.visibilityState === 'visible') {
          setCheckInToken(sessionStorage.getItem(sessionKey) || '')
        } else {
          sessionStorage.removeItem(sessionKey)
        }
        await refreshRegistrations()
        if (active) {
          interval = window.setInterval(refreshRegistrations, 5000)
        }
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
      window.clearInterval(interval)
    }
  }, [eventId, sessionKey, user?._id, user?.role])

  const handleUnlock = async (e) => {
    e.preventDefault()
    setPinError('')
    if (pin.length !== 6 || !/^\d{6}$/.test(pin)) {
      setPinError('Enter the 6-digit check-in PIN.')
      return
    }

    setVerifyingPin(true)
    try {
      const response = await api.post(`/events/${eventId}/verify-checkin-pin`, { pin })
      sessionStorage.setItem(sessionKey, response.data.token)
      setCheckInToken(response.data.token)
      setPin('')
    } catch (err) {
      setPinError(err.response?.data?.message || 'Could not verify the check-in PIN.')
    } finally {
      setVerifyingPin(false)
    }
  }

  const submitCheckIn = async (qrValue) => {
    if (busyRef.current || !qrValue) return
    busyRef.current = true
    setPaused(true)
    setScanResult(null)

    try {
      const response = await api.post(`/events/${eventId}/checkin`, {
        registrationCode: qrValue,
      }, {
        headers: { 'X-Check-In-Token': checkInToken },
      })
      setScanResult({ type: 'success', ...response.data })
      const registrationsResponse = await api.get(`/events/${eventId}/registrations`)
      setRegistrations(registrationsResponse.data.registrations)
    } catch (err) {
      if (err.response?.status === 401) {
        lockScanner()
        setPinError('Check-in session expired. Enter the PIN to unlock again.')
        return
      }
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
          <h2>{event?.title} — QR Check-In</h2>
          <p className="admin-subtitle">
            Checked In: {checkedInCount} / {registrations.length}
          </p>
        </div>
        <div className="admin-toolbar">
          {checkInToken && (
            <button type="button" className="csv-btn" onClick={lockScanner}>
              Lock Scanner
            </button>
          )}
          <button type="button" className="csv-btn" onClick={handleExport} disabled={exporting}>
            {exporting ? 'Exporting...' : 'Export Excel (.xlsx)'}
          </button>
        </div>
      </div>

      {error && <p className="alert alert-error">{error}</p>}

      <div className="checkin-grid">
        <section>
          {!checkInToken ? (
            <div className="manual-box">
              <h3>Unlock event scanner</h3>
              <p>Enter the 6-digit PIN set for this event to start scanning.</p>
              <form className="manual-row" onSubmit={handleUnlock}>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  autoComplete="one-time-code"
                  aria-label="6-digit check-in PIN"
                  placeholder="6-digit PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
                <button type="submit" disabled={verifyingPin}>
                  {verifyingPin ? 'Verifying...' : 'Unlock Scanner'}
                </button>
              </form>
              {pinError && <p className="alert alert-error">{pinError}</p>}
            </div>
          ) : (
            <>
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
            </>
          )}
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
