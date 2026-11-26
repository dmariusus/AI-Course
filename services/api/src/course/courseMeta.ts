export type TrackId = 'foundations' | 'prompting' | 'agents' | 'creative' | 'builders' | 'monetize' | 'capstone'
export type DeviceFit = 'ipad' | 'iphone'

export type LearningTrack = {
  id: TrackId
  eyebrow: string
  title: string
  description: string
  icon: string
  lessonIds: readonly string[]
}

export type DeviceLessonTip = {
  device: DeviceFit
  badge: string
  title: string
  summary: string
  tips: readonly string[]
  focus?: true
}

export const learningTracks: readonly LearningTrack[] = [
  {
    id: 'foundations',
    eyebrow: 'Start with confidence',
    title: 'Understand the essentials',
    description: 'Build a clear mental model of AI, its strengths, its limits, and how to use it responsibly.',
    icon: '01',
    lessonIds: [
      'what-ai-is',
      'history',
      'learning-examples',
      'generative-ai',
      'everyday-ai',
      'strengths',
      'limitations',
      'responsible-use',
      'routine',
      'ipad-ai-study',
    ],
  },
  {
    id: 'prompting',
    eyebrow: 'Get better results',
    title: 'Prompt with purpose',
    description: 'Turn vague requests into specific briefs, then revise and verify the result with intention.',
    icon: '02',
    lessonIds: ['clear-prompt', 'context-constraints', 'revision-loop'],
  },
  {
    id: 'creative',
    eyebrow: 'Make real artifacts',
    title: 'Create across media',
    description: 'Use AI for images, slides, video, voice, vision, and multimodal experiences without losing human judgment.',
    icon: '03',
    lessonIds: [
      'image-creation',
      'ipad-ai-visual-workshop',
      'ipad-ai-presentations',
      'powerpoint-ai',
      'video-creation',
      'voice-agents',
      'vision-agents',
      'iphone-camera-ai',
      'iphone-pocket-ai-notebook',
      'video-understanding',
      'multimodal-agents',
    ],
  },
  {
    id: 'agents',
    eyebrow: 'Go beyond chat',
    title: 'Design useful agents',
    description: 'Understand agent loops, tools, workflows, harnesses, vendor options, and production trade-offs.',
    icon: '04',
    lessonIds: [
      'what-agent',
      'iphone-ai-voice',
      'agentic-vs-workflow',
      'agent-harness',
      'kinds-agents',
      'agent-choice',
      'vendor-landscape',
      'agent-tools',
      'production-pipeline',
      'local-vs-cloud',
    ],
  },
  {
    id: 'builders',
    eyebrow: 'Build in the real world',
    title: 'Ship a small project',
    description: 'Set up a workstation, explore Foundry and VS Code, then follow guided website and C++ build tracks.',
    icon: '05',
    lessonIds: [
      'builder-workstation',
      'foundry-studio',
      'vscode-studio',
      'vibe-web-start',
      'vibe-web-refine',
      'vibe-web-ship',
      'vibe-cpp-start',
      'vibe-cpp-features',
      'vibe-cpp-debug',
      'foundry-vscode-app',
      'builder-landscape',
      'project-release',
    ],
  },
  {
    id: 'monetize',
    eyebrow: 'Turn AI into value',
    title: 'Monetize AI responsibly',
    description: 'Use real pricing data and proven frameworks, from Salesforce Agentforce to cloud marketplaces, to price, prove, and sell AI value.',
    icon: '06',
    lessonIds: [
      'ai-value-map',
      'ai-pricing-models',
      'salesforce-agentforce-value',
      'ai-unit-economics',
      'sell-ai-marketplaces',
      'ai-monetization-plan',
    ],
  },
  {
    id: 'capstone',
    eyebrow: 'Connect the dots',
    title: 'Choose your capstone',
    description: 'Select a human problem and turn what you learned into a small, reviewable AI project.',
    icon: '07',
    lessonIds: ['project-ideas'],
  },
]

export const deviceReadyLessonTips: Readonly<Record<string, DeviceLessonTip>> = {
  'image-creation': {
    device: 'ipad',
    badge: 'iPad-friendly',
    title: 'Turn the tablet into a compact art desk',
    summary: 'The larger canvas is useful for comparing visual options and keeping the brief visible while you refine.',
    tips: [
      'Use landscape orientation and, when available, keep the lesson and image tool in a side-by-side view.',
      'Start with a short visual brief, then compare two versions by zooming into the details that matter.',
      'An Apple Pencil is optional. Focus on composition, likeness, text, and export size rather than drawing skill.',
    ],
  },
  'ipad-ai-study': {
    device: 'ipad',
    badge: 'iPad-focused',
    focus: true,
    title: 'Study with sources and AI side by side',
    summary: 'This lesson is built around an iPad research-and-review workflow, from reading a source to making a checkable study guide.',
    tips: [
      'Use split view or switch between apps intentionally; keep the source title and page visible in your notes.',
      'Ask the AI to explain or organize supplied material, then verify every claim in the original reading.',
      'Use public or fictional material and keep your own notes separate from AI-generated summaries.',
    ],
  },
  'ipad-ai-visual-workshop': {
    device: 'ipad',
    badge: 'iPad-focused',
    focus: true,
    title: 'Use the iPad as an AI visual workshop',
    summary: 'Practice a tablet-first loop for briefing, comparing, annotating, and refining visual drafts.',
    tips: [
      'Keep the creative brief and candidate images available together when your iPad supports multitasking.',
      'Annotate with touch, Apple Pencil, or a written note; accessories are optional.',
      'Finish exact text and layout in a design app, then inspect the export at its intended size.',
    ],
  },
  'ipad-ai-presentations': {
    device: 'ipad',
    badge: 'iPad-focused',
    focus: true,
    title: 'Draft and rehearse a presentation on iPad',
    summary: 'Use source review, an AI-generated outline, slide editing, and presentation preview as one iPad workflow.',
    tips: [
      'Keep the original brief beside the outline or return to it after each AI-generated draft.',
      'Use a keyboard or stylus if useful, but check the app and account features available to you.',
      'Preview in presentation mode and verify speaker notes, links, contrast, readable type, and facts.',
    ],
  },
  'powerpoint-ai': {
    device: 'ipad',
    badge: 'iPad-friendly',
    title: 'Plan the story beside the deck',
    summary: 'Use the tablet to review an outline and preview slides at a readable size before polishing the design.',
    tips: [
      'Keep the approved facts in one pane or a nearby note so dates and claims can be checked as you write.',
      'Use landscape mode, one main idea per slide, and a font size you can read from a distance.',
      'Preview the full deck in presentation mode and check speaker notes, links, and every factual detail.',
    ],
  },
  'video-creation': {
    device: 'ipad',
    badge: 'iPad-friendly',
    title: 'Storyboard, generate, and review on one screen',
    summary: 'A tablet gives you enough room to arrange a short shot list while previewing timing and continuity.',
    tips: [
      'Choose portrait or landscape before generating clips so the visual plan matches the final use.',
      'Keep the script, shot list, and media side by side instead of sending one large, unclear request.',
      'Watch the assembled edit with sound and captions on; look for continuity, rights, names, and timing errors.',
    ],
  },
  'clear-prompt': {
    device: 'iphone',
    badge: 'iPhone-friendly',
    title: 'Build a clear prompt in a few thumb-sized steps',
    summary: 'A phone is enough for a focused brief when you break the request into task, audience, format, and limits.',
    tips: [
      'Dictate a rough draft if that is easier, then read it back before sending so transcription errors are removed.',
      'Keep the request in short labeled lines: task, audience, format, tone, length, and facts that must be included.',
      'Copy the useful final prompt into Notes, and remove any private detail before sharing it elsewhere.',
    ],
  },
  'iphone-camera-ai': {
    device: 'iphone',
    badge: 'iPhone-focused',
    focus: true,
    title: 'Ask a careful question about a camera image',
    summary: 'Learn a complete iPhone camera-to-AI workflow, including framing, privacy cropping, and source verification.',
    tips: [
      'Photograph only what is needed and check focus and lighting before sharing.',
      'Crop out people, identifiers, private screens, and location clues before upload.',
      'Verify small text, measurements, and consequential advice with a trusted source.',
    ],
  },
  'iphone-ai-voice': {
    device: 'iphone',
    badge: 'iPhone-focused',
    focus: true,
    title: 'Dictate, listen, correct, and stay in control',
    summary: 'Practice iPhone dictation and voice-AI routines while checking transcripts, microphone state, and stop controls.',
    tips: [
      'Read dictated text before sending, especially names, dates, numbers, and words like “not.”',
      'Check whether the app is using dictation, live voice, or a recording feature; these behave differently.',
      'Mute or stop listening in shared spaces, and verify any real-world action separately.',
    ],
  },
  'iphone-pocket-ai-notebook': {
    device: 'iphone',
    badge: 'iPhone-focused',
    focus: true,
    title: 'Capture and organize a pocket AI notebook',
    summary: 'Turn brief text, photo, or voice captures into a reviewed note without losing the source or overlooking sync and sharing.',
    tips: [
      'Keep captures short and label the date, topic, or source so you can find them later.',
      'Retain the original beside an AI summary and correct omissions before relying on it.',
      'Check sync, app permissions, and share destinations before sending personal content.',
    ],
  },
  'voice-agents': {
    device: 'iphone',
    badge: 'iPhone-friendly',
    title: 'Practice a safe, interruption-ready voice session',
    summary: 'Use short spoken turns to test whether an agent can listen, recover, and clearly show when it is acting.',
    tips: [
      'Check the microphone permission and use headphones in a shared space so the conversation stays private.',
      'Try a normal request, an interruption, and a correction; listen for whether the agent confirms consequential actions.',
      'Turn the microphone off between tasks and choose text or a person whenever you need a quieter or safer fallback.',
    ],
  },
  'vision-agents': {
    device: 'iphone',
    badge: 'iPhone-friendly',
    title: 'Turn a phone photo into a reviewable question',
    summary: 'The camera makes it easy to ask about a visible object, chart, or label while keeping the scope of the question small.',
    tips: [
      'Crop out faces, names, addresses, badges, screens, and other private details before uploading a photo.',
      'Ask one question at a time and include the visible goal, such as “what labels can you read?”',
      'Zoom into the original photo and use an official manual or source for measurements, safety, or consequential decisions.',
    ],
  },
}

