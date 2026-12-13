import express from 'express'
import { getEventAnalytics } from '../controllers/analyticsController.js'
import { protect, authorizeRoles } from '../middleware/authMiddleware.js'

const router = express.Router()

router.get(
  '/:eventId/analytics',
  protect,
  authorizeRoles('admin', 'organizer'),
  getEventAnalytics
)

export default router
