import { BrowserCacheLocation, InteractionRequiredAuthError, PublicClientApplication, type AccountInfo } from '@azure/msal-browser'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthContextValue, type AuthUser } from './useAuth'

const clientId = import.meta.env.VITE_ENTRA_CLIENT_ID?.trim()
const authority = import.meta.env.VITE_ENTRA_AUTHORITY?.trim()
const progressScope = import.meta.env.VITE_PROGRESS_API_SCOPE?.trim()
const apiUrl = import.meta.env.VITE_PROGRESS_API_URL?.trim()
const requiredSettings = [clientId, authority, progressScope, apiUrl]
const hasSettings = requiredSettings.every((value) => Boolean(value))

function isValidAuthority(value: string | undefined): value is string {
  if (!value) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname.endsWith('.ciamlogin.com')
  } catch {
    return false
  }
}

const configurationError = !hasSettings
  ? 'Entra sign-in is not configured. Add the values from services/web/.env.example.'
  : !isValidAuthority(authority)
    ? 'The Entra authority must be an HTTPS ciamlogin.com authority.'
    : null
const configured = configurationError === null

const msalInstance = configured && clientId && authority
  ? new PublicClientApplication({
      auth: {
        clientId,
        authority,
        knownAuthorities: [new URL(authority).hostname],
        redirectUri: `${window.location.origin}/auth-callback.html`,
        postLogoutRedirectUri: `${window.location.origin}/auth-callback.html`,
      },
      cache: {
        cacheLocation: BrowserCacheLocation.SessionStorage,
      },
    })
  : null

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Sign-in failed. Please try again.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!msalInstance)
  const [account, setAccount] = useState<AccountInfo | null>(null)
  const [expiresAt, setExpiresAt] = useState(0)
  const [error, setError] = useState<string | null>(configurationError)

  useEffect(() => {
    if (!msalInstance) return
    let active = true
    void msalInstance.initialize().then(() => {
      if (!active) return
      const currentAccount = msalInstance.getActiveAccount()
      setAccount(currentAccount)
      setReady(true)
    }).catch((initializationError: unknown) => {
      if (!active) return
      setError(errorMessage(initializationError))
      setReady(true)
    })
    return () => { active = false }
  }, [])

  const signIn = useCallback(async () => {
    setError(null)
    if (!msalInstance || !progressScope) {
      setError(configurationError || 'Entra sign-in is not configured.')
      return
    }
    setReady(false)
    try {
      const result = await msalInstance.loginPopup({
        scopes: [progressScope],
        prompt: 'select_account',
      })
      if (result.account) {
        msalInstance.setActiveAccount(result.account)
        setAccount(result.account)
      }
    } catch (signInError) {
      setError(errorMessage(signInError))
    } finally {
      setReady(true)
    }
  }, [])

  const signOut = useCallback(async () => {
    setError(null)
    if (!msalInstance) return
    setReady(false)
    setAccount(null)
    setExpiresAt(0)
    msalInstance.setActiveAccount(null)
    try {
      await msalInstance.logoutPopup({ account: account ?? undefined })
    } catch (signOutError) {
      setError(errorMessage(signOutError))
    } finally {
      setReady(true)
    }
  }, [account])

  const getAccessToken = useCallback(async () => {
    if (!msalInstance || !progressScope || !account) {
      throw new Error('Sign in to access the course.')
    }
    try {
      const result = await msalInstance.acquireTokenSilent({ scopes: [progressScope], account })
      const expiry = result.expiresOn?.getTime() ?? 0
      if (!result.accessToken || expiry <= Date.now()) throw new Error('Your course session has expired.')
      setExpiresAt(expiry)
      return result.accessToken
    } catch (tokenError) {
      if (tokenError instanceof InteractionRequiredAuthError && msalInstance.getActiveAccount()?.homeAccountId === account.homeAccountId) {
        msalInstance.setActiveAccount(null)
        setAccount(null)
        setError('Your session has expired. Please sign in again.')
      }
      throw tokenError
    }
  }, [account])

  useEffect(() => {
    if (!account || !expiresAt) return
    let active = true
    const renew = () => {
      if (Date.now() < expiresAt) return
      void getAccessToken().catch(() => {
        if (!active) return
        msalInstance?.setActiveAccount(null)
        setAccount(null)
        setError('Your session could not be renewed. Please sign in again.')
      })
    }
    const timer = window.setTimeout(renew, Math.max(0, expiresAt - Date.now()))
    window.addEventListener('pageshow', renew)
    document.addEventListener('visibilitychange', renew)
    return () => {
      active = false
      window.clearTimeout(timer)
      window.removeEventListener('pageshow', renew)
      document.removeEventListener('visibilitychange', renew)
    }
  }, [account, expiresAt, getAccessToken])

  const user = useMemo<AuthUser | null>(
    () => account ? { id: account.homeAccountId, displayName: account.name || account.username } : null,
    [account],
  )

  const value = useMemo<AuthContextValue>(() => ({
    configured,
    ready,
    user,
    error,
    signIn,
    signOut,
    getAccessToken,
  }), [ready, user, error, signIn, signOut, getAccessToken])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
