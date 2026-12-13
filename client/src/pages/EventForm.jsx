import { useState, useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../services/api'
import useAuth from '../hooks/useAuth'
import { getEventBannerUrl } from '../utils/eventBannerUrl'
import './Auth.css'
import './Admin.css'

function EventForm() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()
  const { user } = useAuth()
  const dashboardPath = user?.role === 'organizer' ? '/organizer' : '/admin'

  const [categories, setCategories] = useState([])
  const [clubs, setClubs] = useState([])
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    club: '',
    date: '',
    time: '',
    venue: '',
    maxCapacity: '',
    registrationFee: '0',
    checkInPin: '',
    participationType: 'individual',
    minTeamSize: '2',
    maxTeamSize: '2',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [bannerUrl, setBannerUrl] = useState('')
  const [bannerFile, setBannerFile] = useState(null)
  const [bannerPreview, setBannerPreview] = useState('')
  const [removeBanner, setRemoveBanner] = useState(false)

  useEffect(() => () => {
    if (bannerPreview.startsWith('blob:')) {
      URL.revokeObjectURL(bannerPreview)
    }
  }, [bannerPreview])

  useEffect(() => {
    const loadData = async () => {
      try {
        const [categoriesResponse, clubsResponse] = await Promise.all([
          api.get('/events/categories'),
          api.get('/clubs'),
        ])
        setCategories(categoriesResponse.data.categories)
        setClubs(clubsResponse.data.clubs)

        if (isEditing) {
          const eventResponse = await api.get(`/events/${id}`)
          const event = eventResponse.data.event
          setBannerUrl(event.bannerUrl || event.imageUrl || '')
          setRemoveBanner(false)

          setFormData({
            title: event.title,
            description: event.description,
            category: event.category,
            club: event.club?._id || event.club || '',
            date: event.date.slice(0, 10),
            time: event.time,
            venue: event.venue,
            maxCapacity: String(event.maxCapacity),
            registrationFee: String(event.registrationFee),
            participationType: event.participationType || 'individual',
            minTeamSize: String(
              event.participationType === 'team' ? (event.minTeamSize ?? 2) : 2
            ),
            maxTeamSize: String(
              event.participationType === 'team' ? (event.maxTeamSize ?? 2) : 2
            ),
          })
        }
      } catch {
        setError('Could not load the form data. Please go back and try again.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [id, isEditing])

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const selectBanner = (file) => {
    if (!file) return
    const validTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      setError('Choose a JPEG, PNG, or WebP image')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Banner image must be 5 MB or smaller')
      return
    }

    setError('')
    setBannerFile(file)
    setBannerUrl('')
    setBannerPreview(URL.createObjectURL(file))
    setRemoveBanner(false)
  }

  const handleBannerDrop = (e) => {
    e.preventDefault()
    selectBanner(e.dataTransfer.files?.[0])
  }

  const handleRemoveBanner = () => {
    setBannerFile(null)
    setBannerPreview('')
    setBannerUrl('')
    setRemoveBanner(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const { title, description, category, date, time, venue, maxCapacity } = formData

    if (!title.trim() || !description.trim() || !category || !date || !time.trim() || !venue.trim()) {
      setError('Please fill in all the fields')
      return
    }

    if (Number(maxCapacity) < 1) {
      setError('Maximum capacity must be at least 1')
      return
    }

    if (Number(formData.registrationFee) < 0) {
      setError('Registration fee cannot be negative')
      return
    }

    if (!isEditing && (formData.checkInPin.length !== 6 || !/^\d{6}$/.test(formData.checkInPin))) {
      setError('Check-in PIN must be exactly 6 digits')
      return
    }

    if (formData.participationType === 'team') {
      const minTeamSize = Number(formData.minTeamSize)
      const maxTeamSize = Number(formData.maxTeamSize)
      if (!Number.isInteger(minTeamSize) || minTeamSize < 2) {
        setError('Minimum team size must be an integer of at least 2')
        return
      }
      if (!Number.isInteger(maxTeamSize) || maxTeamSize < minTeamSize) {
        setError('Maximum team size must be an integer at least as large as the minimum')
        return
      }
    }

    const payload = {
      ...formData,
      maxCapacity: Number(formData.maxCapacity),
      registrationFee: Number(formData.registrationFee || 0),
      minTeamSize:
        formData.participationType === 'team' ? Number(formData.minTeamSize) : 1,
      maxTeamSize:
        formData.participationType === 'team' ? Number(formData.maxTeamSize) : 1,
    }
    const multipartPayload = new FormData()
    Object.entries(payload).forEach(([key, value]) => {
      multipartPayload.append(key, String(value))
    })
    multipartPayload.append('removeBanner', String(removeBanner))
    if (bannerFile) {
      multipartPayload.append('banner', bannerFile)
    }

    try {
      setSaving(true)

      if (isEditing) {
        await api.put(`/events/${id}`, multipartPayload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      } else {
        await api.post('/events', multipartPayload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      }

      navigate(dashboardPath)
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Could not reach the server. Is it running?'
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p>Loading...</p>
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card admin-form-card">
        <h2>{isEditing ? 'Edit Event' : 'Create Event'}</h2>
        <p className="auth-subtitle">
          {isEditing
            ? 'Update the event details below.'
            : 'Fill in the details to post a new event.'}
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="banner-upload-section">
            <label>Event banner image</label>
            <p className="form-hint">
              16:9 recommended · JPEG, PNG, or WebP · maximum 5 MB
            </p>
            {(bannerPreview || (!removeBanner && getEventBannerUrl(bannerUrl))) && (
              <div className="banner-preview">
                <img
                  src={bannerPreview || getEventBannerUrl(bannerUrl)}
                  alt="Event banner preview"
                />
                <button
                  type="button"
                  className="link-btn-danger"
                  onClick={handleRemoveBanner}
                >
                  Remove image
                </button>
              </div>
            )}
            <label
              className="banner-upload-dropzone"
              htmlFor="banner"
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleBannerDrop}
            >
              <span>{bannerPreview || bannerUrl ? 'Choose a different image' : 'Choose or drop a banner image'}</span>
              <input
                id="banner"
                name="banner"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  selectBanner(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
          </div>

          <div className="form-group">
            <label htmlFor="title">Event title</label>
            <input
              id="title"
              name="title"
              type="text"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. HackSprint 2026"
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Tell students what this event is about"
            />
          </div>

          <div className="form-group">
            <label htmlFor="category">Category</label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="club">Hosting club / society</label>
            <select
              id="club"
              name="club"
              value={formData.club}
              onChange={handleChange}
            >
              <option value="">Other / General</option>
              {clubs.map((club) => (
                <option key={club._id} value={club._id}>
                  {club.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="date">Date</label>
              <input
                id="date"
                name="date"
                type="date"
                value={formData.date}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="time">Time</label>
              <input
                id="time"
                name="time"
                type="text"
                value={formData.time}
                onChange={handleChange}
                placeholder="e.g. 9:00 AM"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="venue">Venue</label>
            <input
              id="venue"
              name="venue"
              type="text"
              value={formData.venue}
              onChange={handleChange}
              placeholder="e.g. Main Auditorium"
            />
          </div>

          {!isEditing && (
            <div className="form-group">
              <label htmlFor="checkInPin">6-digit Check-In PIN</label>
              <input
                id="checkInPin"
                name="checkInPin"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                minLength={6}
                value={formData.checkInPin}
                onChange={handleChange}
                placeholder="e.g. 123456"
                required
              />
              <span className="form-hint">
                This PIN unlocks the QR scanner for this event at the venue.
              </span>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="participationType">Participation type</label>
            <select
              id="participationType"
              name="participationType"
              value={formData.participationType}
              onChange={handleChange}
            >
              <option value="individual">Individual</option>
              <option value="team">Team</option>
            </select>
          </div>

          {formData.participationType === 'team' && (
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="minTeamSize">Minimum team size</label>
                <input
                  id="minTeamSize"
                  name="minTeamSize"
                  type="number"
                  min="2"
                  step="1"
                  value={formData.minTeamSize}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="maxTeamSize">Maximum team size</label>
                <input
                  id="maxTeamSize"
                  name="maxTeamSize"
                  type="number"
                  min={formData.minTeamSize || 2}
                  step="1"
                  value={formData.maxTeamSize}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="maxCapacity">Maximum capacity</label>
              <input
                id="maxCapacity"
                name="maxCapacity"
                type="number"
                min="1"
                value={formData.maxCapacity}
                onChange={handleChange}
                placeholder="e.g. 100"
              />
            </div>

            <div className="form-group">
              <label htmlFor="registrationFee">Registration fee (₹)</label>
              <input
                id="registrationFee"
                name="registrationFee"
                type="number"
                min="0"
                value={formData.registrationFee}
                onChange={handleChange}
              />
              <span className="form-hint">Enter 0 for a free event.</span>
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="auth-btn" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Create event'}
            </button>
            <Link to={dashboardPath}>Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  )
}

export default EventForm