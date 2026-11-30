import { apiBaseUrl } from './apiConfig'

export type FeedbackApi = { send: (message: string, replyTo: string) => Promise<void> }

export function createFeedbackApi(getToken: () => Promise<string>): FeedbackApi {
  return {
    async send(message, replyTo) {
      if (!apiBaseUrl) throw new Error('The course API URL is not configured.')
      const response = await fetch(`${apiBaseUrl}/feedback`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, replyTo: replyTo.trim() || undefined }),
        cache: 'no-store',
      })
      if (response.ok) return
      if (response.status === 401) throw new Error('Your sign-in session expired. Sign in again and retry.')
      let detail = `Your feedback could not be sent (HTTP ${response.status}).`
      try {
        const body: unknown = await response.json()
        if (body && typeof body === 'object' && typeof (body as { error?: unknown }).error === 'string') {
          detail = (body as { error: string }).error
        }
      } catch {
        // Keep the generic message when the body is not JSON.
      }
      throw new Error(detail)
    },
  }
}
