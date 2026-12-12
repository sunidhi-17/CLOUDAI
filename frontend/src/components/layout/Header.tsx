import { useTheme } from '../../context/ThemeContext'
import { useToast } from '../../context/ToastContext'
import { Sun, Moon, ShieldCheck, Menu, Bell, User, LogOut, Settings } from 'lucide-react'
import { Button, Badge } from '../ui'

interface HeaderProps {
  onMenuClick: () => void
  user?: { email: string; role: string } | null
  onLogout: () => void
}

export function Header({ onMenuClick, user, onLogout }: HeaderProps) {
  const { theme, toggleTheme } = useTheme()
  const { showToast } = useToast()

  return (
    <header className="sticky top-0 z-30 bg-[var(--color-bg-secondary)]/95 backdrop-blur-sm border-b border-[var(--color-border)]">
      <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Logo & Title */}
          <div className="flex items-center gap-3">
            <button
              onClick={onMenuClick}
              className="lg:hidden p-2 rounded-lg text-surface-400 hover:text-surface-100 hover:bg-surface-800 transition-colors"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-brand-500/10 border border-brand-500/30">
                <ShieldCheck className="w-5 h-5 text-brand-400" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-semibold text-surface-100">Cloud Sentinel AI</h1>
                <p className="text-xs text-surface-400">Autonomous IaC Security Platform</p>
              </div>
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-3">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-surface-400 hover:text-surface-100 hover:bg-surface-800 transition-colors"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button className="p-2 rounded-lg text-surface-400 hover:text-surface-100 hover:bg-surface-800 transition-colors" aria-label="Notifications">
                <Bell className="w-5 h-5" />
              </button>
              <Badge variant="danger" className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center text-[10px]">3</Badge>
            </div>

            {/* User Menu */}
            {user && (
              <div className="relative">
                <button className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-surface-800 transition-colors" aria-label="User menu">
                  <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center">
                    <span className="text-xs font-medium text-brand-400">
                      {user.email.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="hidden md:block text-left">
                    <p className="text-xs font-medium text-surface-100 truncate max-w-[150px]">{user.email}</p>
                    <p className="text-[10px] text-surface-400 capitalize">{user.role}</p>
                  </div>
                </button>
                {/* Dropdown would go here */}
              </div>
            )}
          </div>
        </div>
      </div>
      </header>
  )
}