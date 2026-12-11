import crypto from 'crypto'
import fs from 'fs'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'

const currentDirectory = path.dirname(fileURLToPath(import.meta.url))
export const BANNER_UPLOAD_DIRECTORY = path.resolve(
  currentDirectory,
  '../uploads/banners'
)

fs.mkdirSync(BANNER_UPLOAD_DIRECTORY, { recursive: true })

const MIME_EXTENSIONS = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
])

const upload = multer({
  storage: multer.diskStorage({
    destination: BANNER_UPLOAD_DIRECTORY,
    filename: (_req, file, callback) => {
      callback(null, `${crypto.randomUUID()}${MIME_EXTENSIONS.get(file.mimetype)}`)
    },
  }),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!MIME_EXTENSIONS.has(file.mimetype)) {
      const error = new Error('Banner must be a JPEG, PNG, or WebP image')
      error.code = 'UNSUPPORTED_BANNER_TYPE'
      return callback(error)
    }
    callback(null, true)
  },
}).single('banner')

export const uploadEventBanner = (req, res, next) => {
  upload(req, res, (error) => {
    if (!error) return next()

    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Banner image must be 5 MB or smaller' })
    }
    if (error.code === 'UNSUPPORTED_BANNER_TYPE') {
      return res.status(400).json({ message: error.message })
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ message: 'Upload a single banner image using the banner field' })
    }
    return res.status(400).json({ message: error.message || 'Banner upload failed' })
  })
}
