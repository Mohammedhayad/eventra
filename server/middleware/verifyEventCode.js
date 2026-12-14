import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import Event from '../models/Event.js'

export const verifyEventCode = async (req, res, next) => {
  try {
    const eventId = req.params.eventId || req.params.id
    if (!mongoose.isValidObjectId(eventId)) {
      return res.status(400).json({ message: 'Invalid event id' })
    }

    const event = await Event.findById(eventId).select('createdBy')
    if (!event) {
      return res.status(404).json({ message: 'Event not found' })
    }
    if (req.user.role !== 'admin' && !event.createdBy.equals(req.user._id)) {
      return res.status(403).json({ message: 'Only this event creator can access its management data' })
    }

    const token = req.get('X-Event-Pin-Token')
    if (!token) {
      return res.status(401).json({ message: 'Event PIN verification is required' })
    }

    let session
    try {
      session = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
      return res.status(401).json({ message: 'Event PIN session is invalid or expired' })
    }
    if (
      session.purpose !== 'event_pin_verified' ||
      String(session.eventId) !== String(event._id) ||
      String(session.organizerId) !== String(req.user._id)
    ) {
      return res.status(401).json({ message: 'Event PIN session is invalid or expired' })
    }

    req.event = event
    next()
  } catch (error) {
    res.status(500).json({ message: 'Could not verify event access', error: error.message })
  }
}
