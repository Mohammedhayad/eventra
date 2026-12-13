import mongoose from 'mongoose'
import { EVENT_CATEGORIES } from '../utils/constants.js'
import { isValidEventPin } from '../utils/validators.js'

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [120, 'Title cannot be longer than 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: EVENT_CATEGORIES,
        message: 'Invalid category',
      },
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    time: {
      type: String,
      required: [true, 'Time is required'],
      trim: true,
    },
    venue: {
      type: String,
      required: [true, 'Venue is required'],
      trim: true,
    },
    maxCapacity: {
      type: Number,
      required: [true, 'Maximum capacity is required'],
      min: [1, 'Capacity must be at least 1'],
    },
    participationType: {
      type: String,
      enum: ['individual', 'team'],
      default: 'individual',
      required: true,
    },
    minTeamSize: {
      type: Number,
      default: 1,
      required() {
        return this.participationType === 'team'
      },
      validate: {
        validator(value) {
          return this.participationType !== 'team' || Number.isInteger(value) && value >= 2
        },
        message: 'Minimum team size must be an integer of at least 2',
      },
    },
    maxTeamSize: {
      type: Number,
      default: 1,
      required() {
        return this.participationType === 'team'
      },
      validate: [
        {
          validator(value) {
            return this.participationType !== 'team' ||
              Number.isInteger(value) && value >= this.minTeamSize
          },
          message: 'Maximum team size must be an integer at least as large as the minimum',
        },
      ],
    },
    registrationFee: {
      type: Number,
      default: 0,
      min: [0, 'Fee cannot be negative'],
    },
    eventPin: {
      type: String,
      required: [true, 'Event PIN is required'],
      match: [/^\d{6}$/, 'Event PIN must be exactly 6 digits'],
      minlength: 6,
      maxlength: 6,
      validate: {
        validator: isValidEventPin,
        message: 'Event PIN must be exactly 6 digits',
      },
      select: false,
    },
    // Hidden legacy field for migrating documents created before eventPin.
    checkInPin: {
      type: String,
      select: false,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    bannerUrl: {
      type: String,
      trim: true,
      default: '',
    },
    club: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
)

eventSchema.pre('validate', function migrateLegacyEventPin() {
  if (!this.eventPin && isValidEventPin(this.checkInPin)) {
    this.eventPin = this.checkInPin
    this.checkInPin = undefined
  }
})

const Event = mongoose.model('Event', eventSchema)

export default Event