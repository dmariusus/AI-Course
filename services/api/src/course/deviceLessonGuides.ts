import type { LessonGuide } from './lessonGuides.js'

export const deviceLessonGuides: Record<string, LessonGuide> = {
  'ipad-ai-study': {
    objectives: [
      'Arrange an iPad workspace that keeps source material, AI assistance, and personal notes easy to compare.',
      'Ask an AI tool to explain and organize source material without treating its summary as evidence.',
      'Create a short study guide with traceable references, self-test questions, and a privacy check.',
    ],
    deepDive: [
      {
        heading: 'Set up a source-first workspace',
        paragraphs: [
          'An iPad is useful for study because reading, annotation, notes, and AI tools can all be available on one portable screen. Depending on the iPad model, iPadOS version, and apps, you may use Split View, another window arrangement, or simply switch between apps. Start by opening one permitted source and one note. Write down its title, author or organization, date, and page or section before asking an AI tool for help.',
          'Keep the source of truth visible whenever possible. A summary is a navigation aid, not a replacement for the original: it may omit a qualification, merge two ideas, or make an inference sound like a fact. If multitasking makes text cramped or distracting, use a single app at a time and return to the source for every check.',
        ],
      },
      {
        heading: 'Ask bounded questions and preserve provenance',
        paragraphs: [
          'Give the assistant a narrow job and name the material it may use: “Using only the passage below, explain these two terms for a beginner. Quote the sentence that supports each explanation. If the passage does not answer, say so.” This request makes unsupported additions easier to notice. Avoid sending a whole course pack or private school or work files unless the service is approved for that material.',
          'Keep three layers distinct in your notes: a short quotation or source reference, your own paraphrase, and the AI’s suggested wording. Mark uncertainty rather than smoothing it away. If a tool cannot provide reliable page references, add those references yourself from the document; never accept a generated citation until you have opened it and confirmed that it supports the claim.',
        ],
      },
      {
        heading: 'Study actively rather than only rereading',
        paragraphs: [
          'After clarifying a passage, ask for a small set of retrieval questions, a comparison table, or a short explanation with an analogy. Close or cover the source and answer the questions in your own words. Then reopen the reading and correct your answers. This tests what you learned instead of merely producing a polished-looking note.',
          'Use accessibility and comfort features that suit you: zoom, text size, spoken content, dictation, a keyboard, or a stylus may help, but none is required. Take breaks and avoid building an elaborate app setup before you know what you need to learn. A clear question, a cited note, and one self-test are enough for a useful session.',
        ],
      },
    ],
    workedExample: {
      title: 'Make a source-checked study sheet from a public article',
      scenario: 'A learner has a short public article about pollinators and wants to understand unfamiliar terms and remember the main ideas.',
      steps: [
        'Open the article and a blank note on the iPad. Record the article title, publisher, date, and the relevant section headings.',
        'Choose two unfamiliar terms and ask an approved AI assistant to explain them using only the selected passage; ask it to say when the passage is insufficient.',
        'Compare each explanation with the source. Add the page or section reference yourself and correct any missing qualification.',
        'Ask for five short self-test questions based only on the checked notes. Hide the source and answer in your own words.',
        'Reopen the article, mark any answer that needs correction, and save the final study sheet with the source link.',
      ],
      takeaway: 'The iPad helps keep reading and note-making close together; learning comes from checking the source and retrieving the ideas yourself.',
    },
    guidedStudy: {
      title: 'Build a three-part study guide on iPad',
      purpose: 'Practice a repeatable tablet workflow that turns a source into checked notes and a self-test.',
      steps: [
        'Choose a short public article or a fictional sample. Do not upload private school, work, medical, or account information.',
        'Open the source and a note, using side-by-side windows only if they remain comfortable and readable.',
        'Write the source title, date, and section headings before prompting.',
        'Ask the AI to explain one difficult idea and list which sentence supports its explanation; note any unsupported part.',
        'Create a three-bullet summary in your own words and add a reference to the source section for each bullet.',
        'Generate or write three recall questions, answer without looking, and correct the answers against the original.',
      ],
      debrief: [
        'Which statement in your notes can you trace directly to the source?',
        'What did the AI leave out or overstate?',
        'Did the window arrangement help you compare, or would switching apps be clearer?',
      ],
    },
    handsOnLab: {
      title: 'Create a checked study sheet with the iPad',
      tool: 'An iPad, a reading or PDF you are allowed to use, a notes app, and an AI assistant approved for the material. Feature names vary by iPadOS version and app.',
      prerequisites: [
        'Use a short public source or a fictional lesson handout; do not upload private or confidential material.',
        'Check the AI app’s account, privacy, and file-upload rules before providing a document.',
        'If you do not have an AI app or multitasking feature, follow the same steps on paper or switch between the source and notes.',
      ],
      steps: [
        'Record the source title, date, author or publisher, and the section you plan to study.',
        'Ask one narrow question and explicitly tell the assistant not to use information beyond the supplied source.',
        'Check the response sentence by sentence against the original. Mark claims as supported, uncertain, or absent.',
        'Write a concise summary and add source references yourself where the tool did not provide dependable ones.',
        'Create three recall questions, answer them without looking, then check and revise your notes.',
      ],
      checkpoints: [
        'Every factual bullet in the final note points to a source section or is clearly marked as your own question.',
        'You can identify at least one limitation or omission in the AI response.',
        'The final note contains a self-test answered without relying on the generated summary.',
      ],
    },
    reflection: [
      'Which iPad arrangement made it easiest to check an AI explanation against its source?',
      'What information would you refuse to upload to an AI tool for this kind of study?',
      'How could you tell that you learned the material rather than only saved a good summary?',
    ],
    sources: [
      { label: 'Apple iPad User Guide', url: 'https://support.apple.com/guide/ipad/welcome/ipados' },
    ],
  },
  'ipad-ai-visual-workshop': {
    objectives: [
      'Write a visual brief that can be used to generate and compare images on an iPad.',
      'Use touch, optional Pencil input, and app switching to make deliberate visual revisions.',
      'Finish a design with accurate text, accessible presentation, and appropriate image rights.',
    ],
    deepDive: [
      {
        heading: 'Prepare a visual brief before opening a generator',
        paragraphs: [
          'A useful brief states the audience, purpose, subject, action, setting, composition, mood, palette, and final format. Separate must-haves from optional ideas. For example, “a calm illustrated card for a neighborhood reading group, a single open book and a sprouting plant, generous blank space at the top, square crop” gives a clearer direction than a list of unrelated style words.',
          'Decide what the image must not contain: real people without permission, logos you do not have rights to use, misleading documentary details, or readable event information that must be exact. Put dates, names, prices, and URLs into the design later with a text tool rather than asking an image generator to render them.',
        ],
      },
      {
        heading: 'Use the tablet for visible, controlled iteration',
        paragraphs: [
          'On an iPad, keep your brief, reference, and candidate images nearby if the apps and model support that workflow. You can compare two drafts, zoom into a detail, and annotate a copy with a finger, Apple Pencil, or typed note. A stylus is optional: the useful practice is to point to one area and describe one change, such as “keep the composition but make the background less busy.”',
          'Change one major variable at a time. If you change subject, camera angle, palette, and mood all at once, you will not know which instruction improved the result. Save a version you like before editing, name candidates clearly, and keep an original reference separate from generated variations so you do not mistake a synthetic detail for a real one.',
        ],
      },
      {
        heading: 'Finish in a design tool and review the export',
        paragraphs: [
          'Treat generated imagery as draft material. Add precise text in a presentation or design app, choose readable type and contrast, and include meaningful descriptions when the final format supports them. Check that the composition still works when cropped to its intended size. Inspect hands, small objects, symbols, and background text for artifacts.',
          'Before sharing, check the generator’s terms and the rights for any uploaded reference, person, character, or brand. Do not imply that a generated image documents a real event. Export a copy at the format and resolution the destination needs, then reopen that exported file and check it—not only the editable project.',
        ],
      },
    ],
    workedExample: {
      title: 'Design an illustrated reading-club card',
      scenario: 'A volunteer wants a square digital invitation featuring an imaginary garden and a real event date that must remain accurate.',
      steps: [
        'Write a brief with the intended audience, a single open book, a small garden, a calm palette, generous space for a heading, and a square final crop.',
        'Ask an image tool for three distinct compositions without any lettering, logos, or claims that the scene is a real photograph.',
        'Compare the candidates on iPad. Zoom in, mark one useful detail, and note one change for the next draft.',
        'Generate or edit only that detail, then choose the strongest draft and save a separate copy.',
        'In a design app, add the approved event name, date, location, and contact details using readable text.',
        'Check the image rights and export, then open the exported file to verify its crop, legibility, and final content.',
      ],
      takeaway: 'The tablet makes comparison and annotation convenient, but the human still directs the visual idea and owns the accuracy and rights review.',
    },
    guidedStudy: {
      title: 'Run a four-round visual iteration',
      purpose: 'Learn to steer image generation with clear constraints and inspectable changes.',
      steps: [
        'Choose an imaginary subject or a project for which you have permission to use the materials.',
        'Write a brief with audience, subject, composition, palette, aspect ratio, and three things to exclude.',
        'Generate two or three options and select one based on the brief rather than novelty alone.',
        'Annotate the chosen image or write a precise note identifying one change; do not request a full redesign.',
        'Make one revision and compare it with the saved original at the same zoom and crop.',
        'Add any exact wording in a separate design tool, check contrast and export size, then inspect the exported copy.',
      ],
      debrief: [
        'Which instruction produced the most useful change?',
        'What looked plausible but needed closer inspection?',
        'Did the final design still match its audience and purpose?',
      ],
    },
    handsOnLab: {
      title: 'Make and review a tablet-first visual draft',
      tool: 'An iPad and an image-generation tool plus any design or presentation app. Apple Pencil and multitasking support are optional and vary by model and app.',
      prerequisites: [
        'Use an imaginary brief or images you own or have permission to use.',
        'Check the image tool’s terms, privacy settings, and export options before uploading a reference.',
        'Do not generate a real person’s likeness, official document, or image that could mislead viewers about a real event.',
      ],
      steps: [
        'Write the brief and a short exclusion list before generating.',
        'Generate a small set of variations and save the original candidates separately.',
        'Compare composition and details on the iPad; annotate or describe one targeted improvement.',
        'Create one revised draft and check that the requested change did not damage another important detail.',
        'Add precise text outside the image generator, export the card, and inspect the exported version at its intended size.',
      ],
      checkpoints: [
        'The final image supports the stated purpose and contains no unreviewed generated text.',
        'The exported file is readable at its real display size and uses the intended crop.',
        'You can explain where the source material came from and what permissions apply.',
      ],
    },
    reflection: [
      'What did you learn by making one controlled change instead of regenerating everything?',
      'Which parts of your design need exact human-authored text?',
      'What would a viewer need to know to avoid mistaking the image for documentary evidence?',
    ],
    sources: [
      { label: 'Apple iPad User Guide', url: 'https://support.apple.com/guide/ipad/welcome/ipados' },
      { label: 'OpenAI image generation guide', url: 'https://developers.openai.com/api/docs/guides/image-generation' },
    ],
  },
  'ipad-ai-presentations': {
    objectives: [
      'Turn a trusted source into a short presentation outline before generating or formatting slides.',
      'Use an iPad workflow to draft, review, and rehearse a deck in an available presentation app.',
      'Check facts, speaker notes, links, visual accessibility, and the exported or presented result.',
    ],
    deepDive: [
      {
        heading: 'Make a trustworthy outline from source material',
        paragraphs: [
          'Start with audience, purpose, and the one idea people should remember. Provide the AI only source material you are allowed to use, and ask for a slide-by-slide outline with one point per slide, a source reference for each factual claim, and a placeholder where evidence is missing. Review this outline before asking any presentation app to produce visual slides.',
          'Keep the original brief available on the iPad while you inspect the outline. If the source is long or the app cannot show it comfortably beside your notes, work in short sections and record where each fact came from. A generated citation is only a lead: open the original page or document and confirm it actually supports the statement.',
        ],
      },
      {
        heading: 'Draft on the device you will use to review',
        paragraphs: [
          'A keyboard can help with longer edits; touch can help reorder slides or point to a layout issue; a stylus can annotate a draft. These are options, not prerequisites. PowerPoint, Keynote, and other apps differ in AI features, import behavior, and account requirements, so use the features actually available in your installed version rather than assuming a button or workflow exists.',
          'Ask AI to improve one thing at a time: simplify a slide, suggest a visual, or make speaker notes clearer. Save a clean outline and a version of the deck before large edits. For important content, preserve source links in speaker notes or a handout so a presenter can trace the evidence later.',
        ],
      },
      {
        heading: 'Review for the audience, not only the creator',
        paragraphs: [
          'Inspect each slide for a clear title, one main point, adequate contrast, readable type, and a useful description for informative visuals. Check the reading order and captions where the app provides them. Speaker notes deserve the same factual review as slide text; they can contain invented context or confidential draft comments.',
          'Rehearse in presentation mode, ideally on the screen and at the size where the audience will see it. Check links, videos, timing, slide transitions, and how the deck behaves without internet if that matters. Finally, verify the exported copy or shared file; a sound editable deck can still export with broken fonts, links, or clipping.',
        ],
      },
    ],
    workedExample: {
      title: 'Create a five-slide community update',
      scenario: 'A community organizer needs a concise update about a public event using a confirmed one-page event brief.',
      steps: [
        'Identify the audience and purpose: attendees should know what is happening, when, where, and how to participate.',
        'Ask AI for five slide titles and one key point per slide, using only the approved event brief and marking missing details.',
        'Check each fact and source reference against the brief; correct the outline before opening a presentation template.',
        'Create the deck in an available iPad presentation app and use AI only for a specific draft task such as shortening speaker notes.',
        'Inspect type size, contrast, image descriptions, links, and speaker notes; rehearse the deck in presentation mode.',
        'Export or share a copy and reopen it to check that the audience-facing version is complete and accurate.',
      ],
      takeaway: 'An iPad supports a portable outline-to-rehearsal workflow; it does not remove the need for source checks or a final audience review.',
    },
    guidedStudy: {
      title: 'Storyboard a source-backed deck',
      purpose: 'Practice making a concise, verifiable slide plan before applying a visual theme.',
      steps: [
        'Choose a public notice, a fictional event brief, or another source you are authorized to use.',
        'Write down the audience, the desired outcome, and the one main takeaway.',
        'Ask an AI tool for a five-slide outline and require it to label unsupported or missing details.',
        'Build a source ledger: slide number, claim, exact source section, and verification status.',
        'Draft the deck in PowerPoint, Keynote, or another available app, keeping one main point per slide.',
        'Rehearse in presentation mode, then inspect the notes, accessibility, links, and exported copy.',
      ],
      debrief: [
        'Which slide needs the strongest evidence or the clearest caveat?',
        'What did presentation mode reveal that editing view did not?',
        'Would the deck still be understandable to someone who did not see the original source?',
      ],
    },
    handsOnLab: {
      title: 'Build and rehearse a five-slide iPad deck',
      tool: 'An iPad, a presentation app available to your account, and a public or fictional source brief. AI slide features depend on app, plan, and version.',
      prerequisites: [
        'Use material you are permitted to upload; do not send confidential meeting notes or personal records to an unapproved service.',
        'Check current app access and AI feature availability before starting; the lab can be completed with a manual outline.',
        'Keep the original source and a backup copy of the outline and deck.',
      ],
      steps: [
        'Write the audience, purpose, and single takeaway in a note.',
        'Request a five-slide outline with one key point and source reference per slide; ask for unknowns to remain visible.',
        'Verify the outline against the original source and create a small source ledger.',
        'Build the slides, adding exact names, dates, and links yourself or from verified source material.',
        'Check speaker notes, contrast, reading order, captions, and link destinations.',
        'Rehearse in presentation mode and inspect the exported or shared copy on the iPad.',
      ],
      checkpoints: [
        'The outline is accurate before slide design begins.',
        'Every factual slide point has a checked source or an explicit uncertainty label.',
        'The final presentation is legible, accessible, and complete in the format you intend to share.',
      ],
    },
    reflection: [
      'Which part of deck creation benefited most from AI, and which required your own judgment?',
      'How will you preserve the connection between each slide and its source?',
      'What did reviewing the exported presentation reveal?',
    ],
    sources: [
      { label: 'Apple iPad User Guide', url: 'https://support.apple.com/guide/ipad/welcome/ipados' },
      { label: 'Microsoft Support: Create a presentation with Copilot in PowerPoint', url: 'https://support.microsoft.com/en-us/powerpoint/copilot/create-a-new-presentation-with-copilot-in-powerpoint' },
    ],
  },
  'iphone-camera-ai': {
    objectives: [
      'Capture a clear, narrowly framed iPhone image for a low-risk AI question.',
      'Remove unnecessary private information before any image is shared with an AI service.',
      'Separate visible observations from AI guesses and verify important answers elsewhere.',
    ],
    deepDive: [
      {
        heading: 'Start with the question, not the camera',
        paragraphs: [
          'Before taking a photo, decide what you need to know: read a public sign, describe a plant, compare two visible objects, or summarize a simple chart. Frame only the part needed for that question. A sharp, well-lit close-up may help with text; a wider view may preserve context. Retake the image if glare, motion, or a steep angle makes the important area hard to see.',
          'Ask for observable details and one bounded task: “Transcribe the large heading and opening hours you can see. Mark anything you cannot read.” This is safer and easier to check than “What should I do?” A model can describe visible patterns but may miss that a label is outdated, a product is damaged, or an instruction applies to a different version.',
        ],
      },
      {
        heading: 'Do a privacy pass before upload',
        paragraphs: [
          'Look around the subject for faces, name badges, addresses, license plates, receipts, computer screens, mail, children, or location clues. Crop or retake to exclude them; covering a detail with a temporary mark is not enough if the original photo is still attached. Do not photograph private documents or other people’s conversations for an AI tool without clear permission and an approved use.',
          'Check where the image is going. Camera roll access, an app’s upload flow, cloud sync, and an AI conversation can each have different storage and retention behavior. Use the minimum access the app requests, review its privacy controls, and choose a public or fictional image for practice. If you cannot tell how the image will be used, do not upload it.',
        ],
      },
      {
        heading: 'Verify against the original and a suitable authority',
        paragraphs: [
          'Read any AI transcription against the photo and mark uncertain characters. Image tools can confuse similar letters and numbers, omit small print, or invent an object that is partly hidden. For a chart, check labels and units. For an appliance, medication, safety sign, legal form, or measurement, consult the official manual, label, qualified professional, or other authoritative source rather than relying on visual inference.',
          'Keep the original photo as evidence of what was actually visible, but do not assume the model saw every part of it. If the answer matters, ask a second, narrower question or use a dedicated tool designed for the task. The image model’s confidence or fluent explanation is not proof of accuracy.',
        ],
      },
    ],
    workedExample: {
      title: 'Read a public trail sign without sharing bystanders',
      scenario: 'A hiker wants the opening hours from a public trail sign, and the scene includes other visitors and parked cars.',
      steps: [
        'Decide that the only needed information is the sign’s route name and hours.',
        'Move closer or crop the photo so visitors, license plates, and unrelated background details are excluded.',
        'Check the image for legibility and ask an approved AI assistant to transcribe only the visible heading and hours, marking uncertain characters.',
        'Compare the output with the original sign and correct any misread text.',
        'Check the trail authority’s official page for current hours or closures before relying on the information.',
      ],
      takeaway: 'The iPhone makes capture easy; a narrow question, privacy crop, and authoritative check make the workflow responsible.',
    },
    guidedStudy: {
      title: 'Practice a privacy-first camera question',
      purpose: 'Create a small, checkable image task without exposing personal information.',
      steps: [
        'Choose a public or fictional object such as a package label you created, a plant, or a simple chart.',
        'Write the exact question before opening the camera.',
        'Frame the smallest useful region and check focus, glare, and visible context.',
        'Inspect the full image and crop out people, identifiers, private screens, and location clues.',
        'Ask the AI for a visible observation or transcription and require it to flag uncertainty.',
        'Compare the answer to the image and, when needed, confirm it with an official source.',
      ],
      debrief: [
        'What did you remove from the image before sharing it?',
        'Which part of the answer was observation, and which part was an inference?',
        'Would this question need a dedicated tool or human expert instead?',
      ],
    },
    handsOnLab: {
      title: 'Run an iPhone camera-to-answer check',
      tool: 'An iPhone camera and an AI app with image input, if available. A paper photo or public sample image can be used when image upload is unavailable.',
      prerequisites: [
        'Use only a public, fictional, or personally owned sample that contains no sensitive information.',
        'Check the app’s image access and data handling before granting access or uploading.',
        'Do not use AI image descriptions for medical, legal, safety-critical, identity, or precision measurement decisions.',
      ],
      steps: [
        'Write one observable question and define what a correct answer should include.',
        'Take or select a suitable image; use the least intrusive framing that still preserves needed context.',
        'Review the complete image and crop or retake it to remove private details and bystanders.',
        'Ask the AI to describe only the relevant visible detail and identify uncertainty.',
        'Compare the answer with the original and check any consequential fact against an official source.',
      ],
      checkpoints: [
        'The image contains only information needed for the task.',
        'The answer distinguishes what is visibly present from what is inferred.',
        'Any important fact is confirmed with a source appropriate to its consequences.',
      ],
    },
    reflection: [
      'What detail in a photo could identify someone even if their face is not visible?',
      'How would you recognize that an AI is guessing beyond the image?',
      'Which visual questions should never be answered by an image model alone?',
    ],
    sources: [
      { label: 'Apple iPhone User Guide', url: 'https://support.apple.com/guide/iphone/welcome/ios' },
      { label: 'OpenAI: Images and vision guide', url: 'https://developers.openai.com/api/docs/guides/images-vision' },
    ],
  },
  'iphone-ai-voice': {
    objectives: [
      'Use iPhone dictation to capture a short prompt and correct its transcript before sending.',
      'Distinguish keyboard dictation, voice chat, and recording features by their controls and data handling.',
      'Pause, interrupt, or switch modes safely and verify that an AI-reported action actually occurred.',
    ],
    deepDive: [
      {
        heading: 'Dictation is a draft input method',
        paragraphs: [
          'Dictation is useful for capturing a thought while walking, cooking, or when typing is inconvenient. Speak one idea at a time and use simple sentence boundaries. Before sending, read the text: speech recognition can lose a negation, replace a name, turn a decimal into a different number, or mishear a specialized term. Correcting a transcript is part of the task, not optional polishing.',
          'A dictation button on the keyboard is not necessarily the same as a live voice conversation with an AI. Dictation may create text for the current field; voice chat may stream audio and spoken responses; a recorder may save an audio file. Look at the app’s actual microphone indicator and controls, and check its description of whether audio, transcript, or both are retained.',
        ],
      },
      {
        heading: 'Make voice interaction interruptible and private',
        paragraphs: [
          'Before a voice session, find the mute, stop, and end controls. Try them with a harmless sample. In a shared or public place, use headphones, lower the volume, or switch to text. Ask permission before recording or including another person’s voice, and avoid reading sensitive information aloud where others can hear it.',
          'If the AI speaks over you, misses a correction, or seems unsure, stop and restate the request in text or a shorter spoken turn. For actions with consequences—sending a message, creating an appointment, spending money, or changing a record—review the exact details and confirm them explicitly. A voice response saying “done” does not prove that the action succeeded.',
        ],
      },
      {
        heading: 'Use voice as an access choice, not a requirement',
        paragraphs: [
          'Voice can reduce typing and support hands-free use, but it is not convenient for everyone or every setting. Noise, accents, speech differences, language settings, connectivity, and app support can affect recognition. Keep a text alternative and a way to ask for clarification. Do not assume a person can or wants to speak.',
          'For a useful evaluation, test ordinary words, a correction, a name or number, an interruption, and a noisy-room fallback using fictional content. Check whether the app exposes a transcript you can review and whether stopping voice also stops audio capture. If those controls are unclear, do not use the tool for private or consequential conversations.',
        ],
      },
    ],
    workedExample: {
      title: 'Dictate and organize a harmless errand list',
      scenario: 'A learner wants to capture a short grocery list by voice and group it into store sections without losing or inventing items.',
      steps: [
        'Open a notes field and dictate a fictional list with clear pauses between items.',
        'Read the transcript and correct names, quantities, and any missing “no” or “without” instruction.',
        'Copy the checked text into an approved AI tool and ask it to group the listed items without adding new ones.',
        'Compare the grouped version with the original list and restore any missing item.',
        'Save the corrected list, then locate the microphone or voice-session control and confirm how to stop it.',
      ],
      takeaway: 'Voice speeds up capture only when you inspect recognition, keep the task bounded, and stay in control of the microphone.',
    },
    guidedStudy: {
      title: 'Test dictation, correction, and stop controls',
      purpose: 'Practice the full voice workflow with low-risk content before using it for anything important.',
      steps: [
        'Choose a fictional task that contains one name, one number, and one negation, such as “do not add milk.”',
        'Dictate a short prompt and inspect the transcript before sending it anywhere.',
        'Write down any recognition error and correct the text.',
        'If a voice-chat feature is available, test it with a harmless question and interrupt its response once.',
        'Use the visible mute or end control, then switch to text and ask the same question.',
        'Compare the outputs and note which mode was clearer, more private, and easier to verify.',
      ],
      debrief: [
        'Which words were most likely to be misrecognized?',
        'Could you tell when the app was listening and when it had stopped?',
        'Which tasks should remain text-only in your usual environment?',
      ],
    },
    handsOnLab: {
      title: 'Complete a safe iPhone voice session',
      tool: 'An iPhone keyboard with dictation and, optionally, an approved AI app that supports voice input. Features vary by iOS version, region, account, and app.',
      prerequisites: [
        'Use fictional, non-sensitive text and do not record anyone without permission.',
        'Check the app’s microphone permission, voice-session controls, and audio or transcript settings.',
        'Choose a quiet space or headphones and keep text input available as a fallback.',
      ],
      steps: [
        'Dictate a short, low-risk request that includes a name, number, and negation.',
        'Review and correct the transcript before sending it.',
        'If voice chat is available, ask a harmless question, interrupt once, and issue a correction.',
        'Find and use the mute or stop control; check the interface to confirm the session ended.',
        'Repeat the task in text and compare clarity, accuracy, and privacy for your situation.',
      ],
      checkpoints: [
        'No unreviewed dictated text was sent.',
        'You can identify the difference between dictation and a live voice session in the app you used.',
        'You know how to stop listening and how to continue by text.',
      ],
    },
    reflection: [
      'What kinds of errors would be dangerous in your spoken prompts?',
      'How could another person know whether your phone is recording or listening?',
      'When is typing or asking a person a better option than voice AI?',
    ],
    sources: [
      { label: 'Apple iPhone User Guide', url: 'https://support.apple.com/guide/iphone/welcome/ios' },
      { label: 'OpenAI voice agents guide', url: 'https://developers.openai.com/api/docs/guides/voice-agents' },
    ],
  },
  'iphone-pocket-ai-notebook': {
    objectives: [
      'Design an iPhone capture routine that keeps short notes searchable and linked to their source.',
      'Use AI to organize or summarize notes without replacing the originals.',
      'Check cloud sync, app permissions, retention, and share destinations before sending content.',
    ],
    deepDive: [
      {
        heading: 'Capture for later retrieval, not just collection',
        paragraphs: [
          'A pocket notebook works when each entry is short enough to review and labeled well enough to find. Start with a date, topic, and source, then capture one thought, a photo of a public object, or a short voice memo. Do not record a meeting or another person’s words unless you have permission and the intended use is allowed.',
          'Choose one place for the original note and a simple naming pattern. A pile of unlabeled screenshots, recordings, and AI chats is difficult to search and easy to misinterpret later. If a photo or voice memo is important, add a sentence describing why you saved it and where it came from.',
        ],
      },
      {
        heading: 'Summarize a copy and keep the original',
        paragraphs: [
          'When you are ready to organize notes, give the AI a bounded task: group three public observations by topic, draft a short summary, or turn a note into questions for later research. Ask it not to add facts and to mark anything unclear. Keep the original unchanged so you can compare and restore a detail the summary omitted.',
          'Treat personal note apps, cloud accounts, and AI services as separate places with separate controls. A note that appears to be “on the phone” may sync to an account; an AI app may upload text or images; an operating-system share sheet may send content to another service. Check settings and app permissions before relying on assumptions about where information stays.',
        ],
      },
      {
        heading: 'Review before sharing or acting',
        paragraphs: [
          'Before sharing a summary, remove private names, contact details, locations, and anything that the recipient does not need. Check the destination shown in the share flow; selecting the wrong contact or app can disclose the whole note. Do not use a generated summary as the only record of a promise, instruction, or important decision.',
          'If notes will support a consequential action, return to the original source and verify the exact wording, date, and context. Use a human or official source for medical, legal, financial, or safety questions. The AI can help make notes easier to navigate, but it cannot grant permission to record, upload, or share someone else’s information.',
        ],
      },
    ],
    workedExample: {
      title: 'Organize public museum observations',
      scenario: 'A visitor wants to remember a few public exhibit titles and their own reactions without collecting other visitors’ information.',
      steps: [
        'Create a note with the museum name, visit date, and a link to the public exhibit page.',
        'Add short observations in your own words; photograph only public exhibit material you are allowed to capture.',
        'Ask an approved AI tool to group the observations into themes and suggest follow-up questions, using no outside facts.',
        'Compare the draft with the original notes and remove any invented exhibit details.',
        'Check which account or service syncs the note and confirm the intended share destination before sending anything.',
      ],
      takeaway: 'A reliable pocket notebook preserves the original, adds context for retrieval, and treats sync and sharing as deliberate choices.',
    },
    guidedStudy: {
      title: 'Create a capture-to-review routine',
      purpose: 'Practice moving from a short iPhone capture to a checked, searchable note.',
      steps: [
        'Choose a public or fictional topic and create a note with a date, short title, and source field.',
        'Capture one brief observation as text, a photo, or a voice memo without including bystanders or private data.',
        'Review the capture for recognition errors and add context that will make it understandable later.',
        'Make a copy or select only the relevant text, then ask AI to organize it without adding facts.',
        'Compare the result with the original and mark any uncertain or unsupported details.',
        'Inspect sync, app access, and share settings before deciding where the note should be stored or sent.',
      ],
      debrief: [
        'Could you find and understand this note a month from now?',
        'What did the AI summary omit or change?',
        'Which service or account may receive the note when it syncs or is shared?',
      ],
    },
    handsOnLab: {
      title: 'Build a private-by-design pocket notebook',
      tool: 'An iPhone notes app and, optionally, an AI service approved for the selected content. Use a fictional or public example.',
      prerequisites: [
        'Do not record other people or capture confidential information for this exercise.',
        'Check which account syncs the note and whether the AI tool retains text, audio, or images.',
        'Keep the original note so you can compare it with the AI-organized copy.',
      ],
      steps: [
        'Create a note template with date, topic, source, observation, and follow-up question.',
        'Add one public or fictional observation and include enough context to retrieve its source.',
        'Ask AI to organize the selected text into two or three themes without adding information.',
        'Compare each point with the original and edit or remove unsupported wording.',
        'Review sync and app permissions, then test the share flow without sending private data.',
      ],
      checkpoints: [
        'The original capture remains available beside the edited summary.',
        'The note contains enough date and source context to be found and interpreted later.',
        'You can explain what may sync or be shared and where to review those settings.',
      ],
    },
    reflection: [
      'What context would help you recognize why you saved a note later?',
      'Which personal information should never be included in an AI-generated summary?',
      'What is your final check before sharing a note from a phone?',
    ],
    sources: [
      { label: 'Apple iPhone User Guide', url: 'https://support.apple.com/guide/iphone/welcome/ios' },
      { label: 'Apple Platform Security', url: 'https://support.apple.com/guide/security/welcome/web' },
    ],
  },
}
