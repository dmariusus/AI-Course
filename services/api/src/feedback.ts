import { EmailClient, KnownEmailSendStatus } from '@azure/communication-email'
import { DefaultAzureCredential } from '@azure/identity'
import type { HttpRequest, HttpResponseInit } from '@azure/functions'
import { json, readJson, type AuthenticatedHandler } from './http.js'

export const maxFeedbackLength = 4000
const maxEmailLength = 254
const rateLimit = { count: 5, windowMs: 60 * 60 * 1000 }

export type Feedback = { message: string; replyTo: string | null }
export type FeedbackEmail = { subject: string; text: string; replyTo: string | null }
export type FeedbackSender = (email: FeedbackEmail) => Promise<void>

const emailPattern = /^[^\s@<>(),;:"[\]\\]+@[^\s@<>(),;:"[\]\\]+\.[^\s@<>(),;:"[\]\\]+$/

export function parseFeedback(body: unknown): Feedback | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const { message, replyTo } = body as Record<string, unknown>
  if (typeof message !== 'string') return null
  const trimmed = message.trim()
  if (!trimmed || trimmed.length > maxFeedbackLength) return null
  if (replyTo === undefined || replyTo === null || replyTo === '') return { message: trimmed, replyTo: null }
  if (typeof replyTo !== 'string') return null
  const email = replyTo.trim()
  if (email.length > maxEmailLength || !emailPattern.test(email)) return null
  return { message: trimmed, replyTo: email }
}

export function createRateLimiter(limit = rateLimit, now: () => number = Date.now) {
  const sent = new Map<string, number[]>()
  return (key: string): boolean => {
    const cutoff = now() - limit.windowMs
    const recent = (sent.get(key) ?? []).filter(time => time > cutoff)
    if (recent.length >= limit.count) {
      sent.set(key, recent)
      return false
    }
    recent.push(now())
    sent.set(key, recent)
    return true
  }
}

let emailClient: EmailClient | undefined

export const acsFeedbackSender: FeedbackSender = async ({ subject, text, replyTo }) => {
  const { ACS_ENDPOINT, FEEDBACK_FROM_ADDRESS, FEEDBACK_TO_ADDRESS } = process.env
  if (!ACS_ENDPOINT || !FEEDBACK_FROM_ADDRESS || !FEEDBACK_TO_ADDRESS) {
    throw new Error('Feedback email settings are incomplete.')
  }
  emailClient ??= new EmailClient(ACS_ENDPOINT, new DefaultAzureCredential())
  const poller = await emailClient.beginSend({
    senderAddress: FEEDBACK_FROM_ADDRESS,
    recipients: { to: [{ address: FEEDBACK_TO_ADDRESS }] },
    ...(replyTo ? { replyTo: [{ address: replyTo }] } : {}),
    content: { subject, plainText: text },
  })
  const result = await poller.pollUntilDone()
  if (result.status !== KnownEmailSendStatus.Succeeded) {
    throw new Error(`Feedback email failed with status ${result.status}.`)
  }
}

export function createFeedbackHandler(
  send: FeedbackSender = acsFeedbackSender,
  allow: (key: string) => boolean = createRateLimiter(),
): AuthenticatedHandler {
  return async (user, request: HttpRequest, context): Promise<HttpResponseInit> => {
    const feedback = parseFeedback(await readJson(request))
    if (!feedback) {
      return json(400, { error: `Write a message of up to ${maxFeedbackLength} characters and, optionally, a valid reply email.` })
    }
    if (!allow(user.userKey)) {
      return json(429, { error: 'You have sent several messages recently. Please try again later.' }, { 'Retry-After': '3600' })
    }
    try {
      await send({
        subject: `AI for Everyone feedback (${user.userKey.slice(0, 8)})`,
        text: [
          `Account: ${user.userKey}`,
          `Reply to: ${feedback.replyTo ?? 'not provided'}`,
          '',
          feedback.message,
        ].join('\n'),
        replyTo: feedback.replyTo,
      })
    } catch (error) {
      context.error('Feedback email could not be sent.', error)
      return json(502, { error: 'Your feedback could not be sent right now. Please try again later.' })
    }
    return json(200, { sent: true })
  }
}
