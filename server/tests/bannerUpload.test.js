import { test } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { uploadEventBanner } from '../middleware/bannerUpload.js'

test('rejects unsupported and oversized event banners with clear 400 errors', async (t) => {
  const app = express()
  app.post('/upload', uploadEventBanner, (_req, res) => res.json({ uploaded: true }))
  const server = app.listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))

  const address = server.address()
  const url = `http://127.0.0.1:${address.port}/upload`
  const unsupportedForm = new FormData()
  unsupportedForm.append(
    'banner',
    new Blob(['not an image'], { type: 'image/gif' }),
    'banner.gif'
  )

  const unsupportedResponse = await fetch(url, {
    method: 'POST',
    body: unsupportedForm,
  })
  assert.equal(unsupportedResponse.status, 400)
  assert.match((await unsupportedResponse.json()).message, /JPEG, PNG, or WebP/)

  const oversizedForm = new FormData()
  oversizedForm.append(
    'banner',
    new Blob([Buffer.alloc(5 * 1024 * 1024 + 1)], { type: 'image/png' }),
    'banner.png'
  )
  const oversizedResponse = await fetch(url, {
    method: 'POST',
    body: oversizedForm,
  })
  assert.equal(oversizedResponse.status, 400)
  assert.match((await oversizedResponse.json()).message, /5 MB or smaller/)
})
