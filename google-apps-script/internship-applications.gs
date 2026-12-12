const SHEET_NAME = 'Internship Form Submission'
const FEEDBACK_SHEET_NAME = 'Client Feedback'
const MODERATION_SHEET_NAME = 'Feedback Moderation'
const DRIVE_FOLDER_ID = '' // Optional: add a Google Drive folder ID for uploaded CVs.
const READ_TOKEN = 'CHANGE_THIS_TO_A_LONG_SECRET_TOKEN'

function doGet(e) {
  const resource = e && e.parameter ? e.parameter.resource : ''
  if (resource === 'feedback-public') return jsonResponse_({ ok: true, feedback: getFeedback_(false) })
  if (!e || !e.parameter || e.parameter.token !== READ_TOKEN) {
    return jsonResponse_({ ok: false, error: 'Unauthorized' })
  }

  if (resource === 'feedback-admin') return jsonResponse_({ ok: true, feedback: getFeedback_(true) })

  try {
    const values = getApplicationsSheet_().getDataRange().getValues()
    const applications = values.slice(1).filter(row => row[0]).map(row => ({
      id: String(row[0]),
      submittedAt: row[1] instanceof Date ? row[1].toISOString() : String(row[1] || ''),
      name: String(row[2] || ''),
      email: String(row[3] || ''),
      phone: String(row[4] || ''),
      practiceArea: String(row[5] || ''),
      coverLetter: String(row[6] || ''),
      resumeName: String(row[7] || ''),
      resumeUrl: String(row[8] || ''),
      status: String(row[9] || ''),
    }))
    return jsonResponse_({ ok: true, applications: applications })
  } catch (error) {
    return jsonResponse_({ ok: false, error: String(error) })
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock()

  try {
    lock.waitLock(30000)
    const application = JSON.parse(e.postData.contents)
    if (application.type === 'feedback') return handleFeedback_(application)
    const sheet = getApplicationsSheet_()
    const applicationId = getNextApplicationId_(sheet)
    let resumeUrl = ''

    if (application.resumeBase64 && DRIVE_FOLDER_ID) {
      const bytes = Utilities.base64Decode(application.resumeBase64)
      const blob = Utilities.newBlob(bytes, application.resumeType, application.resumeName)
      resumeUrl = DriveApp.getFolderById(DRIVE_FOLDER_ID).createFile(blob).getUrl()
    }

    sheet.appendRow([
      applicationId,
      new Date(application.submittedAt || new Date()),
      application.name,
      application.email,
      application.phone,
      application.practiceArea,
      application.coverLetter || '',
      application.resumeName,
      resumeUrl,
      'Under Review',
    ])

    return jsonResponse_({ ok: true, applicationId: applicationId })
  } catch (error) {
    return jsonResponse_({ ok: false, error: String(error) })
  } finally {
    lock.releaseLock()
  }
}

function handleFeedback_(feedback) {
  if (feedback.action === 'reject') {
    if (feedback.adminToken !== READ_TOKEN) return jsonResponse_({ ok: false, error: 'Unauthorized' })
    const moderationSheet = getModerationSheet_()
    if (!findModerationRow_(moderationSheet, feedback.id)) moderationSheet.appendRow([feedback.id, 'Rejected', new Date()])
    return jsonResponse_({ ok: true })
  }

  if (feedback.action === 'update' || feedback.action === 'delete') {
    if (feedback.adminToken !== READ_TOKEN) return jsonResponse_({ ok: false, error: 'Unauthorized' })
    const sheet = getFeedbackSheet_()
    const rowNumber = findFeedbackRow_(sheet, feedback.id)
    if (!rowNumber) return jsonResponse_({ ok: false, error: 'Feedback not found.' })
    if (feedback.action === 'delete') sheet.deleteRow(rowNumber)
    else {
      const current = sheet.getRange(rowNumber, 3, 1, 6).getValues()[0]
      sheet.getRange(rowNumber, 3, 1, 6).setValues([[
        feedback.name ?? current[0],
        feedback.email ?? current[1],
        feedback.matter ?? current[2],
        feedback.rating !== undefined ? Number(feedback.rating) : current[3],
        feedback.message ?? current[4],
        feedback.status ?? current[5],
      ]])
    }
    return jsonResponse_({ ok: true })
  }

  const sheet = getFeedbackSheet_()
  sheet.appendRow([
    getNextFeedbackId_(sheet),
    new Date(feedback.submittedAt || new Date()),
    feedback.name || '',
    feedback.email || '',
    feedback.matter || '',
    Number(feedback.rating) || 5,
    feedback.message || '',
    'New',
  ])
  return jsonResponse_({ ok: true })
}

function getFeedback_(includePrivateFields) {
  const values = getFeedbackSheet_().getDataRange().getValues()
  return values.slice(1).filter(row => {
    if (!row[0]) return false
    if (!includePrivateFields && getModerationStatus_(String(row[0])) === 'Rejected') return false
    if (!includePrivateFields && (!String(row[2] || '').trim() || !String(row[6] || '').trim())) return false
    return true
  }).map(row => {
    const moderationStatus = getModerationStatus_(String(row[0]))
    const item = {
      id: String(row[0]),
      submittedAt: row[1] instanceof Date ? row[1].toISOString() : String(row[1] || ''),
      name: String(row[2] || ''),
      matter: String(row[4] || ''),
      rating: Number(row[5]) || 5,
      message: String(row[6] || ''),
      status: moderationStatus || String(row[7] || 'New'),
    }
    return includePrivateFields ? { ...item, email: String(row[3] || '') } : item
  })
}

function getModerationSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet()
  let sheet = spreadsheet.getSheetByName(MODERATION_SHEET_NAME)
  if (!sheet) sheet = spreadsheet.insertSheet(MODERATION_SHEET_NAME)
  if (sheet.getLastRow() === 0) sheet.appendRow(['Feedback ID', 'Moderation Status', 'Updated At'])
  return sheet
}

function getModerationStatus_(id) {
  const sheet = getModerationSheet_()
  const values = sheet.getDataRange().getValues()
  const row = values.slice(1).find(item => String(item[0]) === id)
  return row ? String(row[1] || '') : ''
}

function findModerationRow_(sheet, id) {
  const values = sheet.getRange(2, 1, Math.max(sheet.getLastRow() - 1, 1), 1).getValues()
  const index = values.findIndex(row => String(row[0]) === String(id))
  return index < 0 ? 0 : index + 2
}

function getFeedbackSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet()
  let sheet = spreadsheet.getSheetByName(FEEDBACK_SHEET_NAME)
  if (!sheet) sheet = spreadsheet.insertSheet(FEEDBACK_SHEET_NAME)
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Feedback ID', 'Submitted At', 'Full Name', 'Email Address', 'Matter Type', 'Rating', 'Feedback Message', 'Status'])
    sheet.setFrozenRows(1)
  }
  return sheet
}

function getNextFeedbackId_(sheet) {
  const values = sheet.getRange(2, 1, Math.max(sheet.getLastRow() - 1, 1), 1).getValues()
  const largest = values.reduce((max, row) => {
    const match = String(row[0]).match(/FB-(\d+)/i)
    return match ? Math.max(max, Number(match[1])) : max
  }, 1000)
  return 'FB-' + String(largest + 1).padStart(4, '0')
}

function findFeedbackRow_(sheet, id) {
  const values = sheet.getRange(2, 1, Math.max(sheet.getLastRow() - 1, 1), 1).getValues()
  const index = values.findIndex(row => String(row[0]) === String(id))
  return index < 0 ? 0 : index + 2
}

function getNextApplicationId_(sheet) {
  const nextNumber = Math.max(1, sheet.getLastRow())
  const year = String(new Date().getFullYear()).slice(-2)
  return 'SKLO/' + year + '/' + String(nextNumber).padStart(2, '0')
}

function getApplicationsSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet()
  let sheet = spreadsheet.getSheetByName(SHEET_NAME)
  if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME)

  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'Application ID',
      'Submitted At',
      'Full Name',
      'Email Address',
      'Phone Number',
      'Area of Interest / Legal Role',
      'Cover Letter / Statement of Purpose',
      'CV/Resume Name',
      'CV/Resume URL',
      'Status',
    ])
    sheet.setFrozenRows(1)
  }

  return sheet
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON)
}
