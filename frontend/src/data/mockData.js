const roomImage = 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=85'
const suiteImage = 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=85'
const lobbyImage = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1400&q=85'
const spaImage = 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1000&q=85'
const diningImage = 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=85'

export const initialData = {
  reservations: [
    { id: 'RES-4092', guest: 'سارة الفيصل', room: '901', checkIn: '2026-12-09', checkOut: '2026-12-12', amount: 3750, status: 'مؤكد', phone: '+966 50 123 4567', payment: 'مدفوع' },
    { id: 'RES-4091', guest: 'طارق المنصور', room: '801', checkIn: '2026-12-07', checkOut: '2026-12-11', amount: 2040, status: 'مقيم حالياً', phone: '+966 55 234 5678', payment: 'مدفوع' },
    { id: 'RES-4090', guest: 'ليلى السبيعي', room: '412', checkIn: '2026-12-05', checkOut: '2026-12-08', amount: 1170, status: 'مكتمل', phone: '+966 54 345 6789', payment: 'مدفوع' },
    { id: 'RES-4089', guest: 'خالد الدوسري', room: '218', checkIn: '2026-12-10', checkOut: '2026-12-12', amount: 640, status: 'ملغي', phone: '+966 56 456 7890', payment: 'مسترد' },
    { id: 'RES-4088', guest: 'نورة الحربي', room: '305', checkIn: '2026-12-11', checkOut: '2026-12-15', amount: 2800, status: 'قادم', phone: '+966 59 567 8901', payment: 'بانتظار الدفع' },
    { id: 'RES-4087', guest: 'عبدالله القحطاني', room: '602', checkIn: '2026-12-12', checkOut: '2026-12-14', amount: 1650, status: 'مؤكد', phone: '+966 53 678 9012', payment: 'مدفوع' },
    { id: 'RES-4086', guest: 'ريم العتيبي', room: '110', checkIn: '2026-12-13', checkOut: '2026-12-16', amount: 2100, status: 'قادم', phone: '+966 58 789 0123', payment: 'بانتظار الدفع' },
  ],
  guests: [
    { id: 'GST-0219', name: 'سارة الفيصل', phone: '+966 50 123 4567', email: 'sara.alfaisal@email.com', nationality: 'سعودية', visits: 8, type: 'VIP' },
    { id: 'GST-0218', name: 'طارق المنصور', phone: '+966 55 234 5678', email: 'tariq.m@email.com', nationality: 'سعودي', visits: 3, type: 'مميز' },
    { id: 'GST-0217', name: 'ليلى السبيعي', phone: '+966 54 345 6789', email: 'layla.s@email.com', nationality: 'سعودية', visits: 5, type: 'عادي' },
    { id: 'GST-0216', name: 'خالد الدوسري', phone: '+966 56 456 7890', email: 'khalid.d@email.com', nationality: 'سعودي', visits: 2, type: 'عادي' },
    { id: 'GST-0215', name: 'نورة الحربي', phone: '+966 59 567 8901', email: 'noura.h@email.com', nationality: 'سعودية', visits: 4, type: 'مميز' },
    { id: 'GST-0214', name: 'عبدالله القحطاني', phone: '+966 53 678 9012', email: 'abdullah.q@email.com', nationality: 'سعودي', visits: 1, type: 'عادي' },
  ],
  rooms: [
    { id: '901', number: '901', type: 'جناح ملكي', price: 1250, status: 'مشغولة', facilities: 'إطلالة بحرية، جاكوزي، صالة خاصة', image: suiteImage },
    { id: '801', number: '801', type: 'جناح تنفيذي', price: 820, status: 'مشغولة', facilities: 'صالة، مكتب عمل، إطلالة مدينة', image: roomImage },
    { id: '412', number: '412', type: 'غرفة تنفيذية', price: 390, status: 'متاحة', facilities: 'سرير كينغ، مكتب، واي فاي', image: roomImage },
    { id: '218', number: '218', type: 'ديلوكس مزدوجة', price: 320, status: 'صيانة', facilities: 'سريران، شرفة، إطلالة حديقة', image: suiteImage },
    { id: '305', number: '305', type: 'غرفة ديلوكس', price: 540, status: 'متاحة', facilities: 'سرير كينغ، شرفة، آلة قهوة', image: roomImage },
    { id: '602', number: '602', type: 'جناح تنفيذي', price: 825, status: 'متاحة', facilities: 'صالة، مكتب عمل، إطلالة مدينة', image: suiteImage },
  ],
  roomTypes: [
    { id: 'RT-01', name: 'جناح ملكي', description: 'تجربة إقامة استثنائية بإطلالة بانورامية وخدمة خاصة.', capacity: 4, price: 1250, facilities: 'جاكوزي، صالة خاصة، إفطار', image: suiteImage },
    { id: 'RT-02', name: 'جناح تنفيذي', description: 'مساحة رحبة تجمع الراحة والأناقة لرحلات العمل.', capacity: 3, price: 820, facilities: 'صالة، مكتب عمل، إفطار', image: roomImage },
    { id: 'RT-03', name: 'غرفة ديلوكس', description: 'تصميم هادئ وإطلالة خلابة لإقامة مريحة.', capacity: 2, price: 540, facilities: 'شرفة، آلة قهوة، واي فاي', image: roomImage },
    { id: 'RT-04', name: 'ديلوكس مزدوجة', description: 'غرفة عملية وأنيقة للعائلة والأصدقاء.', capacity: 3, price: 320, facilities: 'سريران، شرفة، واي فاي', image: suiteImage },
  ],
  employees: [
    { id: 'EMP-014', name: 'فيصل العتيبي', role: 'مدير الفندق', phone: '+966 50 111 2200', email: 'faisal@daraldiyafa.sa', salary: 18000, department: 'الإدارة' },
    { id: 'EMP-013', name: 'مها الشمري', role: 'مديرة الاستقبال', phone: '+966 55 222 3300', email: 'maha@daraldiyafa.sa', salary: 9500, department: 'الاستقبال' },
    { id: 'EMP-012', name: 'عمر الزهراني', role: 'مشرف الغرف', phone: '+966 54 333 4400', email: 'omar@daraldiyafa.sa', salary: 7200, department: 'التدبير المنزلي' },
    { id: 'EMP-011', name: 'ريم الغامدي', role: 'مديرة المطعم', phone: '+966 56 444 5500', email: 'reem@daraldiyafa.sa', salary: 8500, department: 'المطاعم' },
  ],
  services: [
    { id: 'SRV-01', name: 'السبا والعلاج المائي', description: 'جلسات استرخاء وعناية بإشراف مختصين.', price: 450, category: 'العافية', image: spaImage },
    { id: 'SRV-02', name: 'مطعم المائدة الشرقية', description: 'أطباق محلية وعالمية بمكونات موسمية.', price: 180, category: 'المطاعم', image: diningImage },
    { id: 'SRV-03', name: 'النقل بسيارة فاخرة', description: 'تنقلات خاصة من وإلى المطار على مدار الساعة.', price: 300, category: 'النقل', image: lobbyImage },
    { id: 'SRV-04', name: 'إفطار داخل الغرفة', description: 'قائمة إفطار طازجة تقدم حتى باب الغرفة.', price: 95, category: 'الضيافة', image: diningImage },
  ],
  payments: [
    { id: 'PAY-6842', reservation: 'RES-4092', guest: 'سارة الفيصل', method: 'بطاقة ائتمانية', amount: 3750, date: '2026-12-09', status: 'مكتمل' },
    { id: 'PAY-6841', reservation: 'RES-4091', guest: 'طارق المنصور', method: 'مدى', amount: 2040, date: '2026-12-07', status: 'مكتمل' },
    { id: 'PAY-6840', reservation: 'RES-4089', guest: 'خالد الدوسري', method: 'تحويل بنكي', amount: 640, date: '2026-12-06', status: 'مسترد' },
    { id: 'PAY-6839', reservation: 'RES-4088', guest: 'نورة الحربي', method: '—', amount: 2800, date: '2026-12-08', status: 'معلق' },
    { id: 'PAY-6838', reservation: 'RES-4087', guest: 'عبدالله القحطاني', method: 'بطاقة ائتمانية', amount: 1650, date: '2026-12-08', status: 'مكتمل' },
  ],
}

export const dashboardData = {
  heroImage: lobbyImage,
  revenue: [
    { month: 'يوليو', actual: 96, target: 105 },
    { month: 'أغسطس', actual: 112, target: 111 },
    { month: 'سبتمبر', actual: 108, target: 118 },
    { month: 'أكتوبر', actual: 129, target: 126 },
    { month: 'نوفمبر', actual: 143, target: 138 },
    { month: 'ديسمبر', actual: 158, target: 150 },
  ],
}
