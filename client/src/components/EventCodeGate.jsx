import { useState } from 'react'
import api from '../services/api'
import '../pages/Auth.css'
import '../pages/CheckIn.css'

function EventCodeGate({ eventId, session, children }) {
  const [eventPin, setEventPin] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    if (eventPin.length !== 6 || !/^\d{6}$/.test(eventPin)) {
      setError('Enter the 6-Digit Event PIN.')
      return
    }

    setSubmitting(true)
    try {
      const response = await api.post(`/events/${eventId}/verify-pin`, { eventPin })
      session.unlock(response.data.token)
      setEventPin('')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not verify the Event PIN.')
    } finally {
      setSubmitting(false)
    }
  }

  if (session.isUnlocked) return children

  return (
    <section className="manual-box">
      <h3>Verify Event PIN</h3>
      <p>Enter the 6-Digit Event PIN set by this event’s creator to unlock its management tools.</p>
      {session.lockReason && <p className="scanner-note">{session.lockReason}</p>}
      {error && <p className="alert alert-error">{error}</p>}
      <form className="manual-row" onSubmit={handleSubmit}>
        <input
          type="password"
          inputMode="numeric"
          pattern="\d{6}"
          maxLength={6}
          autoComplete="one-time-code"
          aria-label="6-Digit Event PIN"
          placeholder="6-Digit Event PIN"
          value={eventPin}
          onChange={(event) => setEventPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
          required
        />
        <button type="submit" disabled={submitting}>
          {submitting ? 'Verifying...' : 'Unlock Event'}
        </button>
      </form>
    </section>
  )
}

export default EventCodeGate
