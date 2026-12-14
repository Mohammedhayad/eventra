import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildEventRegistrationWorkbook } from '../utils/eventRegistrationWorkbook.js'

const registrations = [
  {
    student: { name: 'Ada Student', email: 'ada@bmsit.in' },
    paymentStatus: 'paid',
    registeredAt: new Date('2026-12-01T10:00:00Z'),
    checkedIn: true,
    checkedInAt: new Date('2026-12-02T10:00:00Z'),
    checkedInBy: { name: 'Event Organizer' },
    teamName: 'Eventra Crew',
    teamLeader: {
      name: 'Ada Student',
      collegeEmail: 'ada@bmsit.in',
      contactNumber: '9876543210',
    },
    teamMembers: ['Grace Member'],
  },
  {
    student: { name: 'Alan Student', email: 'alan@bmsit.in' },
    paymentStatus: 'not_required',
    registeredAt: new Date('2026-12-01T11:00:00Z'),
    checkedIn: false,
    teamName: 'Compiler Team',
    teamLeader: {
      name: 'Alan Student',
      collegeEmail: 'alan@bmsit.in',
      contactNumber: '9876543211',
    },
    teamMembers: ['Linus Member'],
  },
]

test('creates the three team event sheets with roster and check-in details', async () => {
  const workbook = buildEventRegistrationWorkbook(
    { title: 'Team Event', participationType: 'team' },
    registrations
  )

  assert.deepEqual(workbook.worksheets.map((sheet) => sheet.name), [
    'All Registrations',
    'Checked In',
    'Not Checked In',
  ])
  assert.equal(workbook.getWorksheet('All Registrations').rowCount, 3)
  assert.equal(workbook.getWorksheet('Checked In').rowCount, 2)
  assert.equal(workbook.getWorksheet('Not Checked In').rowCount, 2)
  assert.ok(workbook.worksheets.every((sheet) =>
    !sheet.getRow(1).values.includes('Payment Status')
  ))
  assert.equal(workbook.getWorksheet('Checked In').getRow(1).getCell(10).value, 'Checked-In By')
  assert.equal(workbook.getWorksheet('Checked In').getRow(2).getCell(6).value, 'Grace Member')
  assert.equal(workbook.getWorksheet('Checked In').getRow(2).getCell(7).value, 2)

  const buffer = await workbook.xlsx.writeBuffer()
  assert.ok(buffer.byteLength > 0)
})

test('creates individual event columns and separates checked-in participants', () => {
  const workbook = buildEventRegistrationWorkbook(
    { title: 'Individual Event', participationType: 'individual' },
    registrations
  )
  const allRegistered = workbook.getWorksheet('All Registrations')

  assert.equal(allRegistered.getRow(1).getCell(2).value, 'Student Name')
  assert.equal(allRegistered.getRow(2).getCell(2).value, 'Ada Student')
  assert.ok(workbook.worksheets.every((sheet) =>
    !sheet.getRow(1).values.includes('Payment Status')
  ))
  assert.equal(workbook.getWorksheet('Checked In').rowCount, 2)
  assert.equal(workbook.getWorksheet('Not Checked In').rowCount, 2)
})
