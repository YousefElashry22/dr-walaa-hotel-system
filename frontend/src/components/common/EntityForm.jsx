import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import api from '../../services/api'

const emptyRecords = []

export default function EntityForm({ config, record, onSubmit, onCancel, guestRecords = emptyRecords, roomRecords = emptyRecords, roomTypeRecords = emptyRecords, lockRoom = false, submitLabel = 'حفظ البيانات' }) {
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    defaultValues: { numberOfGuests: 1, ...(record || {}), ...(record ? { status: record.operationalStatus || record.status } : {}) },
  })
  const checkIn = watch('checkIn')
  const checkOut = watch('checkOut')
  const [availableRooms, setAvailableRooms] = useState([])
  const [availabilityError, setAvailabilityError] = useState('')

  useEffect(() => {
    let active = true
    const operationalRooms = roomRecords.filter((room) => room.operationalStatus === 'متاحة' || room.status === 'متاحة')
    if (!checkIn && !checkOut) {
      setAvailableRooms(operationalRooms)
      setAvailabilityError('')
      return () => { active = false }
    }
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setAvailableRooms([])
      setAvailabilityError(checkIn && checkOut ? 'تاريخ المغادرة يجب أن يكون بعد تاريخ الوصول.' : '')
      return () => { active = false }
    }

    setAvailableRooms([])
    setAvailabilityError('')
    api.get('/availability', {
      params: {
        checkIn,
        checkOut,
        ...(record?.reservationId ? { excludeReservationId: record.reservationId } : {}),
      },
    }).then((response) => {
      if (active) setAvailableRooms(response.data.data)
    }).catch((error) => {
      if (active) {
        setAvailableRooms([])
        setAvailabilityError(error.response?.data?.message || 'تعذر التحقق من الغرف المتاحة.')
      }
    })

    return () => { active = false }
  }, [checkIn, checkOut, record?.reservationId, roomRecords])

  return (
    <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
      <div className="grid gap-4 sm:grid-cols-2">
        {config.fields.map(([name, label, type, required, options]) => (
          <label key={name} className={`form-label ${['facilities', 'guest'].includes(name) ? 'sm:col-span-2' : ''}`}>
            <span>{label}{required && <span className="text-red-500"> *</span>}</span>
            {type === 'select' || type === 'roomType' ? (
              <select className="form-input" {...register(name, {
                required: required ? 'هذا الحقل مطلوب' : false,
                onChange: type === 'roomType' ? (event) => {
                  const selectedType = roomTypeRecords.find((roomType) => roomType.name === event.target.value)
                  setValue('price', selectedType ? Number(selectedType.price) : '', { shouldDirty: true, shouldValidate: true })
                } : undefined,
              })}>
                <option value="">اختر {label}</option>
                {type === 'roomType'
                  ? roomTypeRecords.map((roomType) => <option key={roomType.id} value={roomType.name}>{roomType.name} · {roomType.capacity} أشخاص · {new Intl.NumberFormat('ar-SA').format(Number(roomType.price) || 0)} ر.س</option>)
                  : options.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            ) : (
              <>
              <input
                className="form-input"
                type={type}
                readOnly={(config.view === 'rooms' && name === 'price') || (lockRoom && name === 'room')}
                step={type === 'number' ? 'any' : undefined}
                list={name === 'guest' && guestRecords.length ? 'reservation-guest-options' : name === 'room' && roomRecords.length ? 'reservation-room-options' : undefined}
                placeholder={name === 'guest' ? 'ابحث بالاسم أو اكتب اسم نزيل جديد' : type === 'url' ? 'https://...' : ''}
                {...register(name, {
                required: required ? 'هذا الحقل مطلوب' : false,
                ...(type === 'email' ? { pattern: { value: /^\S+@\S+\.\S+$/, message: 'أدخل بريداً إلكترونياً صحيحاً' } } : {}),
                ...(type === 'number' ? { valueAsNumber: true, min: { value: name === 'numberOfGuests' ? 1 : 0, message: name === 'numberOfGuests' ? 'يجب أن يكون عدد النزلاء شخصاً واحداً على الأقل' : 'يجب أن تكون القيمة موجبة' } } : {}),
                onChange: name === 'guest' ? (event) => {
                  const guest = guestRecords.find((row) => row.name.toLocaleLowerCase() === event.target.value.trim().toLocaleLowerCase())
                  setValue('guestPhone', guest?.phone || '')
                } : name === 'room' ? (event) => {
                  const room = roomRecords.find((row) => row.number === event.target.value.trim())
                  if (room) setValue('nightlyRate', Number(room.price) || 0)
                } : undefined,
              })} />
              {name === 'guest' && guestRecords.length > 0 && <datalist id="reservation-guest-options">{guestRecords.map((guest) => <option key={guest.id} value={guest.name}>{guest.phone}</option>)}</datalist>}
              {name === 'room' && roomRecords.length > 0 && <datalist id="reservation-room-options">{availableRooms.map((room) => <option key={room.id} value={room.number}>{room.type}</option>)}</datalist>}
              </>
            )}
            {type === 'roomType' && roomTypeRecords.length === 0 && <span className="text-xs text-[#A34F49]">لا توجد أنواع غرف مسجلة. أضف نوع غرفة أولاً.</span>}
            {name === 'room' && availabilityError && <span className="text-xs text-[#A34F49]">{availabilityError}</span>}
            {name === 'room' && checkIn && checkOut && !availabilityError && availableRooms.length === 0 && <span className="text-xs text-muted">لا توجد غرف متاحة في الفترة المحددة.</span>}
            {errors[name] && <span className="text-xs text-red-600">{errors[name].message}</span>}
          </label>
        ))}
      </div>
      <div className="flex justify-start gap-3 border-t border-[#ECEAE3] pt-5">
        <button type="submit" className="button-primary">{submitLabel}</button>
        <button type="button" className="button-secondary" onClick={onCancel}>إلغاء</button>
      </div>
    </form>
  )
}
