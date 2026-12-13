import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import Event from '../models/Event.js'
import { isValidCheckInPin } from '../utils/validators.js'

const getOwnedEvent = async (req, res) => {
  const { eventId } = req.params
  if (!mongoose.isValidObjectId(eventId)) {
    res.status(400).json({ message: 'Invalid event id' })
    return null
  }

  const event = await Event.findById(eventId).select('+checkInPin')
  if (!event) {
    res.status(404).json({ message: 'Event not found' })
    return null
  }
  if (req.user.role !== 'organizer' || !event.createdBy.equals(req.user._id)) {
    res.status(403).json({ message: 'Only this event organizer can access its check-in PIN' })
    return null
  }

  return event
}

export const getEventCheckInPin = async (req, res) => {
  try {
    const event = await getOwnedEvent(req, res)
    if (!event) return
    if (!isValidCheckInPin(event.checkInPin)) {
      return res.status(404).json({ message: 'Check-in PIN has not been set for this event' })
    }

    res.json({ pin: event.checkInPin })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const updateEventCheckInPin = async (req, res) => {
  try {
    const event = await getOwnedEvent(req, res)
    if (!event) return

    const pin = req.body?.pin
    if (!isValidCheckInPin(pin)) {
      return res.status(400).json({ message: 'Check-in PIN must be exactly 6 digits' })
    }

    event.checkInPin = pin
    await event.save()
    res.json({ message: 'Check-in PIN updated' })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const verifyEventCheckInPin = async (req, res) => {
  try {
    const event = await getOwnedEvent(req, res)
    if (!event) return

    const pin = req.body?.pin
    if (!isValidCheckInPin(pin) || pin !== event.checkInPin) {
      return res.status(401).json({ message: 'Invalid 6-digit check-in PIN' })
    }

    const token = jwt.sign(
      {
        eventId: String(event._id),
        organizerId: String(req.user._id),
        purpose: 'checkin',
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    )
    res.json({ token })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}
