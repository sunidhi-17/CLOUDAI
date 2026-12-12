import { Outlet } from 'react-router-dom'
import { Header } from './Header'
import { Sidebar } from './Sidebar'
import { ToastContainer } from '../../components/ui/Toast'
import { useAuth } from '../../context/AuthContext'
import { useState } from 'react'

export function MainLayout() {
  const { user, isAuthenticated } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)]">
      {isAuthenticated && (
        <>
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} userRole={(user?.role as 'admin' | 'operator' | 'approver' | 'viewer') || 'viewer'} />
          <Header onMenuClick={() => setSidebarOpen(true)} user={user} onLogout={() => {}} />
        </>
      )}
      <main className="transition-all duration-300 lg:ml-0">
        <Outlet />
      </main>
      <ToastContainer />
    </div>
  )
}