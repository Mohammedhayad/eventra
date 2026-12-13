import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateTeamRegistration } from '../utils/validators.js'
import mongoose from 'mongoose'
import Event from '../models/Event.js'

const event = { minTeamSize: 2, maxTeamSize: 3 }
const eventFields = {
  title: 'Team Event',
  description: 'A team event',
  category: 'Technical',
  date: new Date('2027-01-01'),
  time: '9:00 AM',
  venue: 'Campus',
  maxCapacity: 100,
  eventPin: '123456',
  createdBy: new mongoose.Types.ObjectId(),
}
const registration = {
  teamName: '  Eventra Crew  ',
  teamLeader: {
    name: '  Ada Student ',
    collegeEmail: 'ADA@BMSIT.IN ',
    contactNumber: '9876543210',
  },
  teamMembers: [' Grace Member '],
}

test('accepts and normalizes a valid team registration at the minimum size', () => {
  const result = validateTeamRegistration(event, registration)

  assert.equal(result.error, undefined)
  assert.deepEqual(result.teamData, {
    teamName: 'Eventra Crew',
    teamLeader: {
      name: 'Ada Student',
      collegeEmail: 'ada@bmsit.in',
      contactNumber: '9876543210',
    },
    teamMembers: ['Grace Member'],
  })
})

test('accepts the inclusive maximum team size', () => {
  const result = validateTeamRegistration(event, {
    ...registration,
    teamMembers: ['Grace', 'Linus'],
  })

  assert.equal(result.error, undefined)
})

test('rejects invalid leader email, phone, blank teammate names, and out-of-range sizes', () => {
  assert.match(
    validateTeamRegistration(event, {
      ...registration,
      teamLeader: { ...registration.teamLeader, collegeEmail: 'ada@gmail.com' },
    }).error,
    /bmsit\.in/
  )
  assert.match(
    validateTeamRegistration(event, {
      ...registration,
      teamLeader: { ...registration.teamLeader, contactNumber: '12345' },
    }).error,
    /10-digit/
  )
  assert.match(
    validateTeamRegistration(event, {
      ...registration,
      teamMembers: ['  '],
    }).error,
    /cannot be empty/
  )
  assert.match(
    validateTeamRegistration(event, {
      ...registration,
      teamMembers: ['Grace', 'Linus', 'Margaret'],
    }).error,
    /between 2 and 3/
  )
})

test('event model requires valid team size bounds only for team events', async () => {
  const individualEvent = new Event(eventFields)
  await individualEvent.validate()
  assert.equal(individualEvent.minTeamSize, 1)
  assert.equal(individualEvent.maxTeamSize, 1)

  const validTeamEvent = new Event({
    ...eventFields,
    participationType: 'team',
    minTeamSize: 2,
    maxTeamSize: 2,
  })
  await validTeamEvent.validate()

  const invalidTeamEvent = new Event({
    ...eventFields,
    participationType: 'team',
    minTeamSize: 3,
    maxTeamSize: 2,
  })
  await assert.rejects(invalidTeamEvent.validate())
})

test('event model requires a hidden six-digit Event PIN', async () => {
  assert.equal(Event.schema.path('eventPin').options.select, false)

  const missingPin = new Event({ ...eventFields, eventPin: undefined })
  await assert.rejects(missingPin.validate())

  const invalidPin = new Event({ ...eventFields, eventPin: '12A456' })
  await assert.rejects(invalidPin.validate())

  const pinWithNewline = new Event({ ...eventFields, eventPin: '123456\n' })
  await assert.rejects(pinWithNewline.validate())
})

test('event model migrates legacy check-in PIN values to eventPin', async () => {
  const legacyEvent = new Event({
    ...eventFields,
    eventPin: undefined,
    checkInPin: '654321',
  })

  await legacyEvent.validate()
  assert.equal(legacyEvent.eventPin, '654321')
  assert.equal(legacyEvent.checkInPin, undefined)
})
