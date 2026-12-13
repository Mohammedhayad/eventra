import express from 'express'
import { getClubById, getClubs } from '../controllers/clubController.js'

const router = express.Router()

router.get('/', getClubs)
router.get('/:id', getClubById)

export default router
