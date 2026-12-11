import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../services/api'
import useAuth from '../hooks/useAuth'
import { loadRazorpayScript } from '../utils/razorpay'
import { isCollegeEmail } from '../utils/validators'
import EventBanner from '../components/EventBanner'
import './Auth.css'
import './EventDetails.css'

function EventDetails() {
  const { id } = useParams()
  const { user } = useAuth()

  const [event, setEvent] = useState(null)
  const [isRegistered, setIsRegistered] = useState(false)
  const [loading, setLoading] = useState(true)
  const [registering, setRegistering] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [teamName, setTeamName] = useState('')
  const [teamLeader, setTeamLeader] = useState({
    name: user?.name || '',
    collegeEmail: user?.email || '',
    contactNumber: '',
  })
  const [teamMembers, setTeamMembers] = useState([])

  useEffect(() => {
    const loadData = async () => {
      try {
        const eventResponse = await api.get(`/events/${id}`)
        const loadedEvent = eventResponse.data.event
        setEvent(loadedEvent)
        if (loadedEvent.participationType === 'team') {
          setTeamMembers(
            Array(Math.max(0, (loadedEvent.minTeamSize || 2) - 1)).fill('')
          )
          setTeamLeader((current) => ({
            ...current,
            name: current.name || user?.name || '',
            collegeEmail: current.collegeEmail || user?.email || '',
          }))
        }

        if (user?.role === 'student') {
          const registrationsResponse = await api.get('/registrations/my')
          setIsRegistered(
            registrationsResponse.data.registrations.some(
              (registration) =>
                registration.event._id === id &&
                registration.registrationStatus === 'confirmed'
            )
          )
        }
      } catch (err) {
        setError(
          err.response?.status === 404
            ? 'Event not found'
            : 'Could not load this event. Please try again later.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [id, user])

  const getTeamPayload = () => {
    if (event.participationType !== 'team') return {}

    if (!teamName.trim()) {
      setError('Team name is required')
      return null
    }
    if (!teamLeader.name.trim()) {
      setError('Team leader name is required')
      return null
    }
    if (!isCollegeEmail(teamLeader.collegeEmail)) {
      setError('Team leader college email must use your college email domain')
      return null
    }
    if (!/^\d{10}$/.test(teamLeader.contactNumber.trim())) {
      setError('Team leader contact number must be a 10-digit phone number')
      return null
    }

    const names = teamMembers.map((name) => name.trim())
    const minAdditionalMembers = event.minTeamSize - 1
    const maxAdditionalMembers = event.maxTeamSize - 1
    if (
      names.length < minAdditionalMembers ||
      names.length > maxAdditionalMembers
    ) {
      setError(
        `Add between ${minAdditionalMembers} and ${maxAdditionalMembers} team member names`
      )
      return null
    }
    if (names.some((name) => !name)) {
      setError('Please enter a name for every team member')
      return null
    }

    return {
      teamName: teamName.trim(),
      teamLeader: {
        name: teamLeader.name.trim(),
        collegeEmail: teamLeader.collegeEmail.trim(),
        contactNumber: teamLeader.contactNumber.trim(),
      },
      teamMembers: names,
    }
  }

  // Free events
  const handleRegister = async () => {
    setError('')
    setMessage('')

    const teamPayload = getTeamPayload()
    if (teamPayload === null) return

    try {
      setRegistering(true)
      await api.post(`/events/${id}/register`, teamPayload)
      setIsRegistered(true)
      setMessage('You are registered for this event!')
    } catch (err) {
      setError(
        err.response?.data?.message || 'Could not register. Please try again.'
      )
    } finally {
      setRegistering(false)
    }
  }

  // Paid events
  const handlePayment = async () => {
    setError('')
    setMessage('')
    const teamPayload = getTeamPayload()
    if (teamPayload === null) return

    setRegistering(true)

    try {
      const scriptLoaded = await loadRazorpayScript()
      if (!scriptLoaded) {
        setError('Could not load the payment window. Check your internet connection.')
        setRegistering(false)
        return
      }

      const { data } = await api.post('/payments/create-order', {
        eventId: id,
        ...teamPayload,
      })

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'Eventra',
        description: data.eventTitle,
        order_id: data.orderId,
        prefill: {
          name: user.name,
          email: user.email,
        },
        theme: { color: '#4f46e5' },
        handler: async (response) => {
          try {
            // Our server checks the signature. We never trust this callback alone.
            await api.post('/payments/verify', response)
            setIsRegistered(true)
            setMessage('Payment successful! You are registered for this event.')
          } catch (err) {
            setError(
              err.response?.data?.message ||
                'Payment could not be verified. If money was deducted, please contact the organizers.'
            )
          } finally {
            setRegistering(false)
          }
        },
        modal: {
          ondismiss: () => setRegistering(false),
        },
      }

      const razorpay = new window.Razorpay(options)
      razorpay.on('payment.failed', (response) => {
        setError(response.error?.description || 'Payment failed. Please try again.')
      })
      razorpay.open()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Could not start the payment. Please try again.'
      )
      setRegistering(false)
    }
  }

  if (loading) {
    return <p>Loading event...</p>
  }

  if (!event) {
    return (
      <div>
        <p style={{ color: '#b91c1c', marginBottom: '12px' }}>{error}</p>
        <Link to="/events">← Back to events</Link>
      </div>
    )
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const isPast = new Date(event.date) < today
  const isFree = !event.registrationFee
  const isTeamEvent = event.participationType === 'team'

  const formattedDate = new Date(event.date).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const renderAction = () => {
    if (isPast) {
      return <p>This event has already taken place.</p>
    }
    if (!user) {
      return (
        <Link to="/login" className="btn">
          Login to register
        </Link>
      )
    }
    if (user.role === 'admin') {
      return <p>Admins cannot register for events.</p>
    }
    if (isRegistered) {
      return (
        <div className="alert alert-success">
          ✓ You are registered for this event.
        </div>
      )
    }
    const teamForm = isTeamEvent && (
      <div className="team-registration-form">
        <h3>Team registration</h3>
        <div className="form-group">
          <label htmlFor="teamName">Team name</label>
          <input
            id="teamName"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            required
          />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="teamLeaderName">Team leader name</label>
            <input
              id="teamLeaderName"
              value={teamLeader.name}
              onChange={(e) =>
                setTeamLeader({ ...teamLeader, name: e.target.value })
              }
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="teamLeaderEmail">Team leader college email</label>
            <input
              id="teamLeaderEmail"
              type="email"
              value={teamLeader.collegeEmail}
              onChange={(e) =>
                setTeamLeader({ ...teamLeader, collegeEmail: e.target.value })
              }
              required
            />
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="teamLeaderContact">Team leader contact number</label>
          <input
            id="teamLeaderContact"
            type="tel"
            inputMode="numeric"
            maxLength="10"
            value={teamLeader.contactNumber}
            onChange={(e) =>
              setTeamLeader({ ...teamLeader, contactNumber: e.target.value })
            }
            required
          />
        </div>
        <div className="team-members-fields">
          <div className="team-members-heading">
            <div>
              <h4>Team members</h4>
              <p className="form-hint">
                Enter names only. The leader counts as member 1.
              </p>
            </div>
            <button
              type="button"
              className="card-btn"
              disabled={teamMembers.length >= event.maxTeamSize - 1}
              onClick={() => setTeamMembers([...teamMembers, ''])}
            >
              Add member
            </button>
          </div>
          {teamMembers.map((name, index) => (
            <div className="team-member-row" key={index}>
              <div className="form-group">
                <label htmlFor={`teamMember${index}`}>Member {index + 2} name</label>
                <input
                  id={`teamMember${index}`}
                  value={name}
                  onChange={(e) =>
                    setTeamMembers(
                      teamMembers.map((member, memberIndex) =>
                        memberIndex === index ? e.target.value : member
                      )
                    )
                  }
                  required
                />
              </div>
              <button
                type="button"
                className="link-btn-danger"
                disabled={teamMembers.length <= event.minTeamSize - 1}
                onClick={() =>
                  setTeamMembers(teamMembers.filter((_, memberIndex) => memberIndex !== index))
                }
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    )

    if (!isFree) {
      return (
        <div>
          {teamForm}
          <button className="btn" onClick={handlePayment} disabled={registering}>
            {registering ? 'Please wait...' : `Pay ₹${event.registrationFee} & register`}
          </button>
          <p className="form-hint" style={{ marginTop: '8px' }}>
            Payments are processed securely by Razorpay.
          </p>
        </div>
      )
    }
    return (
      <>
        {teamForm}
        <button className="btn" onClick={handleRegister} disabled={registering}>
          {registering ? 'Registering...' : 'Register now'}
        </button>
      </>
    )
  }

  return (
    <div>
      <Link to="/events" className="back-link">← Back to events</Link>

      <div className="details-card">
        <EventBanner event={event} className="details-banner" />

        <div className="details-body">
          <h2>{event.title}</h2>

          <div className="details-meta">
            <div className="meta-item">
              <span className="meta-label">Date</span>
              <span className="meta-value">{formattedDate}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Time</span>
              <span className="meta-value">{event.time}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Venue</span>
              <span className="meta-value">{event.venue}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Fee</span>
              <span className="meta-value">
                {isFree ? 'Free' : `₹${event.registrationFee}`}
              </span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Capacity</span>
              <span className="meta-value">{event.maxCapacity} seats</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Participation</span>
              <span className="meta-value">
                {isTeamEvent
                  ? `Team (${event.minTeamSize}–${event.maxTeamSize} members)`
                  : 'Individual'}
              </span>
            </div>
            {event.createdBy?.name && (
              <div className="meta-item">
                <span className="meta-label">Posted by</span>
                <span className="meta-value">{event.createdBy.name}</span>
              </div>
            )}
          </div>

          <p className="details-description">{event.description}</p>

          <div className="details-actions">
            {error && <div className="alert alert-error">{error}</div>}
            {message && <div className="alert alert-success">{message}</div>}
            {renderAction()}
          </div>
        </div>
      </div>
    </div>
  )
}

export default EventDetails