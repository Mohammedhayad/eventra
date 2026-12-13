import mongoose from 'mongoose'
import User from '../models/User.js'
import Registration from '../models/Registration.js'

export const getAllRegistrations = async (req, res) => {
  try {
    const filter = {}
    const { eventId } = req.query

    if (eventId !== undefined) {
      if (typeof eventId !== 'string' || !mongoose.isValidObjectId(eventId)) {
        return res.status(400).json({ message: 'Invalid event id' })
      }
      filter.event = eventId
    }

    const registrations = await Registration.find(filter)
      .populate('student', 'name email collegeId')
      .populate('event', 'title date participationType minTeamSize maxTeamSize')
      .sort({ registeredAt: -1 })

    // Skip registrations whose student or event no longer exists
    const validRegistrations = registrations.filter(
      (registration) => registration.student && registration.event
    )

    res.json({
      count: validRegistrations.length,
      registrations: validRegistrations,
    })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 })
    res.json({ count: users.length, users })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params
    const { role } = req.body
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid user id' })
    }
    if (!['student', 'organizer'].includes(role)) {
      return res.status(400).json({ message: 'Role must be student or organizer' })
    }

    const user = await User.findById(id)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    if (user.role === 'admin') {
      return res.status(403).json({ message: 'Admin roles cannot be changed here' })
    }

    user.role = role
    await user.save()
    res.json({
      message: 'User role updated',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        collegeId: user.collegeId,
        createdAt: user.createdAt,
      },
    })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}