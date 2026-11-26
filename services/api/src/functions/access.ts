import { app } from '@azure/functions'
import { createAccessHandlers } from '../accessHandlers.js'
import { tableAccessStore } from '../billing/store.js'

const handlers = createAccessHandlers(tableAccessStore)

// Bearer authentication and administrator checks are enforced by each handler, as for progress.
app.http('getCourse', { methods: ['GET'], authLevel: 'anonymous', route: 'course', handler: handlers.getCourse })
app.http('getLesson', { methods: ['GET'], authLevel: 'anonymous', route: 'course/lessons/{lessonId}', handler: handlers.getLesson })
app.http('getPricing', { methods: ['GET'], authLevel: 'anonymous', route: 'manage/pricing', handler: handlers.getPricing })
app.http('updatePricing', { methods: ['PUT'], authLevel: 'anonymous', route: 'manage/pricing', handler: handlers.updatePricing })
app.http('listMembers', { methods: ['GET'], authLevel: 'anonymous', route: 'manage/members', handler: handlers.listMembers })
app.http('grantMember', { methods: ['PUT'], authLevel: 'anonymous', route: 'manage/members/{accountId}', handler: handlers.grantMember })
app.http('revokeMember', { methods: ['DELETE'], authLevel: 'anonymous', route: 'manage/members/{accountId}', handler: handlers.revokeMember })
app.http('startCheckout', { methods: ['POST'], authLevel: 'anonymous', route: 'billing/checkout', handler: handlers.startCheckout })
app.http('stripeWebhook', { methods: ['POST'], authLevel: 'anonymous', route: 'billing/webhook', handler: handlers.stripeWebhook })
app.http('coinbaseWebhook', { methods: ['POST'], authLevel: 'anonymous', route: 'billing/coinbase-webhook', handler: handlers.coinbaseWebhook })
app.http('verifyStorePurchase', { methods: ['POST'], authLevel: 'anonymous', route: 'billing/store-purchase', handler: handlers.verifyStorePurchase })
