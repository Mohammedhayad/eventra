import mongoose from 'mongoose'
import Event from '../models/Event.js'
import Registration from '../models/Registration.js'
import { buildEventRegistrationWorkbook } from '../utils/eventRegistrationWorkbook.js'

const safeFilename = (title) =>
  title
    .normalize('NFKD')
    .replace(/[^\w -]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-') || 'event'

export const exportEventRegistrations = async (req, res) => {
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
      !['admin', 'organizer'].includes(req.user.role) ||
      (req.user.role !== 'admin' && !event.createdBy.equals(req.user._id))
    ) {
      return res.status(403).json({ message: 'You cannot export registrations for this event' })
    }

    const registrations = await Registration.find({
      event: event._id,
      registrationStatus: 'confirmed',
    })
      .populate('student', 'name email')
      .populate('checkedInBy', 'name email')
      .sort({ registeredAt: 1 })

    const workbook = buildEventRegistrationWorkbook(event, registrations)
    const buffer = await workbook.xlsx.writeBuffer()
    const filename = `${safeFilename(event.title)}-registrations.xlsx`
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    res.send(Buffer.from(buffer))
  } catch (error) {
    res.status(500).json({ message: 'Could not export event registrations', error: error.message })
  }
}
