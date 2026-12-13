import express from 'express'
import {
  registerForEvent,
  getMyRegistrations,
  getRegistrationById,
  checkInEventRegistration,
} from '../controllers/registrationController.js'
import { protect, authorizeRoles } from '../middleware/authMiddleware.js'
import { verifyEventCode } from '../middleware/verifyEventCode.js'

const router = express.Router()

router.post('/events/:id/register', protect, authorizeRoles('student'), registerForEvent)
router.post(
  '/events/:eventId/checkin',
  protect,
  authorizeRoles('organizer'),
  verifyEventCode,
  checkInEventRegistration
)
router.get('/registrations/my', protect, authorizeRoles('student'), getMyRegistrations)
router.get('/registrations/:id', protect, authorizeRoles('student'), getRegistrationById)

export default router