import api from '../services/api'

const filenameFromHeader = (header, eventTitle) => {
  const match = header?.match(/filename="?([^";]+)"?/i)
  return match?.[1] || `${eventTitle.replace(/[^\w -]/g, '').trim().replace(/\s+/g, '_')}_Registrations.xlsx`
}

export const downloadEventReport = async (eventId, eventTitle, requestConfig = {}) => {
  const response = await api.get(`/events/${eventId}/export-excel`, {
    ...requestConfig,
    responseType: 'blob',
  })
  const filename = filenameFromHeader(
    response.headers['content-disposition'],
    eventTitle
  )

  if (typeof window.showSaveFilePicker === 'function') {
    try {
      const fileHandle = await window.showSaveFilePicker({
        suggestedName: filename,
        startIn: 'downloads',
        types: [
          {
            description: 'Excel workbook',
            accept: {
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': [
                '.xlsx',
              ],
            },
          },
        ],
      })
      const writable = await fileHandle.createWritable()
      await writable.write(response.data)
      await writable.close()
      return
    } catch (error) {
      if (error.name === 'AbortError') return
      throw error
    }
  }

  const url = URL.createObjectURL(response.data)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
