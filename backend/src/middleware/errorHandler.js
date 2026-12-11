export function notFound(req, res) {
  res.status(404).json({ success: false, message: 'API route not found', data: null })
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)
  const foreignKeyFailure = error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY'
    || /FOREIGN KEY constraint failed/i.test(error.message || '')
  const uniqueFailure = error.code === 'SQLITE_CONSTRAINT_UNIQUE'
    || /UNIQUE constraint failed/i.test(error.message || '')
  const databaseMessages = {
    SQLITE_CONSTRAINT_FOREIGNKEY: 'لا يمكن حذف هذا السجل لارتباطه بحجوزات أو سجلات أخرى.',
    SQLITE_CONSTRAINT_UNIQUE: 'هذه البيانات مسجلة مسبقاً.',
    SQLITE_CONSTRAINT_PRIMARYKEY: 'هذا المعرّف مستخدم بالفعل.',
    SQLITE_CONSTRAINT_CHECK: 'بعض القيم المدخلة غير صالحة.',
    SQLITE_CONSTRAINT_NOTNULL: 'أكمل الحقول المطلوبة قبل الحفظ.',
  }
  let status = error.status
  if (!status && error.code?.startsWith('SQLITE_CONSTRAINT')) {
    status = uniqueFailure || foreignKeyFailure || /PRIMARYKEY|TRIGGER/.test(error.code) ? 409 : 400
  }
  status ||= 500
  if (status >= 500) console.error(error)
  const message = uniqueFailure
    ? /employees\.email/i.test(error.message || '')
    ? 'البريد الإلكتروني مستخدم بالفعل.'
    : /employees\.phone/i.test(error.message || '')
      ? 'رقم التواصل مستخدم بالفعل.'
      : databaseMessages.SQLITE_CONSTRAINT_UNIQUE
    : foreignKeyFailure
    ? databaseMessages.SQLITE_CONSTRAINT_FOREIGNKEY
    : error.code === 'SQLITE_CONSTRAINT_TRIGGER'
    ? error.message.includes('already reserved')
      ? 'الغرفة محجوزة بالفعل خلال هذه التواريخ؛ اختر غرفة أو تواريخ أخرى.'
      : 'لا يمكن حذف هذا السجل لارتباطه بحجوزات أو سجلات أخرى.'
    : databaseMessages[error.code] || error.message
  res.status(status).json({
    success: false,
    message: status >= 500 ? 'Internal server error' : message,
    data: null,
  })
}
