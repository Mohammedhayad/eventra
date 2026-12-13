export const ALLOWED_EMAIL_DOMAIN = 'bmsit.in'

const COLLEGE_EMAIL_REGEX = new RegExp(`^[^\\s@]+@${ALLOWED_EMAIL_DOMAIN.replace('.', '\\.')}$`, 'i')

export const COLLEGE_EMAIL_MESSAGE =
  `Please use your college mail id (example: name@${ALLOWED_EMAIL_DOMAIN}) to login`

export const isCollegeEmail = (email) =>
  typeof email === 'string' && COLLEGE_EMAIL_REGEX.test(email.trim())

export const isValidCheckInPin = (pin) =>
  typeof pin === 'string' && pin.length === 6 && /^\d{6}$/.test(pin)

export const validateTeamRegistration = (event, body) => {
  const data = body && typeof body === 'object' ? body : {}
  const leader = data.teamLeader && typeof data.teamLeader === 'object'
    ? data.teamLeader
    : {}

  if (typeof data.teamName !== 'string' || !data.teamName.trim()) {
    return { error: 'Team name is required' }
  }
  if (typeof leader.name !== 'string' || !leader.name.trim()) {
    return { error: 'Team leader name is required' }
  }
  if (typeof leader.collegeEmail !== 'string' || !isCollegeEmail(leader.collegeEmail)) {
    return {
      error: `Team leader college email must use the ${ALLOWED_EMAIL_DOMAIN} domain`,
    }
  }
  if (
    typeof leader.contactNumber !== 'string' ||
    !/^\d{10}$/.test(leader.contactNumber.trim())
  ) {
    return { error: 'Team leader contact number must be a 10-digit phone number' }
  }
  if (!Array.isArray(data.teamMembers)) {
    return { error: 'Team members must be a list of names' }
  }

  const teamMembers = data.teamMembers.map((name) =>
    typeof name === 'string' ? name.trim() : ''
  )
  if (teamMembers.some((name) => !name)) {
    return { error: 'Team member names cannot be empty' }
  }

  const totalSize = 1 + teamMembers.length
  if (totalSize < event.minTeamSize || totalSize > event.maxTeamSize) {
    return {
      error: `Team size must be between ${event.minTeamSize} and ${event.maxTeamSize} members`,
    }
  }

  return {
    teamData: {
      teamName: data.teamName.trim(),
      teamLeader: {
        name: leader.name.trim(),
        collegeEmail: leader.collegeEmail.trim().toLowerCase(),
        contactNumber: leader.contactNumber.trim(),
      },
      teamMembers,
    },
  }
}