import { app } from '@azure/functions'
import { createFeedbackHandler } from '../feedback.js'
import { authenticated } from '../http.js'

app.http('sendFeedback', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'feedback',
  handler: authenticated(createFeedbackHandler()),
})
