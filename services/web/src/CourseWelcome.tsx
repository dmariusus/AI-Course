import { localPreviewAvailable } from './localPreview'
import './CourseWelcome.css'

type CourseWelcomeProps = {
  configured: boolean
  error: string | null
  onSignIn: () => void
}

const previewPaths = [
  { title: 'Understand the essentials', description: 'Start with confidence' },
  { title: 'Prompt with purpose', description: 'Get better results' },
  { title: 'Create across media', description: 'Make real artifacts' },
]

export function CourseWelcome({ configured, error, onSignIn }: CourseWelcomeProps) {
  return (
    <div className="signin-page">
      <header className="signin-header">
        <div className="signin-brand">
          <img src="/pachailang-avatar.svg" alt="" />
          <span>AI for Everyone</span>
        </div>
      </header>
      <main className="signin-main">
        <div className="signin-layout">
          <section className="signin-intro" aria-labelledby="signin-intro-heading">
            <div className="signin-intro-copy">
              <p className="signin-eyebrow">A practical course for curious minds</p>
              <h1 id="signin-intro-heading">Understand AI. Put it to <em>work.</em></h1>
              <p>
                This AI teaching course was generated from my experience as a developer at Microsoft.
                It brings clear explanations and practical exercises together to help you learn AI with confidence.
              </p>
            </div>
            <div className="signin-guide">
              <img src="/pachailang-guide.svg" alt="" />
              <div><strong>Meet your guide to AI</strong><span>From the fundamentals to hands-on practice.</span></div>
            </div>
          </section>
          <section className="signin-panel" aria-labelledby="signin-heading">
            <div className="signin-panel-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M12 3v2m0 14v2M3 12h2m14 0h2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
            </div>
            <p className="signin-panel-label">Your learning space</p>
            <h2 id="signin-heading">Sign in to learn</h2>
            <p className="signin-description">Open your dashboard, follow guided lessons, and keep track of your progress.</p>
            {configured
              ? <button className="signin-button" onClick={onSignIn}>Sign in <span aria-hidden="true">&rarr;</span></button>
              : <p className="signin-status" role="status">Sign-in is unavailable. Please contact the course administrator.</p>}
            {configured && error && <p className="signin-error" role="alert">{error}</p>}
            <p className="signin-note">Learn clearly. Build carefully. Stay in charge.</p>
            {localPreviewAvailable && <div className="signin-local-preview">
              <strong>Local course previews</strong>
              <p>
                <a href="/preview.html?course=full&plan=paid">Paid member</a> &middot; <a href="/preview.html?course=full&plan=free">Free learner</a> &middot; <a href="/preview.html?course=full&plan=free&admin=1">Admin</a> &middot; <a href="/preview.html">Sample lessons</a>
              </p>
            </div>}
          </section>
        </div>
        <section className="welcome-course-preview" aria-labelledby="welcome-preview-heading">
          <div className="welcome-preview-copy">
            <p className="welcome-eyebrow">Inside the course</p>
            <h2 id="welcome-preview-heading">A practical learning space, built around you.</h2>
            <p>
              Choose a learning path, open a guided lesson, and keep track of what you have learned.
              Here is a small preview of the course dashboard.
            </p>
            <ul className="welcome-preview-points">
              <li><span aria-hidden="true">&#10003;</span> Clear learning paths and guided lessons</li>
              <li><span aria-hidden="true">&#10003;</span> Hands-on practice with progress tracking</li>
              <li><span aria-hidden="true">&#10003;</span> Learn at your own pace, on your own terms</li>
            </ul>
          </div>
          <figure className="welcome-window">
            <div aria-hidden="true">
              <div className="welcome-window-chrome">
                <span className="welcome-chrome-dot"></span><span className="welcome-chrome-dot"></span><span className="welcome-chrome-dot"></span>
                <span className="welcome-chrome-title">AI for Everyone &middot; Course home</span>
              </div>
              <div className="welcome-preview-app">
                <div className="welcome-preview-sidebar">
                  <div className="welcome-preview-brand"><img src="/pachailang-avatar.svg" alt="" /> AI for Everyone</div>
                  <div className="welcome-nav-item active"><span></span> Overview</div>
                  <div className="welcome-nav-item"><span></span> Learning paths</div>
                  <div className="welcome-nav-item"><span></span> Lesson library</div>
                  <div className="welcome-nav-label">Your learning</div>
                  <div className="welcome-nav-item"><span></span> Saved lessons</div>
                  <div className="welcome-nav-item"><span></span> Study notes</div>
                </div>
                <div className="welcome-dashboard">
                  <div className="welcome-dashboard-top">
                    <span>YOUR LEARNING DASHBOARD</span>
                    <span className="welcome-progress-pill">0% complete</span>
                  </div>
                  <div className="welcome-dashboard-hero">
                    <div>
                      <p className="welcome-dashboard-kicker">A smarter place to learn AI</p>
                      <h3>Turn AI from confusing to useful.</h3>
                      <p>Choose a goal. Follow a practical path. Build confidence as you go.</p>
                      <div className="welcome-stats">
                        <span><strong>53</strong><small>guided lessons</small></span>
                        <span><strong>7</strong><small>learning paths</small></span>
                        <span><strong>60 min</strong><small>per lesson</small></span>
                      </div>
                    </div>
                    <div className="welcome-next">
                      <span>Your next step</span>
                      <strong>Understand the essentials</strong>
                      <small>Start with confidence &middot; 60 min</small>
                    </div>
                  </div>
                  <div className="welcome-path-heading">
                    <strong>Choose your learning path</strong>
                    <span>Explore all paths &rarr;</span>
                  </div>
                  <div className="welcome-paths">
                    {previewPaths.map(path => <div className="welcome-path" key={path.title}>
                      <span className="welcome-path-swatch"></span>
                      <strong>{path.title}</strong>
                      <small>{path.description}</small>
                      <div className="welcome-mini-progress"><span></span></div>
                    </div>)}
                  </div>
                </div>
              </div>
            </div>
            <figcaption className="welcome-caption">
              A visual preview of the course dashboard. Lessons, paths, and progress are ready to explore after sign-in.
            </figcaption>
          </figure>
        </section>
        <section className="welcome-approach" aria-labelledby="welcome-approach-heading">
          <p className="welcome-eyebrow">Learn by doing</p>
          <h2 id="welcome-approach-heading">A clearer path into AI.</h2>
          <div className="welcome-features">
            <article className="welcome-feature">
              <div className="welcome-feature-top">
                <span className="welcome-feature-icon" aria-hidden="true">
                  <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
                    <path d="M12 3v2m0 14v2M3 12h2m14 0h2m-2.6-6.4-1.4 1.4m-10 10-1.4 1.4m0-12.8 1.4 1.4m10 10 1.4 1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                </span>
                <span className="welcome-feature-number">01 / UNDERSTAND</span>
              </div>
              <h3>Start with the essentials</h3>
              <p>Build a foundation with clear, approachable explanations.</p>
            </article>
            <article className="welcome-feature">
              <div className="welcome-feature-top">
                <span className="welcome-feature-icon" aria-hidden="true">
                  <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
                    <path d="M5 19 19 5m0 0h-7m7 0v7M5 5h4M5 5v4m0 10h4m-4 0v-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="welcome-feature-number">02 / EXPLORE</span>
              </div>
              <h3>Put ideas into practice</h3>
              <p>Explore realistic examples and guided, hands-on lessons.</p>
            </article>
            <article className="welcome-feature">
              <div className="welcome-feature-top">
                <span className="welcome-feature-icon" aria-hidden="true">
                  <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
                    <path d="m12 3 7 3v5c0 4.5-2.7 7.7-7 10-4.3-2.3-7-5.5-7-10V6l7-3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                    <path d="m9 12 2 2 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="welcome-feature-number">03 / USE WISELY</span>
              </div>
              <h3>Keep your judgment</h3>
              <p>Learn to review AI outputs and use tools responsibly.</p>
            </article>
          </div>
        </section>
      </main>
      <footer className="signin-footer">AI for Everyone &middot; Learn clearly. Build carefully. Stay in charge.</footer>
    </div>
  )
}
