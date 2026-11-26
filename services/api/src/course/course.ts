import { lessons } from './lessons.js'
import { lessonGuides } from './lessonGuides.js'
import { deviceLessonGuides } from './deviceLessonGuides.js'
import { monetizationLessonGuides } from './monetizationLessonGuides.js'
import { learningTracks, deviceReadyLessonTips } from './courseMeta.js'

export const course = {
  lessons,
  lessonGuides: { ...lessonGuides, ...deviceLessonGuides, ...monetizationLessonGuides },
  learningTracks,
  deviceReadyLessonTips,
}
export type Course = typeof course
