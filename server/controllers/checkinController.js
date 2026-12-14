import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import Event from '../models/Event.js'
import { isValidEventPin } from '../utils/validators.js'

const getOwnedEvent = async (req, res) => {
  const { eventId } = req.params
  if (!mongoose.isValidObjectId(eventId)) {
    res.status(400).json({ message: 'Invalid event id' })
    return null
  }

  const event = await Event.findById(eventId).select('+eventPin +checkInPin')
  if (!event) {
    res.status(404).json({ message: 'Event not found' })
    return null
  }
  if (req.user.role !== 'admin' && !event.createdBy.equals(req.user._id)) {
    res.status(403).json({ message: 'Only this event creator can access its Event PIN' })
    return null
  }

  return event
}

export const getEventCheckInPin = async (req, res) => {
  try {
    const event = await getOwnedEvent(req, res)
    if (!event) return
    const eventPin = event.eventPin || event.checkInPin
    if (!isValidEventPin(eventPin)) {
      return res.status(404).json({ message: 'Event PIN has not been set for this event' })
    }

    if (!event.eventPin) {
      event.eventPin = eventPin
      event.checkInPin = undefined
      await event.save()
    }

    res.json({ eventPin })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const updateEventCheckInPin = async (req, res) => {
  try {
    const event = await getOwnedEvent(req, res)
    if (!event) return

    const eventPin = req.body?.eventPin
    if (!isValidEventPin(eventPin)) {
      return res.status(400).json({ message: 'Event PIN must be exactly 6 digits' })
    }

    event.eventPin = eventPin
    event.checkInPin = undefined
    await event.save()
    res.json({ message: 'Event PIN updated' })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const verifyEventCheckInPin = async (req, res) => {
  try {
    const event = await getOwnedEvent(req, res)
    if (!event) return

    const submittedPin = req.body?.eventPin
    const eventPin = event.eventPin || event.checkInPin
    if (!isValidEventPin(submittedPin) || submittedPin !== eventPin) {
      return res.status(401).json({ message: 'Invalid 6-digit Event PIN' })
    }

    if (!event.eventPin) {
      event.eventPin = eventPin
      event.checkInPin = undefined
      await event.save()
    }

    const token = jwt.sign(
      {
        eventId: String(event._id),
        organizerId: String(req.user._id),
        purpose: 'event_pin_verified',
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    )
    res.json({ token })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}
