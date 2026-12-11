import mongoose from 'mongoose'
import Event from './Event.js'
import { validateTeamRegistration } from '../utils/validators.js'

const teamLeaderSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    collegeEmail: { type: String, trim: true, lowercase: true },
    contactNumber: { type: String, trim: true },
  },
  { _id: false }
)

const registrationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['not_required', 'pending', 'paid'],
      default: 'not_required',
    },
    registrationStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled'],
      default: 'confirmed',
    },
    registrationCode: {
      type: String,
      required: true,
      unique: true,
    },
    teamName: {
      type: String,
      trim: true,
    },
    teamLeader: {
      type: teamLeaderSchema,
      default: undefined,
    },
    teamMembers: {
      type: [{ type: String, trim: true }],
      default: undefined,
    },
    checkedIn: {
      type: Boolean,
      default: false,
    },
    checkedInAt: {
      type: Date,
      default: null,
    },
    checkedInBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    checkInTime: {
      type: Date,
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
)

registrationSchema.pre('validate', async function validateTeamFields() {
  if (!this.event) return

  const event = await Event.findById(this.event).select(
    'participationType minTeamSize maxTeamSize'
  )
  if (!event || event.participationType !== 'team') return

  const validation = validateTeamRegistration(event, this)
  if (validation.error) {
    this.invalidate('teamName', validation.error)
  }
})

// A student can register for a given event only once
registrationSchema.index({ student: 1, event: 1 }, { unique: true })

const Registration = mongoose.model('Registration', registrationSchema)

export default Registration