import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'

interface User {
  email: string
  role: string
  isActive: boolean
}

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, role: string) => void
  logout: () => void
  hasPermission: (permission: string) => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const ROLE_PERMISSIONS: Record<string, string[]> = {
  admin: ['scan:create', 'scan:read', 'investigate', 'remediate', 'approve', 'reject', 'audit:read', 'settings:write'],
  approver: ['scan:read', 'investigate:read', 'remediate:read', 'approve', 'reject', 'audit:read'],
  viewer: ['scan:read', 'investigate:read', 'remediate:read', 'audit:read'],
  operator: ['scan:create', 'scan:read', 'investigate', 'remediate', 'audit:read'],
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    // Check for existing session
    const stored = localStorage.getItem('auth_user')
    if (stored) {
      try {
        setUser(JSON.parse(stored))
      } catch {
        localStorage.removeItem('auth_user')
      }
    }
    setIsLoading(false)
  }, [])

  useEffect(() => {
    if (user) {
      localStorage.setItem('auth_user', JSON.stringify(user))
    } else {
      localStorage.removeItem('auth_user')
    }
  }, [user])

  const login = useCallback((email: string, role: string) => {
    const newUser: User = { email, role, isActive: true }
    setUser(newUser)
    localStorage.setItem('auth_user', JSON.stringify(newUser))
    // Redirect to intended page or dashboard
    const from = location.state?.from?.pathname || '/'
    navigate(from, { replace: true })
  }, [navigate, location])

  const logout = useCallback(() => {
    setUser(null)
    localStorage.removeItem('auth_user')
    navigate('/login', { replace: true })
  }, [navigate])

  const hasPermission = useCallback((permission: string) => {
    if (!user) return false
    return ROLE_PERMISSIONS[user.role]?.includes(permission) ?? false
  }, [user])

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export function ProtectedRoute({ children, requiredPermission }: { children: React.ReactNode; requiredPermission?: string }) {
  const { isAuthenticated, isLoading, hasPermission } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-500 border-t-transparent" />
      </div>
    )
  }

  if (!isAuthenticated) {
    navigate('/login', { state: { from: location }, replace: true })
    return null
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    navigate('/', { replace: true })
    return null
  }

  return <>{children}</>
}