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
import { verifyEventCode } from '../middleware/verifyEventCode.js'

const router = express.Router()

// Anyone can read events
router.get('/categories', getCategories)
router.get('/', getEvents)
router.get('/mine', protect, authorizeRoles('organizer'), getMyEvents)
router.get(
  '/:eventId/my-pin',
  protect,
  authorizeRoles('admin', 'organizer'),
  getEventCheckInPin
)
router.put(
  '/:eventId/my-pin',
  protect,
  authorizeRoles('admin', 'organizer'),
  updateEventCheckInPin
)
router.post(
  '/:eventId/verify-pin',
  protect,
  authorizeRoles('admin', 'organizer'),
  verifyEventCheckInPin
)
router.get(
  '/:eventId/registrations',
  protect,
  authorizeRoles('organizer'),
  verifyEventCode,
  getEventRegistrations
)
router.get(
  '/:eventId/export-excel',
  protect,
  authorizeRoles('admin', 'organizer'),
  verifyEventCode,
  exportEventRegistrations
)
router.get('/:id', getEventById)

router.post('/', protect, authorizeRoles('admin', 'organizer'), uploadEventBanner, createEvent)
// Edits and deletions require the event creator's verified Event PIN session.
router.put(
  '/:id',
  protect,
  authorizeRoles('admin', 'organizer'),
  verifyEventCode,
  uploadEventBanner,
  updateEvent
)
router.delete(
  '/:id',
  protect,
  authorizeRoles('admin', 'organizer'),
  verifyEventCode,
  deleteEvent
)

export default router