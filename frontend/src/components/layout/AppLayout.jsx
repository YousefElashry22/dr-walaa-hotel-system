import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  return <div className="min-h-screen bg-ivory text-charcoal">
    <div className="flex min-h-screen">
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      <div className="min-w-0 flex-1">
        <Topbar onMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1550px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 lg:py-9"><Outlet /></main>
        <footer className="px-6 pb-7 text-center text-[10px] text-[#92948C]">دار الضيافة <span className="px-1">·</span> تجربة ضيافة تليق بكم <span className="px-1">·</span> {new Date().getFullYear()}</footer>
      </div>
    </div>
  </div>
}
