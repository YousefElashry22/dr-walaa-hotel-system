import jwt from 'jsonwebtoken'
import { config } from '../config/environment.js'

export function authenticate(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) {
    return res.status(401).json({ success: false, message: 'يجب تسجيل الدخول للمتابعة', data: null })
  }

  try {
    req.user = jwt.verify(token, config.jwtSecret)
    next()
  } catch {
    res.status(401).json({ success: false, message: 'انتهت صلاحية الجلسة أو أن رمز الدخول غير صالح', data: null })
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'ليس لديك صلاحية لتنفيذ هذا الإجراء', data: null })
    }
    next()
  }
}
