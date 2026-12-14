import mongoose from 'mongoose'
import Event from '../models/Event.js'
import Payment from '../models/Payment.js'
import Registration from '../models/Registration.js'

export const getEventAnalytics = async (req, res) => {
  try {
    const { eventId } = req.params
    if (!mongoose.isValidObjectId(eventId)) {
      return res.status(400).json({ message: 'Invalid event id' })
    }

    const event = await Event.findById(eventId)
      .select('title participationType registrationFee club createdBy date')
      .populate('club', 'name shortCode')

    if (!event) {
      return res.status(404).json({ message: 'Event not found' })
    }
    if (
      !['admin', 'organizer'].includes(req.user.role) ||
      (req.user.role !== 'admin' && !event.createdBy.equals(req.user._id))
    ) {
      return res.status(403).json({ message: 'You cannot view analytics for this event' })
    }

    const [registrationStats, revenueStats, registrations] = await Promise.all([
      Registration.aggregate([
        {
          $match: {
            event: event._id,
            registrationStatus: 'confirmed',
          },
        },
        {
          $group: {
            _id: null,
            totalRegistrations: { $sum: 1 },
            checkedInCount: {
              $sum: { $cond: [{ $eq: ['$checkedIn', true] }, 1, 0] },
            },
            notCheckedInCount: {
              $sum: { $cond: [{ $ne: ['$checkedIn', true] }, 1, 0] },
            },
            teamParticipants: {
              $sum: {
                $add: [
                  1,
                  {
                    $size: {
                      $cond: [{ $isArray: '$teamMembers' }, '$teamMembers', []],
                    },
                  },
                ],
              },
            },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { status: 'paid' } },
        {
          $lookup: {
            from: 'registrations',
            localField: 'registration',
            foreignField: '_id',
            as: 'registrationDoc',
          },
        },
        { $unwind: '$registrationDoc' },
        { $match: { 'registrationDoc.event': event._id } },
        { $group: { _id: null, revenueCollected: { $sum: '$amount' } } },
      ]),
      Registration.find({
        event: event._id,
        registrationStatus: 'confirmed',
      })
        .populate('student', 'name email collegeId')
        .sort({ registeredAt: 1 }),
    ])

    const stats = registrationStats[0] || {
      totalRegistrations: 0,
      checkedInCount: 0,
      notCheckedInCount: 0,
      teamParticipants: 0,
    }
    const totalRegistrations = stats.totalRegistrations
    const checkedInCount = stats.checkedInCount

    res.json({
      event: {
        _id: event._id,
        title: event.title,
        participationType: event.participationType,
        status: event.date >= new Date() ? 'upcoming' : 'completed',
        fee: event.registrationFee,
        club: event.club,
      },
      totalRegistrations,
      checkedInCount,
      notCheckedInCount: stats.notCheckedInCount,
      attendanceRate: totalRegistrations
        ? (checkedInCount / totalRegistrations) * 100
        : 0,
      totalParticipants: event.participationType === 'team'
        ? stats.teamParticipants
        : totalRegistrations,
      revenueCollected: revenueStats[0]?.revenueCollected || 0,
      registrations,
    })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}
