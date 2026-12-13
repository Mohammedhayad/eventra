import express from 'express'
import {
  getCategories,
  getEvents,
  getMyEvents,
  getEventById,
  getEventRegistrations,
  createEvent,
  updateEvent,
  deleteEvent,
} from '../controllers/eventController.js'
import { protect, authorizeRoles } from '../middleware/authMiddleware.js'
import { exportEventRegistrations } from '../controllers/exportController.js'
import {
  getEventCheckInPin,
  updateEventCheckInPin,
  verifyEventCheckInPin,
} from '../controllers/checkinController.js'
import { uploadEventBanner } from '../middleware/bannerUpload.js'
import { authorizeEventOwner } from '../middleware/eventAuthorization.js'

const router = express.Router()

// Anyone can read events
router.get('/categories', getCategories)
router.get('/', getEvents)
router.get('/mine', protect, authorizeRoles('organizer'), getMyEvents)
router.get(
  '/:eventId/my-pin',
  protect,
  authorizeRoles('organizer'),
  getEventCheckInPin
)
router.put(
  '/:eventId/my-pin',
  protect,
  authorizeRoles('organizer'),
  updateEventCheckInPin
)
router.post(
  '/:eventId/verify-checkin-pin',
  protect,
  authorizeRoles('organizer'),
  verifyEventCheckInPin
)
router.get(
  '/:id/registrations',
  protect,
  authorizeRoles('organizer'),
  getEventRegistrations
)
router.get('/:eventId/export-excel', protect, exportEventRegistrations)
router.get('/:id', getEventById)

// Only admins can create, edit and delete
router.post('/', protect, authorizeRoles('admin', 'organizer'), uploadEventBanner, createEvent)
router.put(
  '/:id',
  protect,
  authorizeRoles('admin', 'organizer'),
  authorizeEventOwner,
  uploadEventBanner,
  updateEvent
)
router.delete('/:id', protect, authorizeRoles('admin', 'organizer'), deleteEvent)

export default router