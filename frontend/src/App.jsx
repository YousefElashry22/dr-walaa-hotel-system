import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import AppLayout from './components/layout/AppLayout'
import Dashboard from './pages/Dashboard'
import Reservations from './pages/Reservations'
import Guests from './pages/Guests'
import Rooms from './pages/Rooms'
import RoomTypes from './pages/RoomTypes'
import Employees from './pages/Employees'
import Services from './pages/Services'
import Payments from './pages/Payments'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import Login from './pages/Login'
import { useAuth } from './context/AuthContext'

function ProtectedLayout() {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />
}

function ManagerRoute() {
  const { isManager } = useAuth()
  return isManager ? <Outlet /> : <Navigate to="/" replace />
}

export default function App() {
  return <>
    <Toaster position="top-center" toastOptions={{
      duration: 3200,
      style: {
        direction: 'rtl',
        fontFamily: 'IBM Plex Sans Arabic, sans-serif',
        fontSize: '13px',
        color: '#243D35',
        background: '#FFFFFF',
        border: '1px solid #EAE8E0',
        borderRight: '4px solid #C5A46D',
        borderRadius: '12px',
        boxShadow: '0 12px 32px rgba(22, 35, 31, 0.14)',
      },
      success: { iconTheme: { primary: '#243D35', secondary: '#EAF1E9' } },
      error: {
        style: { borderRight: '4px solid #A34F49' },
        iconTheme: { primary: '#A34F49', secondary: '#F9ECEA' },
      },
    }} />
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedLayout />}>
        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="reservations" element={<Reservations />} />
          <Route path="guests" element={<Guests />} />
          <Route path="rooms" element={<Rooms />} />
          <Route path="room-types" element={<RoomTypes />} />
          <Route element={<ManagerRoute />}>
            <Route path="employees" element={<Employees />} />
            <Route path="payments" element={<Payments />} />
            <Route path="reports" element={<Reports />} />
          </Route>
          <Route path="services" element={<Services />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  </>
}
