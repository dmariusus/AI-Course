import { createHash } from 'node:crypto'
import { createRemoteJWKSet, errors, jwtVerify, type RemoteJWKSet } from 'jose'
import type { HttpRequest } from '@azure/functions'

type AuthConfig = {
  issuer: string
  tenantId: string
  audience: string
  clientId: string
  requiredScope: string
}

type OpenIdMetadata = {
  issuer?: unknown
  jwks_uri?: unknown
}

function getAuthConfig(): AuthConfig {
  const { ENTRA_ISSUER, ENTRA_TENANT_ID, ENTRA_API_AUDIENCE, ENTRA_CLIENT_ID } = process.env
  if (!ENTRA_ISSUER || !ENTRA_TENANT_ID || !ENTRA_API_AUDIENCE || !ENTRA_CLIENT_ID) {
    throw new Error('Entra API validation settings are incomplete.')
  }
  return {
    issuer: ENTRA_ISSUER.replace(/\/+$/, ''),
    tenantId: ENTRA_TENANT_ID,
    audience: ENTRA_API_AUDIENCE,
    clientId: ENTRA_CLIENT_ID,
    requiredScope: process.env.ENTRA_REQUIRED_SCOPE || 'progress.manage',
  }
}

let jwksPromise: Promise<RemoteJWKSet> | undefined

async function loadJwks(issuer: string): Promise<RemoteJWKSet> {
  const response = await fetch(`${issuer}/.well-known/openid-configuration`)
  if (!response.ok) throw new Error(`Entra metadata request failed with status ${response.status}.`)
  const metadata = await response.json() as OpenIdMetadata
  if (metadata.issuer !== issuer || typeof metadata.jwks_uri !== 'string') {
    throw new Error('Entra metadata does not match the configured issuer.')
  }
  return createRemoteJWKSet(new URL(metadata.jwks_uri))
}

export type Principal = {
  userKey: string
  isAdmin: boolean
}

export async function authenticate(request: HttpRequest): Promise<Principal | null> {
  const authorization = request.headers.get('authorization')
  const tokenMatch = authorization?.match(/^Bearer\s+([^\s]+)$/i)
  if (!tokenMatch) return null

  const config = getAuthConfig()
  jwksPromise ??= loadJwks(config.issuer).catch((error: unknown) => {
    jwksPromise = undefined
    throw error
  })

  let payload
  try {
    const verified = await jwtVerify(tokenMatch[1], await jwksPromise, {
      algorithms: ['RS256'],
      requiredClaims: ['exp'],
      issuer: config.issuer,
      audience: config.audience,
    })
    payload = verified.payload
  } catch (error) {
    if (error instanceof errors.JOSEError) return null
    throw error
  }

  const scopes = typeof payload.scp === 'string' ? payload.scp.split(' ') : []
  if (
    typeof payload.sub !== 'string' ||
    payload.tid !== config.tenantId ||
    payload.azp !== config.clientId ||
    !scopes.includes(config.requiredScope)
  ) {
    return null
  }

  const userKey = createHash('sha256').update(`${config.tenantId}:${payload.sub}`).digest('hex')
  const roles = Array.isArray(payload.roles) ? payload.roles : []
  const adminAccountIds = (process.env.COURSE_ADMIN_ACCOUNT_IDS || '').split(',').map(id => id.trim().toLowerCase())
  return {
    userKey,
    isAdmin: roles.includes(process.env.ENTRA_ADMIN_ROLE || 'Course.Admin') || adminAccountIds.includes(userKey),
  }
}
