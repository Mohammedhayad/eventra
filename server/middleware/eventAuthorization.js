import mongoose from 'mongoose'
import Event from '../models/Event.js'

export const authorizeEventOwner = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid event id' })
    }

    const event = await Event.findById(req.params.id).select('createdBy')
    if (!event) {
      return res.status(404).json({ message: 'Event not found' })
    }
    if (req.user.role !== 'admin' && !event.createdBy.equals(req.user._id)) {
      return res.status(403).json({ message: 'You cannot edit this event' })
    }

    next()
  } catch (error) {
    res.status(500).json({ message: 'Could not verify event ownership', error: error.message })
  }
}
