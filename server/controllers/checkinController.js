import Registration from '../models/Registration.js'

const cleanCode = (value) => {
  if (typeof value !== 'string') return ''
  const code = value.trim()
  if (!code.startsWith('{')) return code

  try {
    const payload = JSON.parse(code)
    return typeof payload.registrationCode === 'string'
      ? payload.registrationCode.trim()
      : ''
  } catch {
    return ''
  }
}

export const checkInStudent = async (req, res) => {
  try {
    const code = cleanCode(req.body.registrationCode)

    if (!code) {
      return res.status(400).json({ message: 'QR code is missing' })
    }

    const registration = await Registration.findOne({ registrationCode: code })
      .populate('student', 'name email collegeId')
      .populate('event', 'title date venue participationType')

    if (!registration || !registration.student || !registration.event) {
      return res.status(404).json({ message: 'Invalid QR code. No registration found.' })
    }

    const details = {
      student: registration.student,
      event: registration.event,
      team: registration.event.participationType === 'team'
        ? {
            teamName: registration.teamName,
            teamLeader: registration.teamLeader,
            teamMembers: registration.teamMembers,
          }
        : null,
    }

    if (registration.registrationStatus !== 'confirmed') {
      return res.status(400).json({
        message: 'This registration is not confirmed (payment pending).',
        ...details,
      })
    }

    if (registration.checkedIn) {
      return res.status(409).json({
        message: 'Already checked in',
        checkInTime: registration.checkedInAt || registration.checkInTime,
        ...details,
      })
    }

    // Succeeds only if nobody else checked this registration in a moment ago
    const checkedInAt = new Date()
    const updated = await Registration.findOneAndUpdate(
      { _id: registration._id, checkedIn: false },
      {
        checkedIn: true,
        checkedInAt,
        checkedInBy: req.user._id,
        checkInTime: checkedInAt,
      },
      { new: true }
    )

    if (!updated) {
      return res.status(409).json({ message: 'Already checked in', ...details })
    }

    res.json({
      message: 'Check-in successful',
      checkInTime: updated.checkInTime,
      ...details,
    })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}