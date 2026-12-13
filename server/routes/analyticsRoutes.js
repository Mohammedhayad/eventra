import express from 'express'
import { getEventAnalytics } from '../controllers/analyticsController.js'
import { protect, authorizeRoles } from '../middleware/authMiddleware.js'
import { verifyEventCode } from '../middleware/verifyEventCode.js'

const router = express.Router()

router.get(
  '/:eventId/analytics',
  protect,
  authorizeRoles('admin', 'organizer'),
  verifyEventCode,
  getEventAnalytics
)

export default router
