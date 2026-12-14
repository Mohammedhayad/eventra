import mongoose from 'mongoose'
import Event from '../models/Event.js'
import Club from '../models/Club.js'
import Registration from '../models/Registration.js'
import { EVENT_CATEGORIES } from '../utils/constants.js'
import { isValidEventPin } from '../utils/validators.js'

const EVENT_FIELDS = [
  'title',
  'description',
  'category',
  'date',
  'time',
  'venue',
  'maxCapacity',
  'registrationFee',
  'imageUrl',
  'club',
  'participationType',
  'minTeamSize',
  'maxTeamSize',
]

// Copies only the allowed fields from the request
const pickEventFields = (body) => {
  const data = {}
  EVENT_FIELDS.forEach((field) => {
    if (body[field] !== undefined) {
      data[field] = body[field]
    }
  })
  if (data.club === '') {
    data.club = null
  }
  return data
}

const validateClub = async (clubId) => {
  if (clubId == null) return null
  if (!mongoose.isValidObjectId(clubId)) return 'Invalid hosting club'
  const club = await Club.exists({ _id: clubId, isActive: true })
  return club ? null : 'Hosting club not found'
}

const normalizeParticipationFields = (data, existing = {}) => {
  const participationType =
    data.participationType ?? existing.participationType ?? 'individual'

  if (!['individual', 'team'].includes(participationType)) {
    return { error: 'Participation type must be individual or team' }
  }

  if (participationType === 'individual') {
    return {
      fields: { ...data, participationType, minTeamSize: 1, maxTeamSize: 1 },
    }
  }

  const minTeamSize = data.minTeamSize ?? existing.minTeamSize ?? 1
  const maxTeamSize = data.maxTeamSize ?? existing.maxTeamSize ?? 1
  if (!Number.isInteger(Number(minTeamSize)) || Number(minTeamSize) < 2) {
    return { error: 'Minimum team size must be an integer of at least 2' }
  }
  if (
    !Number.isInteger(Number(maxTeamSize)) ||
    Number(maxTeamSize) < Number(minTeamSize)
  ) {
    return { error: 'Maximum team size must be an integer at least as large as the minimum' }
  }

  return {
    fields: {
      ...data,
      participationType,
      minTeamSize: Number(minTeamSize),
      maxTeamSize: Number(maxTeamSize),
    },
  }
}

const handleError = (res, error) => {
  if (error.name === 'ValidationError') {
    const messages = Object.values(error.errors).map((err) => err.message)
    return res.status(400).json({ message: messages.join(', ') })
  }
  return res.status(500).json({ message: 'Server error', error: error.message })
}

export const getCategories = (req, res) => {
  res.json({ categories: EVENT_CATEGORIES })
}

export const getEvents = async (req, res) => {
  try {
    const filter = {}
    if (req.query.club) {
      if (!mongoose.isValidObjectId(req.query.club)) {
        return res.status(400).json({ message: 'Invalid club id' })
      }
      filter.club = req.query.club
    }

    const events = await Event.find(filter).populate('club', 'name shortCode').sort({ date: 1 })
    res.json({ count: events.length, events })
  } catch (error) {
    handleError(res, error)
  }
}

export const getMyEvents = async (req, res) => {
  try {
    const events = await Event.find({ createdBy: req.user._id }).sort({ date: 1 })
    res.json({ count: events.length, events })
  } catch (error) {
    handleError(res, error)
  }
}

export const getEventById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid event id' })
    }

    const event = await Event.findById(req.params.id)
      .populate('createdBy', 'name')
      .populate('club', 'name shortCode')
    if (!event) {
      return res.status(404).json({ message: 'Event not found' })
    }

    res.json({ event })
  } catch (error) {
    handleError(res, error)
  }
}

export const getEventRegistrations = async (req, res) => {
  try {
    const { eventId } = req.params
    if (!mongoose.isValidObjectId(eventId)) {
      return res.status(400).json({ message: 'Invalid event id' })
    }

    const event = await Event.findById(eventId)
    if (!event) {
      return res.status(404).json({ message: 'Event not found' })
    }
    if (
      req.user.role !== 'organizer' ||
      !event.createdBy.equals(req.user._id)
    ) {
      return res.status(403).json({ message: 'Only this event organizer can view its registrations' })
    }

    const registrations = await Registration.find({
      event: event._id,
      registrationStatus: 'confirmed',
    })
      .populate('student', 'name email collegeId')
      .populate('checkedInBy', 'name email')
      .sort({ registeredAt: 1 })

    res.json({ event, count: registrations.length, registrations })
  } catch (error) {
    handleError(res, error)
  }
}

export const createEvent = async (req, res) => {
  try {
    const eventPin = req.body?.eventPin
    if (!isValidEventPin(eventPin)) {
      return res.status(400).json({ message: 'Event PIN must be exactly 6 digits' })
    }

    const data = pickEventFields(req.body)
    const clubError = await validateClub(data.club)
    if (clubError) {
      return res.status(400).json({ message: clubError })
    }

    const fields = normalizeParticipationFields(data)
    if (fields.error) {
      return res.status(400).json({ message: fields.error })
    }

    const event = await Event.create({
      ...fields.fields,
      eventPin,
      bannerUrl: req.file ? `/uploads/banners/${req.file.filename}` : '',
      createdBy: req.user._id,
    })

    const eventResponse = event.toObject()
    delete eventResponse.eventPin
    delete eventResponse.checkInPin
    res.status(201).json({ message: 'Event created successfully', event: eventResponse })
  } catch (error) {
    handleError(res, error)
  }
}

export const updateEvent = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid event id' })
    }

    const event = await Event.findById(req.params.id)
    if (!event) {
      return res.status(404).json({ message: 'Event not found' })
    }
    if (req.user.role !== 'admin' && !event.createdBy.equals(req.user._id)) {
      return res.status(403).json({ message: 'You cannot edit this event' })
    }

    const data = pickEventFields(req.body)
    const clubError = await validateClub(data.club)
    if (clubError) {
      return res.status(400).json({ message: clubError })
    }

    const fields = normalizeParticipationFields(data, event)
    if (fields.error) {
      return res.status(400).json({ message: fields.error })
    }

    if (req.body.eventPin !== undefined && req.body.eventPin !== '') {
      if (!isValidEventPin(req.body.eventPin)) {
        return res.status(400).json({ message: 'Event PIN must be exactly 6 digits' })
      }
      event.eventPin = req.body.eventPin
      event.checkInPin = undefined
    }

    Object.assign(event, fields.fields)
    if (req.file) {
      event.bannerUrl = `/uploads/banners/${req.file.filename}`
    } else if (req.body.removeBanner === 'true') {
      event.bannerUrl = ''
      event.imageUrl = ''
    }
    await event.save()

    const eventResponse = event.toObject()
    delete eventResponse.eventPin
    delete eventResponse.checkInPin
    res.json({ message: 'Event updated successfully', event: eventResponse })
  } catch (error) {
    handleError(res, error)
  }
}

export const deleteEvent = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid event id' })
    }

    const event = await Event.findById(req.params.id)
    if (!event) {
      return res.status(404).json({ message: 'Event not found' })
    }
    if (req.user.role !== 'admin' && !event.createdBy.equals(req.user._id)) {
      return res.status(403).json({ message: 'You cannot delete this event' })
    }

    await event.deleteOne()

    res.json({ message: 'Event deleted successfully' })
  } catch (error) {
    handleError(res, error)
  }
}