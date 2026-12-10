import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api from '../services/api'
import { useAuth } from './AuthContext'

const DataContext = createContext(null)
const emptyCollections = {
  reservations: [], guests: [], rooms: [], roomTypes: [], employees: [], services: [], payments: [],
}

export function DataProvider({ children }) {
  const { isManager, isAuthenticated } = useAuth()
  const [collections, setCollections] = useState(emptyCollections)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const endpoints = {
    reservations: 'reservations',
    guests: 'guests',
    rooms: 'rooms',
    roomTypes: 'room-types',
    employees: 'employees',
    services: 'services',
    payments: 'payments',
  }

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setCollections(emptyCollections)
      setError('')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const visibleEntries = Object.entries(endpoints).filter(([key]) =>
        isManager || !['employees', 'payments'].includes(key),
      )
      const entries = await Promise.all(visibleEntries.map(async ([key, endpoint]) => {
        const response = await api.get(`/${endpoint}`)
        return [key, response.data.data || []]
      }))
      setCollections((previous) => {
        const next = { ...previous }
        if (!isManager) {
          next.employees = []
          next.payments = []
        }
        entries.forEach(([key, rows]) => { next[key] = rows })
        return next
      })
    } catch (requestError) {
      console.error(requestError)
      setError(requestError.response?.data?.message || 'تعذر الاتصال بخادم الفندق')
    } finally {
      setLoading(false)
    }
  }, [isAuthenticated, isManager])

  useEffect(() => { refresh() }, [refresh])

  const numericId = (id) => String(id).replace(/^[A-Z]+-/, '')

  const addRecord = async (key, record) => {
    const endpoint = endpoints[key]
    if (!endpoint) throw new Error(`Unknown collection: ${key}`)
    await api.post(`/${endpoint}`, record)
    await refresh()
  }

  const updateRecord = async (key, id, updates) => {
    const endpoint = endpoints[key]
    await api.put(`/${endpoint}/${numericId(id)}`, updates)
    await refresh()
  }

  const deleteRecord = async (key, id) => {
    const endpoint = endpoints[key]
    await api.delete(`/${endpoint}/${numericId(id)}`)
    await refresh()
  }

  const value = useMemo(() => ({ collections, loading, error, refresh, addRecord, updateRecord, deleteRecord }), [collections, loading, error, refresh])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useHotelData() {
  const context = useContext(DataContext)
  if (!context) throw new Error('useHotelData يجب أن يستخدم داخل DataProvider')
  return context
}
