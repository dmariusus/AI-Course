import type { Course } from '../../api/src/course/course'

const seedSwapBrief = 'Seed Swap. Saturday at 10 a.m. Fern Hall. Bring one labeled seed packet.'
const postcardPrompt = 'Create a landscape watercolor illustration for a seed-swap invitation. Put two open paper seed packets and a few seeds on the left. Keep the right half plain cream for an event title. No lettering, numbers, or logos.'

export const sampleCourse: Course = {
  learningTracks: [{
    id: 'creative', title: 'Invite a neighbor to a seed swap', eyebrow: 'Sample path', icon: '01',
    description: 'Make a digital invitation on iPad, then draft the plain-text message that travels with it on iPhone. Practice with a fictional event.',
    lessonIds: ['sample-sketch', 'sample-caption'],
  }],
  lessons: [
    { id: 'sample-sketch', title: 'Make a seed-swap invitation with AI on iPad', minutes: 60, diagram: 'image-gen',
      sections: [
        { heading: 'Start with what a neighbor needs', text: `Your fictional event brief: ${seedSwapBrief} Someone opening the invitation in a message should know where to go and what to bring without asking you.` },
        { heading: 'Ask for artwork, not a finished flyer', text: 'ChatGPT generates the illustration from your description. You choose what to keep and add the event details as editable text in Keynote. If the venue changes, you can fix one text box instead of generating the picture again.' },
      ],
      example: { title: 'What a finished card looks like', text: `Two seed packets sit on the left. The right reads: “${seedSwapBrief}” The file you would attach to a message is a PNG image, not the editable Keynote presentation.` } },
    { id: 'sample-caption', title: 'Write the message that goes with your invitation on iPhone', minutes: 60, diagram: 'prompt',
      sections: [
        { heading: 'Make the picture optional', text: 'A recipient may use a screen reader or open the message before the image loads. Put the invitation itself in plain text. A description of seed packets alone will not tell anyone when to arrive.' },
        { heading: 'Give the writer a source', text: `Use this fictional brief, even if you skipped the iPad lesson: ${seedSwapBrief} AI can change the tone, but it has no basis for adding a ticket price or a sign-up deadline.` },
      ],
      example: { title: 'A message that works without the image', text: 'Join us for the Seed Swap at Fern Hall on Saturday at 10 a.m. Bring one labeled seed packet!' } },
  ],
  lessonGuides: {
    'sample-sketch': {
      objectives: [
        'Use ChatGPT to illustrate a seed swap, then use Keynote on iPad to make a PNG invitation a neighbor could open in Messages or Mail.',
        'Revise an image prompt when the artwork leaves no room for the invitation.',
      ],
      deepDive: [{ heading: 'Why ask for a blank half?', paragraphs: [
        'The empty space does a job: it gives the event details a quiet background. If the AI fills it with flowers, prettier artwork can actually make a worse invitation. Judge the draft with the words on it, not just as a picture.',
      ] }],
      handsOnLab: {
        title: 'From a prompt to a sendable PNG',
        tool: 'ChatGPT (app or Safari) for artwork, Keynote for layout, and Files to inspect the exported invitation. This course page is the guide, not the image generator.',
        prerequisites: ['Open Keynote and a chat with image generation available. No Apple Pencil or drawing skills needed.',
          'Text-only chat? Ask: “Suggest two simple layouts for a seed-swap card using only Keynote shapes and text.” Build one suggestion with Insert > Shape instead of importing artwork.'],
        steps: [
          `In ChatGPT, send this prompt: “${postcardPrompt}”`,
          'Check the right half. If it is busy, reply: “Keep the packets on the left. Remove the decoration on the right so dark text will stand out.” Save the chosen image to Photos.',
          'In Keynote, create a basic presentation with a single blank slide. Insert the saved photo, then drag its corner handles to fit the slide without stretching the packets.',
          `Insert a text box over the plain area. Type the fictional brief in large dark text, giving the title its own line: “${seedSwapBrief}”`,
          'Tap Share > Export and Send > Images. Choose PNG, export the slide, and choose Save to Files. Keep the Keynote original for edits.',
          'Open the PNG in Files and view it at about phone width. For practice, attach it to an unsent Mail draft and put the details in the message body too. For a real event, confirm the details with the organizer before sending.',
        ],
        checkpoints: ['The saved file opens as an image without Keynote.', 'Without zooming, you can read the time, venue, and what to bring. All three match the brief.'],
      },
      workedExample: { title: 'Fix a draft that competes with the words', scenario: 'The generated seeds scatter across the whole card. “Fern Hall” disappears against them.',
        steps: ['Ask for the seeds to stay on the left; keep the same watercolor style.', 'Replace the picture behind the same text box. Compare the two slides at phone width.'],
        takeaway: 'Keep the version that makes “Fern Hall” easier to find, even if the other picture is more interesting.' },
      guidedStudy: { title: 'Test the invitation as a recipient', purpose: 'Find a problem that is easy to miss while editing a large slide.',
        steps: ['Open the exported attachment, not your Keynote slide.', 'Read the invitation once at message size. If you miss a detail, enlarge that line or simplify its background, then export again.'],
        debrief: ['What did you change in the AI artwork, and what was faster to fix directly in Keynote?'] },
      reflection: ['If the organizer changes the time, which file will you edit and which file will you send?'],
      sources: [
        { label: 'Open ChatGPT', url: 'https://chatgpt.com/' },
        { label: 'Apple: Export a Keynote presentation on iPad', url: 'https://support.apple.com/guide/keynote-ipad/export-to-powerpoint-or-another-file-format-tana0d19882a/ipados' },
      ],
    },
    'sample-caption': {
      objectives: ['Use ChatGPT on iPhone to draft a short invitation that still works if the reader cannot see the postcard.'],
      deepDive: [{ heading: 'Brevity is useful only if the facts survive', paragraphs: ['Compare “Come swap seeds this weekend!” with a message that names Fern Hall and Saturday at 10 a.m. Both sound inviting; only one helps someone get there. Use the brief, not the tone, to choose.'] }],
      handsOnLab: {
        title: 'Prepare a message without sending it', tool: 'ChatGPT in Safari or the iPhone app, then Notes or a Mail draft.',
        prerequisites: ['Use the fictional brief below. The iPad PNG is optional; no access to your contacts or photos is needed to draft the words.'],
        steps: [
          `Paste into ChatGPT: “Write two invitations under 30 words each: one direct, one warm. Use every fact in this brief and add none: ${seedSwapBrief}”`,
          'Check each version for the event name, day, time, venue, and item to bring. If the model says “free” or invents another detail, remove it.',
          'Copy the clearer version to Notes or an unsent Mail draft. If you made the PNG, attach it separately; the text should make sense without it.',
        ],
        checkpoints: ['A reader can act on the message without opening a picture.', 'The invitation adds no new promises. Leave the practice message unsent.'],
      },
      workedExample: { title: 'Catch one small but consequential addition', scenario: 'A draft says “Bring seeds to share; envelopes provided.”',
        steps: ['Check the brief: it asks for one labeled packet and says nothing about envelopes.', 'Replace the invented promise with “Bring one labeled seed packet.”'],
        takeaway: 'Ask AI for wording; use the organizer’s brief for facts.' },
      guidedStudy: { title: 'Read it in the inbox', purpose: 'Check the invitation apart from its illustration.',
        steps: ['Cover the picture. Read just the message and say when and where you would go.', 'Check your answer and what you would bring against the original brief.'],
        debrief: ['Which words could you cut without making the recipient guess?'] },
      reflection: ['Would you know what to do if the attachment never downloaded?'],
    },
  },
  deviceReadyLessonTips: {
    'sample-sketch': { device: 'ipad', badge: 'iPad-focused', focus: true, title: 'Open ChatGPT for the picture and Keynote for the words',
      summary: 'You are making an invitation, not practicing drawing. The hands-on lab gives you the image prompt and takes you through saving a finished card.',
      tips: ['Use ChatGPT in Safari or its iPad app; it runs separately from this preview.', 'Keep the editable slide. Give recipients the exported image and plain-text event details, not your working file.'] },
    'sample-caption': { device: 'iphone', badge: 'iPhone-focused', focus: true, title: 'Draft in chat, check in Notes',
      summary: 'AI suggests two ways to invite a neighbor. You choose one and check it before it goes near a recipient.',
      tips: ['Paste only the event brief, not a conversation or contact list.', 'Read the text at normal message size with the image out of view.'] },
  },
}
