import mongoose from 'mongoose'
import Club from '../models/Club.js'
import Event from '../models/Event.js'

const startOfToday = () => {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const getClubs = async (req, res) => {
  try {
    const filter = { isActive: true }

    if (req.query.category) {
      filter.$or = [
        { category: req.query.category },
        { secondaryCategories: req.query.category },
      ]
    }

    if (req.query.search?.trim()) {
      const search = new RegExp(escapeRegex(req.query.search.trim()), 'i')
      filter.$and = [
        ...(filter.$or ? [{ $or: filter.$or }] : []),
        { $or: [{ name: search }, { shortCode: search }, { description: search }] },
      ]
      delete filter.$or
    }

    const clubs = await Club.find(filter).sort({ name: 1 }).lean()
    const ids = clubs.map((club) => club._id)
    const counts = ids.length
      ? await Event.aggregate([
          { $match: { club: { $in: ids }, date: { $gte: startOfToday() } } },
          { $group: { _id: '$club', count: { $sum: 1 } } },
        ])
      : []
    const countByClub = new Map(counts.map(({ _id, count }) => [String(_id), count]))

    res.json({
      count: clubs.length,
      clubs: clubs.map((club) => ({
        ...club,
        upcomingEventCount: countByClub.get(String(club._id)) || 0,
      })),
    })
  } catch (error) {
    res.status(500).json({ message: 'Could not load clubs', error: error.message })
  }
}

export const getClubById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid club id' })
    }

    const club = await Club.findOne({ _id: req.params.id, isActive: true }).lean()
    if (!club) {
      return res.status(404).json({ message: 'Club not found' })
    }

    const events = await Event.find({ club: club._id })
      .populate('club', 'name shortCode')
      .sort({ date: 1 })
      .lean()

    res.json({ club, count: events.length, events })
  } catch (error) {
    res.status(500).json({ message: 'Could not load club details', error: error.message })
  }
}
