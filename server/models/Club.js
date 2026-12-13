import mongoose from 'mongoose'

export const CLUB_CATEGORIES = [
  'Professional Societies',
  'Technical Clubs',
  'Cultural & Performing Arts Clubs',
  'Literature & Communication Clubs',
  'Social Responsibility Clubs',
  'Environment Clubs',
  'National Service',
  'Inclusion & Welfare Cells',
  'Professional & Social Exposure',
]

const clubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    shortCode: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: CLUB_CATEGORIES,
    },
    secondaryCategories: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    description: {
      type: String,
      default: 'More details coming soon.',
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
)

const Club = mongoose.model('Club', clubSchema)

export default Club
