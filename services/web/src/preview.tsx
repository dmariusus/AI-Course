import { createRoot } from 'react-dom/client'
import { localPreviewAvailable } from './localPreview'
import './index.css'

if (localPreviewAvailable) {
  const params = new URLSearchParams(location.search)
  const full = params.get('course') === 'full'
  const planParam = params.get('plan')
  const plan = planParam === 'free' || planParam === 'paid' ? planParam : null
  const admin = params.get('admin') === '1'
  const { PreviewCourse } = await import('./PreviewCourse')
  const { isStoreChannel } = await import('./storeChannel')
  const storeParam = params.get('store')
  const channel = isStoreChannel(storeParam) ? storeParam : 'web'
  // The real curriculum is loaded only by this dev-only entry; production builds get it from the signed-in API.
  const course = full
    ? (await import('../../api/src/course/course')).course
    : (await import('./sampleCourse')).sampleCourse
  createRoot(document.getElementById('root')!).render(<PreviewCourse course={course} full={full} plan={plan} admin={admin} channel={channel} />)
} else {
  location.replace('/ai-class.html')
}
