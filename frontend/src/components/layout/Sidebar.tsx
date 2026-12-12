import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ShieldCheck, LayoutDashboard, History, FileCode2, Settings, ShieldAlert, Wrench, ChevronRight } from 'lucide-react'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
  userRole: 'admin' | 'operator' | 'approver' | 'viewer'
}

const navigation = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'operator', 'approver', 'viewer'] as const },
  { path: '/scans', label: 'Scans', icon: History, roles: ['admin', 'operator', 'approver', 'viewer'] as const },
  { path: '/findings', label: 'Findings', icon: FileCode2, roles: ['admin', 'operator', 'approver', 'viewer'] as const },
  { path: '/remediations', label: 'Remediations', icon: Wrench, roles: ['admin', 'operator', 'approver'] as const },
  { path: '/policies', label: 'Policies', icon: ShieldAlert, roles: ['admin', 'operator'] as const },
  { path: '/settings', label: 'Settings', icon: Settings, roles: ['admin'] as const },
] as const

export function Sidebar({ isOpen, onClose, userRole }: SidebarProps) {
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)

  const filteredNav = navigation.filter(item => (item.roles as readonly string[]).includes(userRole))

  if (!isOpen) return null

  return (
    <>
      {/* Overlay for mobile */}
      <div
        className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 lg:w-72
        bg-[var(--color-bg-secondary)] border-r border-[var(--color-border)]
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        ${collapsed ? 'w-16 lg:w-16' : ''}
      `}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-[var(--color-border)]">
            {!collapsed && (
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-brand-500/10 border border-brand-500/30">
                  <ShieldCheck className="w-5 h-5 text-brand-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-surface-100">Cloud Sentinel</p>
                  <p className="text-xs text-surface-400">AI Security</p>
                </div>
              </div>
            )}
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="p-1.5 rounded-lg text-surface-400 hover:text-surface-100 hover:bg-surface-800 transition-colors"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <ChevronRight className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-3 space-y-1 overflow-y-auto" role="navigation" aria-label="Main navigation">
            {filteredNav.map((item) => {
              const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path))
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200
                    ${isActive
                      ? 'bg-brand-500/10 text-brand-400 border-l-2 border-brand-500'
                      : 'text-surface-400 hover:text-surface-100 hover:bg-surface-800'}
                    ${collapsed ? 'justify-center px-2' : ''}
                  `}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {isActive && !collapsed && <ChevronRight className="w-3 h-3 ml-auto text-brand-400" />}
                </NavLink>
              )
            })}
          </nav>

          {/* Footer */}
          <div className="p-3 border-t border-[var(--color-border)]">
            {!collapsed && (
              <div className="flex items-center gap-3 px-2">
                <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-medium text-brand-400">U</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-surface-100 truncate">user@cloudsentinel.local</p>
                  <p className="text-[10px] text-surface-400 truncate capitalize">Operator</p>
                </div>
              </div>
            )}
            <div className="mt-3 flex items-center gap-2">
              <span className="flex-1 h-px bg-[var(--color-border)]" />
              {!collapsed && <span className="text-xs text-surface-400">v0.1.0</span>}
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}