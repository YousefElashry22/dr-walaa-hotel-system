export const pageConfig = {
  reservations: {
    title: 'الحجوزات', description: 'إدارة ومتابعة حجوزات النزلاء من مكان واحد.',
    singular: 'حجز', idPrefix: 'RES', search: ['id', 'guest', 'room'], columns: [
      ['id', 'رقم الحجز'], ['guest', 'النزيل'], ['room', 'الغرفة'], ['checkIn', 'تاريخ الوصول', 'date'], ['checkOut', 'تاريخ المغادرة', 'date'], ['amount', 'الإجمالي', 'currency'], ['status', 'الحالة', 'status'],
    ], fields: [
      ['guest', 'اسم النزيل (ابحث أو أضف)', 'text', true],
      ['guestPhone', 'رقم هاتف النزيل (للنزيل الجديد)', 'tel', true],
      ['room', 'رقم الغرفة', 'text', true],
      ['checkIn', 'تاريخ الوصول', 'date', true],
      ['checkOut', 'تاريخ المغادرة', 'date', true],
      ['numberOfGuests', 'عدد النزلاء', 'number', true],
      ['nightlyRate', 'سعر الليلة (ر.س)', 'number', true],
      ['status', 'حالة الحجز', 'select', true, ['قادم', 'مؤكد', 'مقيم حالياً', 'مكتمل', 'ملغي']],
    ],
  },
  guests: {
    title: 'النزلاء', description: 'ملفات ضيوفك وتفضيلاتهم وسجل إقامتهم.',
    singular: 'نزيل', idPrefix: 'GST', search: ['name', 'phone', 'email'], columns: [
      ['name', 'اسم النزيل'], ['phone', 'رقم التواصل'], ['email', 'البريد الإلكتروني'], ['nationality', 'الجنسية'], ['visits', 'عدد الزيارات'], ['type', 'التصنيف', 'status'],
    ], fields: [
      ['name', 'الاسم الكامل', 'text', true], ['phone', 'رقم التواصل', 'tel', true], ['email', 'البريد الإلكتروني', 'email', true], ['nationality', 'الجنسية', 'text', true], ['visits', 'عدد الزيارات', 'number', true], ['type', 'تصنيف النزيل', 'select', true, ['عادي', 'مميز', 'VIP']],
    ],
  },
  rooms: {
    title: 'الغرف', description: 'نظرة شاملة على الغرف وحالتها وتجهيزاتها.',
    singular: 'غرفة', idPrefix: '', search: ['number', 'type'], view: 'rooms', columns: [
      ['number', 'رقم الغرفة'], ['type', 'نوع الغرفة'], ['price', 'السعر / ليلة', 'currency'], ['facilities', 'المرافق'], ['status', 'الحالة', 'status'],
    ], fields: [
      ['number', 'رقم الغرفة', 'text', true], ['type', 'نوع الغرفة', 'roomType', true], ['price', 'السعر الافتراضي لليلة (ر.س)', 'number', true], ['status', 'حالة الغرفة', 'select', true, ['متاحة', 'صيانة', 'تنظيف']], ['facilities', 'المرافق', 'text', true], ['image', 'رابط صورة الغرفة', 'url', false],
    ],
  },
  roomTypes: {
    title: 'أنواع الغرف', description: 'إدارة فئات الإقامة والأسعار والمزايا.',
    singular: 'نوع غرفة', idPrefix: 'RT', search: ['name', 'description'], view: 'cards', columns: [
      ['name', 'الفئة'], ['description', 'الوصف'], ['capacity', 'السعة'], ['price', 'السعر / ليلة', 'currency'], ['facilities', 'المرافق'],
    ], fields: [
      ['name', 'اسم الفئة', 'text', true], ['description', 'الوصف', 'text', true], ['capacity', 'السعة (أشخاص)', 'number', true], ['price', 'السعر الافتراضي (ر.س)', 'number', true], ['facilities', 'المرافق', 'text', true], ['image', 'رابط صورة الغرفة', 'url', false],
    ],
  },
  employees: {
    title: 'الموظفون', description: 'فريق العمل، الأقسام، ومعلومات التواصل.',
    singular: 'موظف', idPrefix: 'EMP', search: ['name', 'role', 'department'], columns: [
      ['name', 'الموظف'], ['role', 'المسمى الوظيفي'], ['department', 'القسم'], ['phone', 'رقم التواصل'], ['email', 'البريد الإلكتروني'], ['salary', 'الراتب', 'currency'],
    ], fields: [
      ['name', 'الاسم الكامل', 'text', true], ['role', 'المسمى الوظيفي', 'text', true], ['department', 'القسم', 'text', true], ['phone', 'رقم التواصل', 'tel', true], ['email', 'البريد الإلكتروني', 'email', true], ['salary', 'الراتب (ر.س)', 'number', true],
    ],
  },
  services: {
    title: 'الخدمات', description: 'الخدمات والتجارب التي تجعل إقامة ضيوفك استثنائية.',
    singular: 'خدمة', idPrefix: 'SRV', search: ['name', 'category'], view: 'services', columns: [
      ['name', 'الخدمة'], ['description', 'الوصف'], ['category', 'التصنيف'], ['price', 'السعر', 'currency'],
    ], fields: [
      ['name', 'اسم الخدمة', 'text', true], ['description', 'الوصف', 'text', true], ['category', 'التصنيف', 'text', true], ['price', 'السعر (ر.س)', 'number', true], ['image', 'رابط صورة الخدمة', 'url', false],
    ],
  },
  payments: {
    title: 'المدفوعات', description: 'تتبع المعاملات المالية وحالات السداد والاسترداد.',
    singular: 'دفعة', idPrefix: 'PAY', search: ['id', 'reservation', 'guest'], columns: [
      ['id', 'رقم العملية'], ['reservation', 'رقم الحجز'], ['guest', 'النزيل'], ['method', 'طريقة الدفع'], ['amount', 'المبلغ', 'currency'], ['date', 'التاريخ', 'date'], ['status', 'الحالة', 'status'],
    ], fields: [
      ['reservation', 'رقم الحجز', 'text', true], ['guest', 'اسم النزيل', 'text', true], ['method', 'طريقة الدفع', 'select', true, ['بطاقة ائتمانية', 'مدى', 'تحويل بنكي', 'نقداً']], ['amount', 'المبلغ (ر.س)', 'number', true], ['date', 'تاريخ الدفع', 'date', true], ['status', 'حالة الدفع', 'select', true, ['مكتمل', 'معلق', 'مسترد']],
    ],
  },
}
