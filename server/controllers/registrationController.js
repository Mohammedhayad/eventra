import crypto from 'crypto'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import Event from '../models/Event.js'
import Registration from '../models/Registration.js'
import { validateTeamRegistration } from '../utils/validators.js'

const parseCheckInPayload = (value) => {
  if (typeof value !== 'string' || !value.trim()) return null
  const raw = value.trim()
  try {
    const parsed = JSON.parse(raw)
    const candidate =
      typeof parsed === 'string'
        ? parsed
        : parsed.registrationCode || parsed.registrationId || parsed.qrToken
    return typeof candidate === 'string' && candidate.trim()
      ? candidate.trim()
      : null
  } catch {
    return raw
  }
}

const checkInResponseDetails = (registration) => ({
  student: registration.student,
  event: registration.event,
  registration: {
    _id: registration._id,
    checkedIn: registration.checkedIn,
    checkedInAt: registration.checkedInAt || registration.checkInTime || null,
    checkedInBy: registration.checkedInBy,
    teamName: registration.teamName,
    teamLeader: registration.teamLeader,
    teamMembers: registration.teamMembers,
  },
  team: registration.event?.participationType === 'team'
    ? {
        teamName: registration.teamName,
        teamLeader: registration.teamLeader,
        teamMembers: registration.teamMembers || [],
      }
    : null,
})

export const checkInEventRegistration = async (req, res) => {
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
      return res.status(403).json({ message: 'Only this event organizer can check in registrations' })
    }

    let checkInSession
    try {
      checkInSession = jwt.verify(req.get('X-Check-In-Token'), process.env.JWT_SECRET)
    } catch {
      return res.status(401).json({ message: 'A valid check-in PIN session is required' })
    }
    if (
      checkInSession.purpose !== 'checkin' ||
      String(checkInSession.eventId) !== String(event._id) ||
      String(checkInSession.organizerId) !== String(req.user._id)
    ) {
      return res.status(401).json({ message: 'A valid check-in PIN session is required' })
    }

    const qrValue = parseCheckInPayload(
      req.body.registrationCode ?? req.body.registrationId ?? req.body.qrToken
    )
    if (!qrValue) {
      return res.status(400).json({ message: 'QR pass is missing or invalid' })
    }

    const registrationFilter = mongoose.isValidObjectId(qrValue)
      ? { _id: qrValue }
      : { registrationCode: qrValue }
    const registration = await Registration.findOne(registrationFilter)
      .populate('student', 'name email collegeId')
      .populate('event', 'title date venue participationType')
      .populate('checkedInBy', 'name email')

    if (!registration || !registration.event) {
      return res.status(404).json({ message: 'Invalid QR code. No registration found.' })
    }
    if (!registration.event._id.equals(event._id)) {
      return res.status(400).json({
        message: 'This QR pass belongs to a different event',
      })
    }
    if (registration.registrationStatus !== 'confirmed') {
      return res.status(400).json({
        message: 'This registration is not confirmed (payment pending).',
        ...checkInResponseDetails(registration),
      })
    }

    const checkedInAt = new Date()
    const updated = await Registration.findOneAndUpdate(
      { _id: registration._id, event: event._id, checkedIn: false },
      {
        $set: {
          checkedIn: true,
          checkedInAt,
          checkedInBy: req.user._id,
          checkInTime: checkedInAt,
        },
      },
      { new: true }
    )
      .populate('student', 'name email collegeId')
      .populate('event', 'title date venue participationType')
      .populate('checkedInBy', 'name email')

    if (!updated) {
      const current = await Registration.findById(registration._id)
        .populate('student', 'name email collegeId')
        .populate('event', 'title date venue participationType')
        .populate('checkedInBy', 'name email')
      if (current?.checkedIn) {
        return res.status(409).json({
          message: `Already checked in at ${(
            current.checkedInAt || current.checkInTime
          )?.toISOString() || 'an unknown time'}`,
          checkInTime: current.checkedInAt || current.checkInTime,
          ...checkInResponseDetails(current),
        })
      }
      return res.status(404).json({ message: 'Registration not found' })
    }

    res.json({
      message: 'Check-in successful',
      checkInTime: updated.checkedInAt,
      ...checkInResponseDetails(updated),
    })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const registerForEvent = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid event id' })
    }

    const event = await Event.findById(id)
    if (!event) {
      return res.status(404).json({ message: 'Event not found' })
    }

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (event.date < today) {
      return res.status(400).json({ message: 'This event has already taken place' })
    }

    if (event.registrationFee > 0) {
      return res.status(400).json({
        message: 'This is a paid event. Please complete the payment to register.',
      })
    }

    let teamData = {}
    if (event.participationType === 'team') {
      const validation = validateTeamRegistration(event, req.body)
      if (validation.error) {
        return res.status(400).json({ message: validation.error })
      }
      teamData = validation.teamData
    }

    const existing = await Registration.findOne({
      student: req.user._id,
      event: event._id,
    })
    if (existing) {
      return res.status(409).json({ message: 'You are already registered for this event' })
    }

    const confirmedCount = await Registration.countDocuments({
      event: event._id,
      registrationStatus: 'confirmed',
    })
    if (confirmedCount >= event.maxCapacity) {
      return res.status(400).json({ message: 'Sorry, this event is full' })
    }

    const registration = await Registration.create({
      student: req.user._id,
      event: event._id,
      ...teamData,
      registrationCode: crypto.randomUUID(),
      paymentStatus: 'not_required',
      registrationStatus: 'confirmed',
    })

    res.status(201).json({ message: 'Registration confirmed', registration })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'You are already registered for this event' })
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message })
    }
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const getMyRegistrations = async (req, res) => {
  try {
    const registrations = await Registration.find({ student: req.user._id })
      .populate('event')
      .sort({ registeredAt: -1 })

    // Skip registrations whose event was deleted
    const validRegistrations = registrations.filter((reg) => reg.event)

    res.json({ count: validRegistrations.length, registrations: validRegistrations })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const getRegistrationById = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid registration id' })
    }

    const registration = await Registration.findById(id).populate('event')

    // Same answer for "does not exist" and "belongs to someone else"
    if (
      !registration ||
      !registration.event ||
      !registration.student.equals(req.user._id)
    ) {
      return res.status(404).json({ message: 'Registration not found' })
    }

    res.json({ registration })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}