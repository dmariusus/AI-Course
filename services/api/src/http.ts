import type { HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions'
import { authenticate, type Principal } from './auth.js'

export type AuthenticatedHandler = (
  user: Principal,
  request: HttpRequest,
  context: InvocationContext,
) => Promise<HttpResponseInit>

export function json(status: number, body: unknown, headers: Record<string, string> = {}): HttpResponseInit {
  return {
    status,
    headers: { 'Cache-Control': 'no-store', ...headers },
    jsonBody: body,
  }
}

export function authenticated(handler: AuthenticatedHandler) {
  return async (request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> => {
    try {
      const user = await authenticate(request)
      if (!user) return json(401, { error: 'Sign in is required.' }, { 'WWW-Authenticate': 'Bearer' })
      return await handler(user, request, context)
    } catch (error) {
      context.error('Authenticated API request failed.', error)
      return json(500, { error: 'Unable to complete this request right now.' })
    }
  }
}

export function adminOnly(handler: AuthenticatedHandler) {
  return authenticated(async (user, request, context) => {
    if (!user.isAdmin) return json(403, { error: 'Course administrator access is required.' })
    return handler(user, request, context)
  })
}

export async function readText(request: HttpRequest, maxLength: number): Promise<string | null> {
  const contentLength = Number(request.headers.get('content-length') || 0)
  if (contentLength > maxLength) return null
  const text = await request.text()
  return text.length > maxLength ? null : text
}

export async function readJson(request: HttpRequest, maxLength = 16_384): Promise<unknown | null> {
  const text = await readText(request, maxLength)
  if (text === null) return null
  try {
    return JSON.parse(text) as unknown
  } catch (error) {
    if (error instanceof SyntaxError) return null
    throw error
  }
}
