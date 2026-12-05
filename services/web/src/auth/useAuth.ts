import { createContext, useContext } from 'react'

export type AuthUser = {
  id: string
  displayName: string
}

export type AuthContextValue = {
  configured: boolean
  ready: boolean
  user: AuthUser | null
  error: string | null
  signingIn: boolean
  signIn: () => Promise<void>
  cancelSignIn: () => void
  signOut: () => Promise<void>
  getAccessToken: () => Promise<string>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider.')
  return context
}
