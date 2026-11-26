// Pure course-access filtering. Import only types and pure helpers so the web preview can reuse it without bundling curriculum.
import type { Course } from './course.js'
import {
  isMembershipActive,
  type BillingInterval,
  type CheckoutProvider,
  type CurrencyCode,
  type Membership,
  type MembershipSource,
  type PricingSettings,
  type StoreProductIds,
} from '../billing/pricing.js'

export type CoursePlan = 'open' | 'free' | 'paid'

export type CourseAccess = {
  accountId: string
  plan: CoursePlan
  isAdmin: boolean
  lockedLessonIds: string[]
  freeTrackIds: string[]
  handsOnLabCount: number
  pricing: {
    productName: string
    unitAmount: number
    currency: CurrencyCode
    interval: BillingInterval
    checkoutProviders: CheckoutProvider[]
    // In-app products that store builds of the app may sell; the store shows its own localized price.
    storeProductIds: StoreProductIds
  }
  membership: { source: MembershipSource; expiresAt: string | null } | null
}

export type CourseWithAccess = Course & { access: CourseAccess }

export type CourseAccessInput = {
  accountId: string
  isAdmin: boolean
  settings: PricingSettings
  membership: Membership | null
  checkoutProviders: readonly CheckoutProvider[]
  storeProductIds?: StoreProductIds
  now?: number
}

export function applyCourseAccess(course: Course, input: CourseAccessInput): CourseWithAccess {
  const { settings } = input
  const active = isMembershipActive(input.membership, input.now)
  const plan: CoursePlan = settings.accessMode === 'open' ? 'open' : active ? 'paid' : 'free'
  const freeTracks = new Set(settings.freeTrackIds)
  const freeLessonIds = new Set(course.learningTracks.filter(track => freeTracks.has(track.id)).flatMap(track => track.lessonIds))
  const locked = new Set(plan === 'free' && !input.isAdmin
    ? course.lessons.filter(lesson => !freeLessonIds.has(lesson.id)).map(lesson => lesson.id)
    : [])

  const access: CourseAccess = {
    accountId: input.accountId,
    plan,
    isAdmin: input.isAdmin,
    lockedLessonIds: [...locked],
    freeTrackIds: [...freeTracks],
    handsOnLabCount: Object.values(course.lessonGuides).filter(guide => guide.handsOnLab).length,
    pricing: {
      productName: settings.productName,
      unitAmount: settings.unitAmount,
      currency: settings.currency,
      interval: settings.interval,
      checkoutProviders: plan === 'free' ? [...input.checkoutProviders] : [],
      storeProductIds: plan === 'free' ? { ...input.storeProductIds } : {},
    },
    membership: active && input.membership
      ? { source: input.membership.source, expiresAt: input.membership.expiresAt }
      : null,
  }
  if (locked.size === 0) return { ...course, access }

  // Locked lessons keep catalog metadata and section headings as an outline; teaching text and guides are withheld.
  return {
    ...course,
    lessons: course.lessons.map(lesson => locked.has(lesson.id)
      ? {
        ...lesson,
        sections: lesson.sections.map(section => ({ heading: section.heading, text: '' })),
        example: { title: '', text: '' },
      }
      : lesson),
    lessonGuides: Object.fromEntries(Object.entries(course.lessonGuides).filter(([id]) => !locked.has(id))),
    deviceReadyLessonTips: Object.fromEntries(Object.entries(course.deviceReadyLessonTips).map(([id, tip]) => [
      id,
      locked.has(id) ? { ...tip, summary: '', tips: [] } : tip,
    ])),
    access,
  }
}

export function createCourseCatalog(course: CourseWithAccess): CourseWithAccess {
  return {
    ...course,
    lessons: course.lessons.map(lesson => ({
      ...lesson,
      sections: lesson.sections.map(section => ({ heading: section.heading, text: '' })),
      example: { title: '', text: '' },
    })),
    lessonGuides: {},
    deviceReadyLessonTips: Object.fromEntries(Object.entries(course.deviceReadyLessonTips).map(([id, tip]) => [
      id,
      { ...tip, summary: '', tips: [] },
    ])),
  }
}

export type LessonContent = {
  lesson: Course['lessons'][number]
  guide: Course['lessonGuides'][string]
  deviceReadyLessonTip: Course['deviceReadyLessonTips'][string] | null
  watermark: string
}
