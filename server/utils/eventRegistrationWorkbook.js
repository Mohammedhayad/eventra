import ExcelJS from 'exceljs'

const formatDate = (value) => (value ? new Date(value) : null)

export const buildEventRegistrationWorkbook = (event, registrations) => {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Eventra'
  workbook.created = new Date()
  workbook.subject = `Registrations for ${event.title}`

  const teamEvent = event.participationType === 'team'
  const columns = teamEvent
    ? [
        { header: 'S.No', key: 'serial', width: 10 },
        { header: 'Team Name', key: 'teamName', width: 24 },
        { header: 'Team Leader Name', key: 'leaderName', width: 24 },
        { header: 'Leader Email', key: 'leaderEmail', width: 30 },
        { header: 'Leader Contact', key: 'leaderContact', width: 18 },
        { header: 'Team Members', key: 'teamMembers', width: 40 },
        { header: 'Team Size', key: 'teamSize', width: 12 },
        { header: 'Check-In Status', key: 'checkInStatus', width: 18 },
        { header: 'Checked-In Time', key: 'checkedInAt', width: 24 },
      ]
    : [
        { header: 'S.No', key: 'serial', width: 10 },
        { header: 'Student Name', key: 'studentName', width: 24 },
        { header: 'College Email', key: 'collegeEmail', width: 30 },
        { header: 'Registration Date', key: 'registeredAt', width: 24 },
        { header: 'Check-In Status', key: 'checkInStatus', width: 18 },
        { header: 'Checked-In Time', key: 'checkedInAt', width: 24 },
      ]

  const makeRow = (registration, index) => {
    const checkedInAt = registration.checkedInAt || registration.checkInTime
    const row = {
      serial: index + 1,
      checkInStatus: registration.checkedIn ? 'Checked In' : 'Not Checked In',
      checkedInAt: formatDate(checkedInAt),
    }

    if (teamEvent) {
      return {
        ...row,
        teamName: registration.teamName || '',
        leaderName: registration.teamLeader?.name || '',
        leaderEmail: registration.teamLeader?.collegeEmail || '',
        leaderContact: registration.teamLeader?.contactNumber || '',
        teamMembers: (registration.teamMembers || []).join(', '),
        teamSize: 1 + (registration.teamMembers || []).length,
      }
    }

    return {
      ...row,
      studentName: registration.student?.name || '',
      collegeEmail: registration.student?.email || '',
      registeredAt: formatDate(registration.registeredAt),
    }
  }

  const addWorksheet = (name, records, includeCheckInBy = false) => {
    const worksheet = workbook.addWorksheet(name)
    worksheet.columns = includeCheckInBy
      ? [...columns, { header: 'Checked-In By', key: 'checkedInBy', width: 28 }]
      : columns
    records.forEach((registration, index) => {
      const row = makeRow(registration, index)
      if (includeCheckInBy) {
        row.checkedInBy = registration.checkedInBy?.name || ''
      }
      worksheet.addRow(row)
    })
    worksheet.getRow(1).font = { bold: true }
    worksheet.views = [{ state: 'frozen', ySplit: 1 }]
    worksheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: worksheet.columns.length },
    }
  }

  addWorksheet('All Registrations', registrations)
  addWorksheet(
    'Checked In',
    registrations.filter((registration) => registration.checkedIn),
    true
  )
  addWorksheet(
    'Not Checked In',
    registrations.filter((registration) => !registration.checkedIn)
  )

  return workbook
}
