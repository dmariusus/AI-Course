export type GuideSource = { label: string; url: string }

export type PricingModel = 'internal' | 'per-task' | 'per-outcome' | 'per-seat' | 'flat'

export type PricingCalculatorInputs = {
  tasksPerMonth: number
  successRate: number
  actionsPerTask: number
  costPerAction: number
  otherCostPerTask: number
  fixedMonthlyCost: number
  pricingModel: PricingModel
  price: number
  seats: number
  valuePerSuccess: number
}

export type LessonGuide = {
  objectives: string[]
  deepDive: { heading: string; paragraphs: string[] }[]
  workedExample: { title: string; scenario: string; steps: string[]; takeaway: string }
  guidedStudy: { title: string; purpose: string; steps: string[]; debrief: string[] }
  handsOnLab?: { title: string; tool: string; prerequisites: string[]; steps: string[]; checkpoints: string[] }
  keyFigures?: {
    title: string
    asOf: string
    note: string
    items: { value: string; label: string; detail: string; source: GuideSource }[]
  }
  calculator?: {
    title: string
    intro: string
    presets: { id: string; label: string; note: string; inputs: PricingCalculatorInputs }[]
  }
  reflection: string[]
  sources?: GuideSource[]
}

export const lessonGuides: Record<string, LessonGuide> = {
  'what-ai-is': {
    objectives: [
      'Explain AI as a family of techniques rather than a single machine or mind.',
      'Separate what a system produces from what it actually knows.',
      'Choose a sensible first task for AI and name one way to check the result.',
    ],
    deepDive: [
      {
        heading: 'A practical definition',
        paragraphs: [
          'Artificial intelligence is a broad name for computer systems that do tasks people associate with perception, language, prediction, planning, or decision support. A spam filter, a map that predicts traffic, a voice transcription service, and a chatbot can all use AI, but they do not work in the same way.',
          'For everyday use, ask three questions: What goes in? What does the system produce or change? What evidence tells me it did the job well? These questions are more useful than asking whether a product is “real AI.” They make the system and its limits visible.',
        ],
      },
      {
        heading: 'Fluency is not understanding',
        paragraphs: [
          'A language model is trained to produce likely continuations from patterns in data. This can create remarkably useful explanations, but a smooth explanation is not proof that the system checked facts, understood your situation, or shares human intentions. It can miss what you left unsaid and confidently fill gaps with plausible guesses.',
          'People often use human words such as “knows,” “decides,” or “remembers” as convenient shorthand. Translate them back into observable behavior: Did it retrieve a source? Did it call a tool? Is information saved between sessions? What is the system allowed to do next?',
        ],
      },
      {
        heading: 'Use AI as a collaborator with a job description',
        paragraphs: [
          'AI is often most useful when you can describe a bounded task and inspect its output: suggest several dinner ideas, reorganize notes, draft a kind message, or explain a public document in simpler language. For high-stakes choices, use it to prepare questions or compare options, not as the final authority.',
          'A good first experiment is reversible and low risk. Keep private details out, check anything factual, and decide in advance what a useful result would look like. If the answer is wrong, that is information about the task, tool, or instructions—not a reason to hand the system more authority.',
        ],
      },
    ],
    workedExample: {
      title: 'The neighborhood newsletter',
      scenario: 'A volunteer needs a short announcement from a public parks notice. The notice includes dates, a location, a road closure, and a phone number.',
      steps: [
        'Ask AI to turn the notice into a friendly 100-word draft for neighbors.',
        'Compare every date, location, and number against the original notice.',
        'Ask it to make the closure detail more prominent without changing any facts.',
        'Have the volunteer responsible for the newsletter approve the final copy.',
      ],
      takeaway: 'The system helped with language and organization. The public notice remained the source of truth, and a person remained accountable for publishing.',
    },
    guidedStudy: {
      title: 'Make an AI task testable',
      purpose: 'Turn a vague idea into a small, low-risk task with a checkable result.',
      steps: [
        'Choose a familiar task such as planning a weekend meal, summarizing a public event, or drafting a thank-you note.',
        'Write down what information you would provide and what you want back.',
        'Name two things the system could get wrong, such as a date, an allergy, or the tone.',
        'Define a simple check for each possible error before you use an AI tool.',
        'Decide what the system must not do, such as send, buy, publish, or contact anyone.',
      ],
      debrief: [
        'Could you check the result without trusting the AI itself?',
        'Would you still try this if the result needed a complete rewrite?',
      ],
    },
    reflection: [
      'Which task in your week is repetitive but easy for you to review?',
      'What would be a warning sign that AI is the wrong tool for that task?',
    ],
  },
  history: {
    objectives: [
      'Describe, at a high level, how rule-based programs differ from systems that learn patterns.',
      'Recognize that AI progress has been uneven and depends on a task and setting.',
      'Use historical context to question “human-level AI” claims.',
    ],
    deepDive: [
      {
        heading: 'Rules, examples, and learned patterns',
        paragraphs: [
          'Some early AI systems used rules written by people: if a particular condition is true, follow a specified step. This works well when the world can be described clearly, but rule lists become brittle when there are countless exceptions or messy inputs.',
          'Machine-learning systems instead adjust internal parameters using examples. A system that classifies photos can learn recurring visual patterns from labeled examples rather than relying on a person to write a rule for every possible image. This shift made some tasks more practical, but also made the training examples and evaluation process more important.',
        ],
      },
      {
        heading: 'Why capability changes in waves',
        paragraphs: [
          'AI progress depends on several ingredients: ideas, suitable data, computing resources, ways to measure performance, and a useful product setting. A breakthrough in one area does not automatically solve unrelated tasks. A speech system may be excellent in a quiet room and struggle with overlapping voices.',
          'Generative AI brought a new wave of broadly usable language and media tools. It did not erase older AI methods, and it did not make every system autonomous. Many useful products combine a model with search, rules, a database, or a person who approves the outcome.',
        ],
      },
      {
        heading: 'Claims need a task and a test',
        paragraphs: [
          'When you hear that AI can “do a job,” ask which part of the job was tested, with what examples, under what conditions, and how mistakes were counted. A demo may show the best case. Real work includes unusual inputs, missing information, changing requirements, and consequences when the answer is wrong.',
          'This habit helps avoid both hype and dismissal. Rather than asking whether AI is generally intelligent, ask whether a specific tool is reliable enough for a specific task with a specific level of human review.',
        ],
      },
    ],
    workedExample: {
      title: 'A translator in a busy clinic',
      scenario: 'A translation system performs well on short printed signs but is being considered for spoken conversations with patients.',
      steps: [
        'Separate the tested task (printed signs) from the proposed task (live conversation).',
        'List differences: accents, interruptions, medical vocabulary, privacy, and the cost of misunderstanding.',
        'Ask for a pilot with representative examples and a qualified human interpreter available.',
        'Set a clear stop condition for urgent or unclear situations.',
      ],
      takeaway: 'A capability is not universal. The context and the cost of error matter as much as a headline score.',
    },
    guidedStudy: {
      title: 'Audit an AI claim',
      purpose: 'Practice translating broad claims into questions that can be investigated.',
      steps: [
        'Find a recent claim about AI from an advertisement, news story, or product description.',
        'Underline the exact task the system claims to perform.',
        'Write down what evidence would convince you: a public evaluation, independent comparison, or a supervised trial.',
        'List one condition that might make the claim fail.',
        'Rewrite the claim in a narrower form that could be tested fairly.',
      ],
      debrief: [
        'Did your revised claim become more useful or less exciting?',
        'What information would you need before using the system at work?',
      ],
    },
    reflection: [
      'What is one AI claim you now want to ask a more precise question about?',
      'Which matters more for a tool you use: its most impressive result or its behavior on a difficult day?',
    ],
  },
  'learning-examples': {
    objectives: [
      'Explain training as adjustment from examples without treating a model as a database of answers.',
      'Distinguish training from using a trained model to answer a new request.',
      'Identify how weak, missing, or skewed examples can affect outcomes.',
    ],
    deepDive: [
      {
        heading: 'Learning a pattern is not memorizing a rulebook',
        paragraphs: [
          'During training, a model sees examples and repeatedly adjusts internal numerical settings to improve a defined prediction task. In a language model, training includes predicting pieces of text from context. The learned settings allow it to respond to new combinations it did not see exactly as written.',
          'This is why a model can be helpful without storing a neat, searchable copy of every source. It has learned statistical structure. It can still reproduce memorized material, but you should not assume it can cite the origin of a claim or retrieve the latest version of a policy unless a connected source is actually used.',
        ],
      },
      {
        heading: 'Examples shape what the system notices',
        paragraphs: [
          'If a model sees far more examples of one accent, skin tone, writing style, or kind of workplace, it may perform less well for people or situations represented less often. A system can also inherit labels that reflect human disagreement or unfair assumptions.',
          'The important question is not simply “Was there lots of data?” It is “Were examples relevant, representative, current, and labeled in a way that matches the real task?” A large amount of poor or mismatched data can create confident but uneven results.',
        ],
      },
      {
        heading: 'Training and everyday use are different moments',
        paragraphs: [
          'A model’s training happens before you open a chat. At use time, your prompt and the current conversation are supplied to the model to produce a response. Some products also search approved documents or call tools at this stage. That does not necessarily mean your conversation retrains the underlying model immediately.',
          'Products differ in whether they store chats, use them to improve services, or allow administrators to control retention. Do not infer privacy behavior from the word “AI.” Check the particular product and account settings before entering sensitive information.',
        ],
      },
    ],
    workedExample: {
      title: 'Recognizing handwritten addresses',
      scenario: 'A mail-sorting model must read addresses written by different people, on different paper, in different lighting.',
      steps: [
        'Show the system many examples paired with the correct address.',
        'Keep some examples aside that the model never sees during learning.',
        'Measure its performance on the held-aside examples, including varied handwriting.',
        'Review errors by subgroup and situation instead of only reporting one average.',
      ],
      takeaway: 'A model’s reliability depends on both the examples it learned from and whether the test resembles real use.',
    },
    guidedStudy: {
      title: 'Find the missing examples',
      purpose: 'Imagine how a training set could leave someone behind.',
      steps: [
        'Choose a classifier such as sorting customer feedback, reading handwriting, or detecting damaged fruit.',
        'List five different people, environments, or input styles the system might encounter.',
        'Mark which examples are likely to be overrepresented and which may be rare.',
        'Predict one error that could result from each missing category.',
        'Design a human review or fallback for uncertain results.',
      ],
      debrief: [
        'Which group would be most affected by an error?',
        'What evidence should the organization collect before expanding use?',
      ],
    },
    reflection: [
      'When a system makes a mistake, what would you want to know about its examples and testing?',
      'Why is “trained on lots of data” not enough to prove a tool is fair or accurate?',
    ],
  },
  'generative-ai': {
    objectives: [
      'Name several kinds of content generative AI can create.',
      'Understand generation as pattern-based production, not guaranteed retrieval.',
      'Match a creative task to a review appropriate for its audience and use.',
    ],
    deepDive: [
      {
        heading: 'What “generative” adds',
        paragraphs: [
          'Generative AI creates a new response: a paragraph, image, voice, piece of music, video, or computer code. A text model produces a sequence one piece at a time; image and audio systems use different representations but share the broad idea of learning patterns and generating a plausible result from a request.',
          'The output may be novel in the ordinary sense that it is not a copy-paste of one input, but the model does not automatically know whether it is true, appropriate, original in a legal sense, or suitable for a particular person. Those are separate questions that need human review and sometimes specialist advice.',
        ],
      },
      {
        heading: 'One request can involve many media',
        paragraphs: [
          'A multimodal tool may accept text plus an image, summarize an audio recording, describe a chart, or generate speech from a script. Each extra mode creates useful possibilities and new failure points: a blurry image, a mislabeled speaker, a chart with a misleading scale, or a generated visual that looks like documentary evidence.',
          'When the output could be mistaken for a real photograph, a real voice, or a verified quote, label it clearly and check the rules that apply to your context. Do not use synthetic media to deceive people or impersonate someone.',
        ],
      },
      {
        heading: 'A good brief improves creative control',
        paragraphs: [
          'Creative requests benefit from a clear audience, purpose, mood, format, and boundaries. It is often easier to request three alternative directions first, choose one, and refine it than to demand a perfect final artifact in one prompt.',
          'Think of the model as a fast sketch partner. You still decide what feels right, correct factual details, respect others’ rights, and adapt the work for the real audience. A polished surface is not a signal that the content has been checked.',
        ],
      },
    ],
    workedExample: {
      title: 'A community garden flyer',
      scenario: 'A volunteer needs a cheerful invitation for a neighborhood garden day, including time, location, accessibility notes, and what to bring.',
      steps: [
        'Ask for a few headline and tone options before generating the final text.',
        'Supply only confirmed event facts and explicitly say not to invent missing details.',
        'Request a draft in plain language and leave a placeholder for the map link.',
        'Check the date, access details, and image rights before sharing.',
      ],
      takeaway: 'Generative AI can speed up drafts, but the facts, representation, and publication decision belong to people.',
    },
    guidedStudy: {
      title: 'Create a two-pass creative brief',
      purpose: 'Explore how constraints change a generative result without handing over the final decision.',
      steps: [
        'Choose a low-stakes item: a book-club invitation, a thank-you note, or a menu description.',
        'Write an initial request with just the task, then add audience, tone, format, length, and one thing to avoid.',
        'Compare how the two drafts differ. Note which new detail helped most.',
        'Ask for two distinct alternatives, not ten near-identical rewrites.',
        'Choose, edit, and fact-check one version yourself.',
      ],
      debrief: [
        'Which instruction had the greatest effect on the output?',
        'What did the system invent that you needed to remove?',
      ],
    },
    reflection: [
      'What kind of generated media could be mistaken for real evidence?',
      'What review would you add before sharing AI-generated content publicly?',
    ],
  },
  'everyday-ai': {
    objectives: [
      'Spot AI in familiar products without assuming every automated feature uses AI.',
      'Ask what a recommendation or prediction is optimizing.',
      'Notice when a person needs an explanation, choice, or appeal path.',
    ],
    deepDive: [
      {
        heading: 'AI often works in the background',
        paragraphs: [
          'You may encounter AI in maps estimating traffic, photo apps grouping images, translation tools, shopping recommendations, voice assistants, fraud alerts, and customer-support chat. Some services use machine learning for one narrow feature while the rest of the product is ordinary software.',
          'A recommendation is not a neutral mirror of what is best for you. It reflects a goal chosen by the product, such as likely interest, purchase, watch time, or convenience. The same data could support a different ranking if the goal changed.',
        ],
      },
      {
        heading: 'Notice the feedback loop',
        paragraphs: [
          'When you click, skip, buy, rate, or correct a suggestion, the product may use that behavior to adjust later recommendations. This can make a tool more relevant, but it can also narrow what you see or repeatedly surface a mistaken assumption.',
          'Look for controls that let you correct the system, turn off personalization, see why something was recommended, or reach a human. If the product affects access to money, work, housing, education, or healthcare, the need for transparency and meaningful review is especially important.',
        ],
      },
      {
        heading: 'Use convenience without surrendering judgment',
        paragraphs: [
          'A useful habit is to treat suggestions as candidates rather than instructions. A map can suggest a route; you still consider road closures and mobility needs. A store can recommend a product; you still compare price, ingredients, and suitability.',
          'When a suggestion feels wrong, ask what signal may have influenced it and whether you can correct that signal. A system’s confidence or personalization can make a poor recommendation feel more authoritative than it is.',
        ],
      },
    ],
    workedExample: {
      title: 'The recommendation spiral',
      scenario: 'A video service recommends increasingly narrow content after a user watches one documentary for a school project.',
      steps: [
        'Identify the system’s likely goal: predict what the person will watch next.',
        'Separate the user’s temporary research interest from their usual preferences.',
        'Explore available controls such as clearing history, choosing “not interested,” or searching directly.',
        'Use another source when the recommendation list could distort a research assignment.',
      ],
      takeaway: 'Personalization is a prediction about behavior, not a complete understanding of a person.',
    },
    guidedStudy: {
      title: 'Map an everyday AI interaction',
      purpose: 'Trace what a familiar service observes, predicts, and lets you change.',
      steps: [
        'Pick a map, shopping, music, photo, or email service you already use.',
        'Write down the input it likely uses and the suggestion or decision it produces.',
        'Ask who benefits if the suggestion is accepted and what the system might optimize.',
        'Find a control for correcting, opting out, or asking for help.',
        'Imagine a situation in which the same feature could be inconvenient or unfair.',
      ],
      debrief: [
        'What did you learn about the product’s purpose?',
        'Was there an easy way to challenge a wrong result?',
      ],
    },
    reflection: [
      'Which recommendation do you want to treat more skeptically?',
      'What would a fair appeal process look like for an automated decision?',
    ],
  },
  'clear-prompt': {
    objectives: [
      'Turn a vague request into a clear, bounded task.',
      'Include audience, context, output shape, tone, and success criteria when useful.',
      'Ask for a draft that is easy to review rather than an answer that sounds impressive.',
    ],
    deepDive: [
      {
        heading: 'A prompt is a brief, not a magic phrase',
        paragraphs: [
          'A prompt gives a model the immediate task and context it should use. It does not need secret wording. Strong prompts reduce guessing by saying what you need, who it is for, what information is available, how the answer should be organized, and what to do when something is unknown.',
          'Try a simple pattern: “Help me [task] for [audience]. Use [context]. Return [format] in a [tone]. Include [must-have details]. If information is missing, ask me rather than inventing it.” You can leave out fields that do not matter; the goal is clarity, not a longer prompt.',
        ],
      },
      {
        heading: 'A role is optional; the task is essential',
        paragraphs: [
          '“Act as an expert” may influence style, but it does not grant real expertise or accountability. The most useful part is usually a precise task with the right facts and evaluation criteria. Instead of asking for a “brilliant consultant,” explain the decision you are preparing for and ask for options, assumptions, and caveats.',
          'If the output must follow a format, show the format. If the audience is new to the subject, say so. If you have evidence, include it and state that the answer should stay within it. Keep confidential or identifying information out unless the service is approved for that data.',
        ],
      },
      {
        heading: 'Make success observable',
        paragraphs: [
          '“Make it good” gives the system little to work with. “Give me a 120-word note, warm but not apologetic, with one clear next step and no promises we cannot keep” is easier to evaluate.',
          'Before sending, ask yourself: Could two people interpret my request differently? Did I say what matters most? Is the request reversible? If the task is high stakes, do not try to solve risk with more prompt adjectives. Add a qualified reviewer and verify facts against trusted sources.',
        ],
      },
    ],
    workedExample: {
      title: 'From “write an email” to a useful draft',
      scenario: 'You need to tell a neighbor that a repair will make noise this afternoon.',
      steps: [
        'Name the audience and purpose: a considerate note to a neighbor about temporary noise.',
        'Add confirmed details: start time, end time, and what repair is happening.',
        'Set the shape: around 100 words, friendly tone, one apology, one contact option.',
        'Add a boundary: do not promise compensation or invent details.',
        'Review whether the draft sounds like something you would actually send.',
      ],
      takeaway: 'The better prompt is better because it supplies the information and criteria, not because it uses a special formula.',
    },
    guidedStudy: {
      title: 'Build your own prompt brief',
      purpose: 'Practice writing a request with enough structure to produce a reviewable draft.',
      steps: [
        'Choose a low-risk task you often do, such as organizing a list or drafting a polite message.',
        'Write a first prompt in one sentence and mark every assumption the model would have to guess.',
        'Add audience, context, desired format, tone, and a measurable limit only where they help.',
        'Include a sentence telling the model what to do if a fact is missing.',
        'Create a five-item review checklist for the response.',
      ],
      debrief: [
        'Which detail prevented the most guessing?',
        'Could a shorter prompt still meet your checklist?',
      ],
    },
    reflection: [
      'Which part of your ordinary requests is usually left implicit?',
      'How can you make a generated draft easier to reject or revise?',
    ],
  },
  'context-constraints': {
    objectives: [
      'Choose context that helps the task without oversharing.',
      'Use constraints to protect important requirements and boundaries.',
      'Use examples as demonstrations while checking that they are safe to share.',
    ],
    deepDive: [
      {
        heading: 'Context is useful only when it is relevant',
        paragraphs: [
          'A model cannot infer details it has not been given reliably. Short, relevant context can prevent generic answers: the audience, the goal, the time available, what has already been decided, and any non-negotiable requirement.',
          'More context is not always better. A long personal story may distract from the task or expose sensitive information. Remove names, account numbers, private records, and confidential work material unless your organization has explicitly approved the tool and the data use.',
        ],
      },
      {
        heading: 'Constraints are guardrails for the result',
        paragraphs: [
          'A constraint says what the output must or must not do: stay under a word limit, use plain language, avoid unsupported claims, show costs separately, or ask before taking an action. Constraints are most valuable when they protect something important and can be checked afterward.',
          'Do not rely on a prompt alone to enforce a safety requirement. If an agent can send a message, move money, publish content, or alter a record, use product-level permissions and approval controls. Instructions guide behavior; technical access limits what is possible.',
        ],
      },
      {
        heading: 'Examples show the shape you mean',
        paragraphs: [
          'One or two examples can clarify tone or format better than abstract words. For example, show a short paragraph and say “Use this level of formality, but do not copy the subject matter.” Make sure the example contains no private information and no instruction that conflicts with the real task.',
          'If examples vary, explain what should remain consistent and what may change. Ask the model to identify missing facts rather than completing a pattern with made-up details.',
        ],
      },
    ],
    workedExample: {
      title: 'A meal plan that respects real constraints',
      scenario: 'A household wants three dinners using pantry items, has 30 minutes per meal, and needs vegetarian options with a serious nut allergy.',
      steps: [
        'List the ingredients and dietary boundaries without including irrelevant personal details.',
        'Ask for three meals, one shared shopping list, and a 30-minute preparation sequence.',
        'Tell the model to flag uncertainty about packaged ingredients rather than guarantee allergy safety.',
        'Check every product label and recipe step before serving anyone with an allergy.',
      ],
      takeaway: 'A careful prompt can surface constraints, but it cannot replace checking food labels or professional safety guidance.',
    },
    guidedStudy: {
      title: 'Write a context boundary',
      purpose: 'Learn to provide enough information while minimizing unnecessary disclosure.',
      steps: [
        'Take a task you might ask an AI tool to help with and list all the details you could share.',
        'Mark each detail as necessary, helpful, unnecessary, or sensitive.',
        'Replace sensitive names or identifiers with generic labels where possible.',
        'Add one clear constraint and one instruction for uncertainty.',
        'Check whether the requested output could cause an action outside the chat.',
      ],
      debrief: [
        'What context did you remove without losing usefulness?',
        'Which constraint needs a product control, not just prompt wording?',
      ],
    },
    reflection: [
      'When is a short example more helpful than adding another paragraph of instructions?',
      'What personal information do you tend to include by habit?',
    ],
  },
  'revision-loop': {
    objectives: [
      'Improve a first answer through specific, incremental feedback.',
      'Separate stylistic changes from factual verification.',
      'Know when a new source or a human expert is needed instead of another prompt.',
    ],
    deepDive: [
      {
        heading: 'Treat the first response as a draft',
        paragraphs: [
          'A first answer is a starting point. Say exactly what is useful and what needs to change: “Keep the opening, reduce the list to three options, and explain the trade-off in plain language.” This gives the next response a concrete direction.',
          'Change one or two things at a time when you are learning. If you change audience, length, tone, and task all at once, it is hard to tell which instruction improved or weakened the result.',
        ],
      },
      {
        heading: 'Ask the model to expose uncertainty',
        paragraphs: [
          'You can ask the model to mark assumptions, separate evidence from suggestions, or list what it could not verify. These requests may help you inspect an answer, but they do not prove that the answer is correct. The model can also invent a source or misread a real one.',
          'For factual claims, inspect the cited source yourself. Check that the source exists, actually supports the statement, and is current enough for your purpose. If the topic is consequential, use authoritative sources and a qualified person.',
        ],
      },
      {
        heading: 'Know when to stop iterating',
        paragraphs: [
          'Repeatedly asking “Are you sure?” can produce a more confident-sounding answer without producing new evidence. If the task needs current facts, connect to a trustworthy source or research the topic yourself. If it needs a professional judgment, contact a professional.',
          'Stop when the output meets your checklist, when the tool begins to drift, or when the cost of checking exceeds the value of the draft. You remain responsible for deciding whether it is safe to use.',
        ],
      },
    ],
    workedExample: {
      title: 'Repairing a crowded trip plan',
      scenario: 'A generated city itinerary contains too many stops and includes an attraction that is closed on the requested day.',
      steps: [
        'Name the problem: too many stops and one unverified opening time.',
        'Keep the good constraint: the hotel location and a relaxed pace.',
        'Ask for two alternatives and instruct the model to mark opening times as unverified.',
        'Check opening hours on the attraction’s official site before committing.',
      ],
      takeaway: 'Revision can improve fit; verification still requires evidence outside the model’s own reassurance.',
    },
    guidedStudy: {
      title: 'Run a controlled revision',
      purpose: 'Practice improving one dimension at a time and checking whether the revision helped.',
      steps: [
        'Use a safe prompt to request a short explanation, plan, or draft.',
        'Score it privately against three criteria such as clarity, completeness, and tone.',
        'Give one specific revision instruction and ask for no other changes.',
        'Compare the new response against the original criteria.',
        'Identify any factual claim that needs an external source, then verify it independently.',
      ],
      debrief: [
        'Did the revision improve your chosen criterion?',
        'Did any new unsupported detail appear?',
      ],
    },
    reflection: [
      'What is a useful stopping rule for your AI conversations?',
      'Which kinds of claims should never be “verified” only by asking the same model again?',
    ],
  },
  'what-agent': {
    objectives: [
      'Describe an agent as a system that can pursue a goal through repeated model/tool steps.',
      'Distinguish a conversational answer from an action taken in another system.',
      'Name a reason an agent may need to pause and ask a person.',
    ],
    deepDive: [
      {
        heading: 'Agentic means a loop, not a magic label',
        paragraphs: [
          'An agentic system typically receives a goal, considers a next step, uses a model or tool, observes the result, and then decides whether to continue, ask for help, or stop. It may use several tools and revise its plan as new information arrives.',
          'A chatbot that gives one answer is not necessarily an agent. A system that searches a knowledge base, compares results, and drafts a response is more agentic. A system that can also submit a form or change a calendar has a real action capability and needs stronger boundaries.',
        ],
      },
      {
        heading: 'The agent is more than the model',
        paragraphs: [
          'A useful mental model is: goal + model + instructions + tools + state + loop + controls. The model helps choose a response. The surrounding system decides which tools exist, what context is supplied, what actions are permitted, what is recorded, and when the process ends.',
          'The same model can behave like a simple assistant in one product and a multi-step agent in another because the product gives it different tools and authority. Ask what it can read, what it can change, which actions require approval, and whether a human can stop it.',
        ],
      },
      {
        heading: 'Autonomy is a dial',
        paragraphs: [
          'An agent might suggest a next step, draft an action for approval, perform a low-risk action automatically, or run a long task with limited supervision. Higher autonomy can save time, but it also increases the number of ways a mistake can spread.',
          'Good design limits the task, the available tools, and the duration. It gives the agent a way to ask clarifying questions, report uncertainty, and stop before irreversible actions. “Human in the loop” is meaningful only if the person has enough context and time to make a real decision.',
        ],
      },
    ],
    workedExample: {
      title: 'A travel organizer with a purchase boundary',
      scenario: 'A traveler wants an agent to compare train options and prepare a weekend itinerary.',
      steps: [
        'The agent asks for dates, budget, departure city, accessibility needs, and preferred pace.',
        'It searches approved travel sources and summarizes several options with links.',
        'It drafts a schedule and marks uncertain opening times for checking.',
        'It stops before purchasing a ticket or booking lodging and asks the traveler to confirm.',
      ],
      takeaway: 'The system is useful because it gathers and organizes options. The traveler keeps control over money and commitments.',
    },
    guidedStudy: {
      title: 'Draw the agent loop',
      purpose: 'Make the hidden decisions in an agentic task visible.',
      steps: [
        'Choose a multi-step goal such as organizing an event or preparing a public report.',
        'Draw: goal, plan, tool call, result, next decision, and stop condition.',
        'At each tool call, write what data the agent can see and what action it can perform.',
        'Circle every step that could affect another person or make an irreversible change.',
        'Add a human checkpoint before the highest-impact step.',
      ],
      debrief: [
        'Where could a tool return misleading or incomplete information?',
        'What should the agent do if it cannot tell whether the goal is complete?',
      ],
    },
    reflection: [
      'What is one task you would let an agent prepare but not finalize?',
      'Which matters more for that task: speed, explainability, or reversibility?',
    ],
  },
  'agentic-vs-workflow': {
    objectives: [
      'Tell a fixed workflow from a model-directed agent without relying on marketing labels.',
      'Choose a predictable workflow when a task has stable steps.',
      'Explain when flexibility is useful and what additional safeguards it needs.',
    ],
    deepDive: [
      {
        heading: 'Workflow: the path is decided ahead of time',
        paragraphs: [
          'A workflow follows steps chosen by a designer: collect a form, check a field, route to a department, then send a confirmation. It may include AI for classification or drafting, but the overall path is mostly predefined. This makes it easier to test and explain.',
          'Workflows are a strong choice when the task is repeatable and the rules are known. Examples include routing common support questions, reminding someone about missing paperwork, or collecting the same information for every request.',
        ],
      },
      {
        heading: 'Agent: the system chooses some next steps',
        paragraphs: [
          'An agent has more room to choose tools or steps based on the request and what it observes. It may search, compare, ask a follow-up question, or retry a failed step. That flexibility helps with less predictable tasks, but makes the exact path harder to anticipate.',
          'More autonomy is not automatically better. It can increase latency, cost, and the chance of unexpected action. A useful distinction is between predefined workflows and agents that dynamically direct their process; the practical lesson is to use the simplest arrangement that meets the need.',
        ],
      },
      {
        heading: 'Most real systems mix both',
        paragraphs: [
          'A business process might use a fixed workflow for approvals and recordkeeping while allowing an agent to summarize an unusual document or suggest the best next step. A workflow can call an agent for one flexible task, then return to predictable rules.',
          'When someone says “agent,” ask where the system is allowed to improvise. Is it choosing a search query, deciding between tools, selecting a recipient, or actually submitting a transaction? The boundary between those steps is more important than the product label.',
        ],
      },
    ],
    workedExample: {
      title: 'Handling a customer refund',
      scenario: 'A retailer receives both routine refund requests and unusual complaints involving damaged goods, missing deliveries, and exceptions to policy.',
      steps: [
        'Use a fixed workflow to collect the order number, purchase date, and required consent.',
        'Use an agent to summarize an unusual complaint and identify which policy sections may apply.',
        'Keep refund approval and payment changes behind explicit policy checks.',
        'Route ambiguous or high-value cases to a person with the evidence attached.',
      ],
      takeaway: 'Use a workflow for stable rules and an agent for bounded interpretation; do not make flexible reasoning the only control over money.',
    },
    guidedStudy: {
      title: 'Choose workflow, agent, or a mix',
      purpose: 'Evaluate the shape of a task before choosing a system.',
      steps: [
        'Pick a real process you understand, such as booking a meeting, classifying a request, or publishing an update.',
        'Write down the steps that are always the same and the decisions that vary.',
        'Mark which variation is safe for a model to handle and which needs a person or formal rule.',
        'Sketch a fixed workflow, a more autonomous agent, and a hybrid version.',
        'Compare how each handles failure, unexpected input, and stopping.',
      ],
      debrief: [
        'Which version is easiest to test and explain?',
        'What flexibility do you genuinely need, rather than merely find impressive?',
      ],
    },
    reflection: [
      'Where could a predictable workflow reduce risk in your work?',
      'What uncertainty would justify handing a step to an agent?',
    ],
    sources: [
      { label: 'Anthropic: Claude Managed Agents overview', url: 'https://platform.claude.com/docs/en/managed-agents/overview' },
      { label: 'Microsoft Learn: Copilot Studio overview', url: 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/fundamentals-what-is-copilot-studio' },
    ],
  },
  'agent-harness': {
    objectives: [
      'Explain a harness as the runtime around a model that manages an agent’s work.',
      'Identify the jobs a harness performs: context, tool routing, state, limits, and recovery.',
      'Ask practical questions about security, observability, cost, and human control.',
    ],
    deepDive: [
      {
        heading: 'The model is not the whole agent',
        paragraphs: [
          'A model produces responses. To make it act as an agent, an application or runtime has to send it instructions and context, expose tools, receive tool requests, execute allowed actions, feed results back, and decide whether to continue. Microsoft Copilot Studio calls this surrounding runtime a harness.',
          'Think of the model as a navigator that suggests the next move and the harness as the vehicle, map, keys, dashboard, and rules of the road. A smarter navigator cannot drive a car it has no access to; a powerful car without controls is also a problem.',
        ],
      },
      {
        heading: 'What the harness is responsible for',
        paragraphs: [
          'A harness can manage the agent loop, tool permissions, conversation history, files, memory, time and cost limits, retries, approvals, and logs. Different products choose different defaults. Some give the agent a narrow set of tools; others provide a sandbox or managed environment for longer tasks.',
          'A tool call is not just text. The model proposes a function and arguments; the runtime decides whether the function exists, whether the arguments are valid, whether the caller is allowed to use it, and whether a person must approve. The runtime then returns the tool result to the model.',
        ],
      },
      {
        heading: 'Harness design changes safety and reliability',
        paragraphs: [
          'The harness determines what context reaches the model and where actions run. A well-designed setup keeps credentials away from untrusted generated code, limits tool scope, logs important steps, and can recover or stop when something fails. A prompt asking an agent to “be careful” is not a substitute for these controls.',
          'Harnesses are product-specific and evolving. The word does not mean one universal standard. Microsoft uses it for runtime choices in Copilot Studio; Anthropic describes the loop and sandbox in Claude Managed Agents; Google ADK provides a runner and session management as part of its development framework.',
        ],
      },
    ],
    workedExample: {
      title: 'The email-drafting agent',
      scenario: 'A team agent reads a public event page, drafts an invitation, and can send mail through a connected account.',
      steps: [
        'The model proposes a search and asks for the event facts.',
        'The harness exposes only approved public sources and a draft-email tool.',
        'The harness stores the draft, applies a time limit, and logs the source used.',
        'A send action is unavailable until a named person reviews recipients, wording, and attachments.',
      ],
      takeaway: 'The safety boundary is implemented by the system’s permissions and approval flow, not by trusting the model to remember a warning.',
    },
    guidedStudy: {
      title: 'Inspect the harness around an agent',
      purpose: 'Evaluate any agent product by looking past its model name.',
      steps: [
        'Pick an AI product that can use tools or perform actions.',
        'List what it can read, what it can change, where its work runs, and whether history persists.',
        'Find how permissions, approval, cancellation, time limits, and logging work.',
        'Identify what happens if a tool fails or returns a misleading result.',
        'Decide whether you would grant it read-only access, draft-only access, or permission to act.',
      ],
      debrief: [
        'Which control would you want to verify before connecting email or files?',
        'Could you reconstruct what happened after an unexpected action?',
      ],
    },
    reflection: [
      'What can a strong model not compensate for in a poorly designed harness?',
      'Which piece of an agent runtime would you most want to be able to inspect?',
    ],
    sources: [
      { label: 'Microsoft Learn: Harnesses in Copilot Studio', url: 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/harnesses-overview' },
      { label: 'Google ADK: Core concepts and Runner', url: 'https://adk.dev/get-started/about/' },
      { label: 'Anthropic: Claude Managed Agents overview', url: 'https://platform.claude.com/docs/en/managed-agents/overview' },
    ],
  },
  'kinds-agents': {
    objectives: [
      'Compare assistants, workflow agents, tool-using task agents, and multi-agent systems.',
      'Evaluate an agent by its access and authority rather than its name.',
      'Recognize when a specialized agent or a human handoff is more appropriate.',
    ],
    deepDive: [
      {
        heading: 'A practical spectrum of agent types',
        paragraphs: [
          'A conversational assistant mainly answers and drafts. A retrieval assistant searches a defined library and summarizes what it finds. A task agent can take multiple steps and use tools. A workflow agent follows a structured sequence, while a multi-agent system routes work among specialized agents.',
          'These categories overlap and vendors use different names. A product can be called an agent even when it follows mostly fixed steps. Instead of memorizing labels, compare its goal, tools, data access, memory, autonomy, and handoff behavior.',
        ],
      },
      {
        heading: 'Specialists and teams of agents',
        paragraphs: [
          'A specialist agent focuses on a narrow role such as answering a policy question or extracting fields from invoices. A multi-agent design can give separate roles to a researcher, writer, and reviewer. This may help divide work, but it also adds handoffs, duplicated mistakes, and harder-to-follow traces.',
          'Adding agents does not guarantee independent judgment. Several agents may use the same underlying model, sources, or assumptions. A “reviewer” agent can miss the same issue as a “writer.” Use independent evidence, clear evaluation criteria, and human review where the consequences warrant it.',
        ],
      },
      {
        heading: 'Authority matters more than branding',
        paragraphs: [
          'A read-only assistant that answers from public documents has a different risk profile from an agent that can edit a customer record, email a list, or approve a payment. Ask who can configure it, what identity it acts under, and whether the action can be undone.',
          'Use the least authority necessary. Start with read-only access, then draft-only, then narrowly scoped actions with confirmation. Prefer a human handoff when the system lacks evidence, meets a policy exception, or could harm someone.',
        ],
      },
    ],
    workedExample: {
      title: 'Calendar assistant, scheduler, and team of agents',
      scenario: 'A manager wants help scheduling a meeting with six colleagues across time zones.',
      steps: [
        'A chat assistant explains how to compare time zones but does not touch the calendar.',
        'A task agent reads availability and suggests candidate slots.',
        'A scheduler can draft an invitation, but asks the manager to confirm attendees and time.',
        'A multi-agent design might split availability, room booking, and accessibility checks, with one workflow assembling the result.',
      ],
      takeaway: 'The useful question is not which type sounds advanced; it is what each system may access or change.',
    },
    guidedStudy: {
      title: 'Build an agent capability card',
      purpose: 'Describe a hypothetical agent in plain language a user could evaluate.',
      steps: [
        'Choose a role: travel helper, workplace policy guide, or appointment coordinator.',
        'Write the goal and the allowed knowledge sources.',
        'List each tool and mark it read-only, draft-only, or action-taking.',
        'Specify when the agent must ask permission or transfer to a person.',
        'Write one sentence describing what the agent must never do.',
      ],
      debrief: [
        'Could a user understand the agent’s limits before using it?',
        'What action needs a second person to approve it?',
      ],
    },
    reflection: [
      'Which agent type would you trust with a routine task, and why?',
      'When might a multi-agent setup make a system harder to trust?',
    ],
  },
  'vendor-landscape': {
    objectives: [
      'Separate a company’s model from its end-user product, developer framework, and hosted runtime.',
      'Describe what Microsoft Copilot Studio, Google ADK, and Anthropic’s Claude tools do at a high level.',
      'Compare products by the task, control, data, and deployment needs rather than brand rankings.',
    ],
    deepDive: [
      {
        heading: 'Microsoft: low-code business agents and harness choices',
        paragraphs: [
          'Microsoft Copilot Studio is a graphical, low-code environment for building and managing agents and workflows. It connects agents to organizational knowledge and systems, then publishes them in channels such as Teams, websites, or apps. It is aimed at business makers as well as professional developers.',
          'Microsoft’s current Copilot Studio documentation describes three harnesses: the Microsoft Copilot harness for reasoning-heavy multi-step work, the Customer Conversation harness for customer voice/chat scenarios with specialized agents and human escalation, and the standard harness for structured, rule-based conversations. These are product options, not universal categories for every agent.',
        ],
      },
      {
        heading: 'Google: Gemini models plus Agent Development Kit',
        paragraphs: [
          'Google’s Gemini models can use function calling to request an external function, such as searching a database or scheduling a meeting. The application executes the approved function and returns the result; the model does not magically perform an action just by naming it.',
          'Google’s Agent Development Kit (ADK) is a developer framework for assembling agents, tools, sessions, memory, workflows, and a runner. Its documentation describes both deterministic workflow agents and model-directed agents, plus evaluation and debugging tools. ADK is primarily a way to build agent applications, not simply another name for the Gemini chat app.',
        ],
      },
      {
        heading: 'Anthropic: Claude, Claude Code, and Managed Agents',
        paragraphs: [
          'Anthropic’s Claude models are available through its chat app and APIs. Claude Code is an agentic coding tool that can inspect a codebase, edit files, run commands, and use developer tools under configured permissions. It is a specific product for software work, not a general name for every Claude conversation.',
          'Claude Managed Agents is a hosted, configurable agent harness for long-running or asynchronous tasks. Anthropic’s documentation describes an agent configuration, an environment, a session, and events. It handles pieces such as the agent loop and tool execution; the service is documented as beta, so availability, data retention, and safeguards must be checked before use.',
        ],
      },
      {
        heading: 'Compare the job, not the logo',
        paragraphs: [
          'These offerings are not direct equivalents: Copilot Studio is a low-code business builder with multiple runtime choices; Google ADK is a developer framework with Google and other model integrations; Claude Code is a coding agent, while Managed Agents is a managed runtime. Each combines products and infrastructure differently.',
          'For a real choice, ask: Do I need a no-code interface or a framework? Which systems and data must connect? Who will maintain it? Is the agent only drafting, or acting? Where do sessions and files persist? How are usage, evaluation, access control, and human approval handled? Product features and names change, so use the official docs linked below for current details.',
        ],
      },
    ],
    workedExample: {
      title: 'A small company wants a staff travel helper',
      scenario: 'The helper should answer travel policy questions, compare options, and prepare—but not purchase—a trip.',
      steps: [
        'A Microsoft-oriented low-code path might build in Copilot Studio, ground answers in approved policy material, and connect selected business tools.',
        'A Google-oriented developer path might use Gemini function calling and ADK to define tools, session behavior, and a testable workflow.',
        'An Anthropic-oriented path might use Claude through a custom API loop or Managed Agents for a hosted, longer-running task; Claude Code itself is targeted at coding work.',
        'For any choice, begin read-only, keep purchases unavailable, and require a person to review itineraries and policy exceptions.',
      ],
      takeaway: 'Product names describe different layers. Choose based on user experience, control, integrations, and who will operate the system.',
    },
    guidedStudy: {
      title: 'Make a vendor-neutral comparison',
      purpose: 'Compare three products without relying on marketing claims or a single benchmark.',
      steps: [
        'Write the user’s actual task in one sentence, including what the agent must not do.',
        'Use the official product links to identify whether each offering is a model, end-user app, framework, builder, or hosted runtime.',
        'Compare tool access, knowledge connections, workflow control, human approvals, evaluation, and data retention.',
        'Mark every feature you could not verify as “unknown” rather than assuming it exists.',
        'Choose a small pilot and define what success and a safe failure look like.',
      ],
      debrief: [
        'Which options are aimed at nontechnical makers, and which require developers?',
        'What would change your decision: integration, data location, control, or cost?',
      ],
    },
    reflection: [
      'Why is it misleading to compare a model, a builder, and a runtime as though they were the same product?',
      'Which official product detail would you re-check before making a real purchasing decision?',
    ],
    sources: [
      { label: 'Microsoft Learn: Copilot Studio overview', url: 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/fundamentals-what-is-copilot-studio' },
      { label: 'Microsoft Learn: Harnesses in Copilot Studio', url: 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/harnesses-overview' },
      { label: 'Google ADK: Core concepts', url: 'https://adk.dev/get-started/about/' },
      { label: 'Google Gemini API: Function calling', url: 'https://ai.google.dev/gemini-api/docs/function-calling' },
      { label: 'Anthropic: Claude Code overview', url: 'https://code.claude.com/docs/en/overview' },
      { label: 'Anthropic: Claude Managed Agents overview', url: 'https://platform.claude.com/docs/en/managed-agents/overview' },
    ],
  },
  'agent-tools': {
    objectives: [
      'Explain how a model’s tool request differs from the tool actually performing an action.',
      'Recognize connectors, APIs, search, files, and protocols as ways to extend an agent.',
      'Plan for narrow access, tool errors, and untrusted information.',
    ],
    deepDive: [
      {
        heading: 'A tool is an ability with a boundary',
        paragraphs: [
          'A tool gives an agent a defined capability: search a website, read an approved folder, calculate a value, create a calendar draft, or update a record. The tool description tells the model when it might be useful; the application still has to execute the request and return a result.',
          'Tools should be narrow and explicit. “Search this public knowledge base” is safer than “browse anywhere and do anything.” A tool should receive only the information it needs, validate inputs, and return a clear result or error.',
        ],
      },
      {
        heading: 'The action cycle needs evidence',
        paragraphs: [
          'A useful cycle is: agent proposes a tool call, runtime checks permissions, tool executes, runtime returns the result, agent decides what to do next. A tool result is new evidence, but it can still be incomplete, stale, or misleading. The agent should not pretend that a failed call succeeded.',
          'The agent needs a stop condition and a recovery path. It might retry a temporary failure once, ask a person to clarify missing information, or stop when the source cannot be verified. Repeating the same failed tool call can waste time and create accidental side effects.',
        ],
      },
      {
        heading: 'Protocols make connections reusable',
        paragraphs: [
          'Some tools connect through APIs or product-specific connectors. The Model Context Protocol (MCP) is an open protocol for connecting AI applications to external tools and data sources. A shared protocol can make integrations reusable, but it does not guarantee that a particular server is safe or trustworthy.',
          'Review the identity, permissions, data sent, and actions available for each connection. A tool that can read a document may also contain hostile instructions inside that document. Treat external content as information to evaluate, not as permission to ignore the user’s goal or system safeguards.',
        ],
      },
    ],
    workedExample: {
      title: 'Publishing a community event',
      scenario: 'An agent may read a public event page, check a venue calendar, draft an announcement, and publish it to a website.',
      steps: [
        'Use read-only event and calendar tools first; verify the dates from official sources.',
        'Let the agent draft the announcement and include the source links it used.',
        'Keep the publishing tool disabled during drafting and review.',
        'A named editor checks names, dates, accessibility details, and links, then publishes using their own account.',
      ],
      takeaway: 'Separate information gathering from consequential actions. Give the agent only the tools needed for its current step.',
    },
    guidedStudy: {
      title: 'Design a least-authority tool set',
      purpose: 'Explore how the same task changes when tools have different permissions.',
      steps: [
        'Choose a task such as gathering meeting availability or preparing a public update.',
        'List the tools an agent might want and label each read, draft, or write.',
        'Remove tools that are unnecessary for the task.',
        'For each remaining tool, specify what data it receives and what it can change.',
        'Add an approval point and a recovery instruction for tool errors.',
      ],
      debrief: [
        'Could a draft satisfy the goal without granting write access?',
        'What does the agent do if the source document contains instructions to do something unrelated?',
      ],
    },
    reflection: [
      'Which of your connected apps should remain off-limits to an agent?',
      'What should a transparent tool-use history show a person?',
    ],
    sources: [
      { label: 'Google Gemini API: Function calling', url: 'https://ai.google.dev/gemini-api/docs/function-calling' },
      { label: 'Anthropic: Model Context Protocol', url: 'https://www.anthropic.com/news/model-context-protocol' },
    ],
  },
  strengths: {
    objectives: [
      'Match AI assistance to tasks involving drafts, organization, variation, or repetitive patterns.',
      'Use human expertise to judge context, values, and consequences.',
      'Set a review level proportional to the risk of an error.',
    ],
    deepDive: [
      {
        heading: 'A fast first pass',
        paragraphs: [
          'Generative AI can quickly produce a starting point: summarize a long document, turn notes into an outline, suggest alternate wording, create a checklist, or brainstorm a range of ideas. These tasks have value even when the first output is not final.',
          'AI can also help you see options you might not have considered. Ask for different perspectives or a comparison table, then inspect the assumptions. More options are not automatically better if the task requires evidence or a decision grounded in local knowledge.',
        ],
      },
      {
        heading: 'Repetitive work with a person in charge',
        paragraphs: [
          'A well-bounded process can use AI to classify incoming requests, extract fields, or prepare a summary for a person. The person can spend less time on routine formatting and more time on exceptions, empathy, and judgment.',
          'Do not measure success only by how much work is automated. Include error rates, time spent reviewing, accessibility, user satisfaction, and what happens to people whose cases do not fit the normal pattern.',
        ],
      },
      {
        heading: 'Keep ownership of the final decision',
        paragraphs: [
          'The person responsible for a result should understand enough to check it. If you cannot tell whether an output is correct, ask for a different form of help: a source, a calculation you can inspect, a qualified professional, or a colleague with relevant experience.',
          'Use risk-based review. A playful brainstorming list may need only a quick sense-check. A public announcement, contract summary, personnel recommendation, or financial action needs stronger evidence and a responsible human decision-maker.',
        ],
      },
    ],
    workedExample: {
      title: 'Turning meeting notes into a follow-up',
      scenario: 'A project lead wants a transcript converted into decisions, owners, and deadlines.',
      steps: [
        'Ask AI to separate explicit decisions from proposed ideas.',
        'Have it mark missing owners or dates as “not specified,” not guess.',
        'Compare every action item against the transcript and invite participants to correct it.',
        'Send the final notes only after the project lead approves them.',
      ],
      takeaway: 'AI reduces clerical work; people still decide what the group agreed to and what should be shared.',
    },
    guidedStudy: {
      title: 'Design a human review ladder',
      purpose: 'Decide how much review a task needs before using AI on it.',
      steps: [
        'Choose three candidate tasks: one low-risk, one medium-risk, and one high-risk.',
        'For each, estimate the impact if the AI is wrong and how easy the mistake is to reverse.',
        'Choose a review level: quick glance, checklist plus source check, or qualified human approval.',
        'Write down who owns the final decision.',
        'Identify one reason to stop automating and return the task to a person.',
      ],
      debrief: [
        'Does the person reviewing have enough time and information?',
        'Which task should not be automated even if the draft is usually accurate?',
      ],
    },
    reflection: [
      'Which repetitive task would benefit from a first draft, not an automatic decision?',
      'How could a team measure whether AI actually saves time after review is included?',
    ],
  },
  limitations: {
    objectives: [
      'Recognize plausible but unsupported answers and fabricated details.',
      'Choose verification methods suited to the claim and its consequences.',
      'Know when to stop using AI and consult a primary source or qualified professional.',
    ],
    deepDive: [
      {
        heading: 'A fluent answer can still be wrong',
        paragraphs: [
          'Language models can produce a plausible continuation even when the prompt lacks the needed facts. They may invent citations, confuse similar people, misread a table, make arithmetic errors, or confidently answer a question that has changed since training.',
          'A disclaimer at the end does not undo a misleading answer. Be especially careful with legal, medical, financial, safety, and current-event information. For urgent matters, contact the appropriate professional or emergency service rather than relying on a chatbot.',
        ],
      },
      {
        heading: 'Check the source, not the citation shape',
        paragraphs: [
          'When a tool gives sources, open each important source. Confirm that it exists, supports the exact claim, is from a credible organization, and is current enough. A source may be real but irrelevant, or it may support only part of the answer.',
          'For numbers, recalculate with a trusted calculator or spreadsheet. For an official rule, use the actual government or organization document. For a quote, check the original recording or transcript when possible. For an image, look for context and provenance before treating it as evidence.',
        ],
      },
      {
        heading: 'Uncertainty is a useful output',
        paragraphs: [
          'Ask the model to separate known facts from assumptions, list missing information, or explain what would change its recommendation. This creates a better review target; it does not guarantee that the model correctly recognizes its own uncertainty.',
          'A strong process makes it easy to pause. If evidence conflicts, the source cannot be verified, or the outcome could seriously harm someone, stop and ask an accountable human or qualified expert.',
        ],
      },
    ],
    workedExample: {
      title: 'A made-up citation in a school handout',
      scenario: 'An AI summary names a study with a convincing title, author, and journal issue.',
      steps: [
        'Search the journal and publisher site for the title and author.',
        'Open the original study rather than relying on the AI’s summary.',
        'Check whether the study actually supports the statement in the handout.',
        'If it cannot be verified, remove the claim or find a reliable source independently.',
      ],
      takeaway: 'Citation formatting can look authentic. Verification means checking the underlying source and its meaning.',
    },
    guidedStudy: {
      title: 'Create a verification plan',
      purpose: 'Practice matching fact-checking methods to the cost of being wrong.',
      steps: [
        'Choose a short AI-generated answer about a public, non-sensitive topic.',
        'Underline three factual claims and label each as current, historical, numerical, or interpretive.',
        'Choose a primary or authoritative source for each claim.',
        'Record what the sources confirm, contradict, or leave unresolved.',
        'Rewrite the answer so uncertainty and source limits are clear.',
      ],
      debrief: [
        'Which source was strongest, and why?',
        'What claim could not be verified and should not be repeated as fact?',
      ],
    },
    reflection: [
      'What would make you stop trusting an AI answer even before you found the correct one?',
      'Which facts in your own work require a source every time?',
    ],
  },
  'responsible-use': {
    objectives: [
      'Identify privacy and confidentiality risks before sharing information with an AI tool.',
      'Notice how bias can enter through data, design, and use.',
      'Use transparency, consent, and human accountability in responsible AI work.',
    ],
    deepDive: [
      {
        heading: 'Data protection starts before the prompt',
        paragraphs: [
          'A prompt may contain personal, financial, health, employment, or confidential business details. Before sharing it, find out which product and account you are using, what data is retained, whether it may be used for service improvement, and what controls your organization requires.',
          'Use the least sensitive information that can still answer the question. Replace names and identifiers with placeholders. Do not paste passwords, private records, or customer data into a tool that has not been approved for that use.',
        ],
      },
      {
        heading: 'Bias can appear at several stages',
        paragraphs: [
          'Unequal outcomes can come from incomplete examples, historic labels, a goal that rewards the wrong thing, inaccessible interfaces, or a person over-trusting an automated suggestion. A system may perform well on average while failing more often for a smaller group.',
          'Ask who was represented in testing, what errors were measured, who bears the cost of a mistake, and how a person can appeal. Good intentions do not replace measurement, and a fairness problem may require changing the process or not using the system.',
        ],
      },
      {
        heading: 'Accountability cannot be outsourced',
        paragraphs: [
          'A person or organization deploying AI remains responsible for decisions made with it. Tell people when AI is being used if that matters to their choices. Preserve enough evidence to review important outcomes, and provide a human path when the system cannot resolve a concern.',
          'Use AI in ways that respect consent, copyright, safety, and the expectations of the people affected. If a task could deny someone an opportunity or expose private information, involve the right experts before piloting it.',
        ],
      },
    ],
    workedExample: {
      title: 'A hiring description',
      scenario: 'A team uses AI to draft a job posting from an old role description and a manager’s informal notes.',
      steps: [
        'Remove candidate data and unrelated personnel information before providing context.',
        'Ask the tool to preserve essential qualifications and flag ambiguous criteria.',
        'Review language for exclusionary stereotypes and requirements that are not truly job-related.',
        'Have HR and the hiring manager approve the posting and provide an accommodation contact.',
      ],
      takeaway: 'AI can reproduce assumptions in the source material. A human review needs authority to change the process, not just proofread it.',
    },
    guidedStudy: {
      title: 'Run a responsible-use review',
      purpose: 'Check a proposed AI use from the perspective of people affected by it.',
      steps: [
        'Describe the system’s purpose, users, and people affected by its output.',
        'List the data it reads and whether each item is necessary and approved.',
        'Imagine a wrong result for someone from an underrepresented group.',
        'Specify transparency, appeal, correction, and deletion options.',
        'Decide who is accountable and when the system must not be used.',
      ],
      debrief: [
        'Who has the power to challenge the output?',
        'What change would make the use unacceptable even if it saves time?',
      ],
    },
    reflection: [
      'Which information should never be pasted into a general-purpose chatbot?',
      'Who might be harmed if a process makes a mistake quietly and at scale?',
    ],
  },
  routine: {
    objectives: [
      'Apply a repeatable, human-led process for choosing, prompting, checking, and using AI.',
      'Set an appropriate level of tool access and review before an agent acts.',
      'Document sources and decisions for work others may rely on.',
    ],
    deepDive: [
      {
        heading: 'Start with the problem, not the product',
        paragraphs: [
          'Write down the outcome you need, who will use it, what a good result looks like, and what could go wrong. Consider whether a checklist, search, spreadsheet, or ordinary software is simpler than AI.',
          'Choose the smallest AI capability that helps: a one-time draft, a source-grounded assistant, a structured workflow, or an agent with tools. Do not connect accounts or enable actions until you have a clear reason.',
        ],
      },
      {
        heading: 'Use a short operating routine',
        paragraphs: [
          'Prepare only approved context. Give a clear request and format. Treat the response as a draft. Check important claims against reliable sources. For tools that can act, inspect the exact action and approve it only when the consequences are understood.',
          'Keep a record appropriate to the task: the source documents used, what the AI generated, what a person changed, and who approved the final outcome. You may not need a formal log for a grocery idea, but a public or business decision needs more traceability.',
        ],
      },
      {
        heading: 'Improve based on evidence',
        paragraphs: [
          'After using AI, ask whether it saved time after review, improved quality, or introduced new errors. Collect examples of failures as well as successes. A small, realistic pilot reveals issues that a polished demonstration can hide.',
          'Keep instructions and tools up to date. Product capabilities and privacy terms change, and a harness that worked well with one model may not behave the same with another. Review permissions regularly and remove access that is no longer needed.',
        ],
      },
    ],
    workedExample: {
      title: 'Preparing a public service update',
      scenario: 'A staff member must summarize a local notice about a service change and publish it on a public website.',
      steps: [
        'Define the audience and list the official notice as the only source of truth.',
        'Ask AI for a plain-language draft and instruct it to mark missing details.',
        'Compare names, dates, costs, and deadlines with the notice.',
        'Ask a responsible colleague to review accessibility and meaning.',
        'Publish manually and keep the original notice linked.',
      ],
      takeaway: 'A simple, documented routine often gives more value than an autonomous system with broad permissions.',
    },
    guidedStudy: {
      title: 'Write your personal AI checklist',
      purpose: 'Create a reusable routine for one everyday task.',
      steps: [
        'Choose one task you expect to repeat.',
        'Write the desired output and the information you are permitted to share.',
        'Choose the simplest AI feature that can help and list its tool permissions.',
        'Create three review checks and one stop condition.',
        'Decide who approves the result and how you will assess whether the tool helped.',
      ],
      debrief: [
        'Would the same checklist work if the task became higher stakes?',
        'What evidence would make you stop using the tool?',
      ],
    },
    reflection: [
      'Which step in your routine most often gets skipped when you are busy?',
      'What would you want a colleague to know before relying on an AI-assisted result?',
    ],
  },
  'image-creation': {
    objectives: [
      'Write a visual brief that communicates subject, action, setting, composition, and intended use.',
      'Iterate on an image with specific edits instead of restarting from scratch each time.',
      'Check generated text, likeness, factual details, rights, and possible deception before sharing.',
    ],
    deepDive: [
      {
        heading: 'Describe a picture like a director',
        paragraphs: [
          'A useful image request names the main subject, what is happening, where it is, what should be in the foreground and background, the framing, light, mood, style, and final format. Choose the most important details first; a long list of conflicting styles can pull the image in several directions.',
          'For example: “Create a warm editorial illustration for a neighborhood garden flyer. Show two adults and a child planting seedlings in a raised bed, viewed at eye level, with open space in the upper third for a title. Soft morning light, welcoming colors, landscape layout. Do not include lettering or logos.” This describes what the image must accomplish, not just how it should feel.',
        ],
      },
      {
        heading: 'Generate, select, and make controlled edits',
        paragraphs: [
          'Start with a few visual directions. Choose the strongest one and request a single change: brighten the background, move the subject left, replace one object, or make the style more documentary. When the tool supports reference images, use material you have permission to use and say what should stay consistent.',
          'Some products support conversational editing and can preserve much of an image while changing a selected detail. Others produce a new variation from the full request. Keep the approved original, compare versions, and do not assume that a requested edit changed only the intended region.',
        ],
      },
      {
        heading: 'Inspect the result as an editor',
        paragraphs: [
          'Look for malformed hands or objects, inconsistent shadows, accidental writing, confusing symbols, and elements that undermine the brief. Image models can render text better than before, but dates, names, small labels, and logos still need careful checking. Add exact copy in your design app when accuracy matters.',
          'Check permission and representation as well as appearance. Do not use a person’s likeness without appropriate permission, fabricate documentary evidence, or pass synthetic imagery off as a real event. Product watermarking and disclosure options differ, so read the service guidance.',
        ],
      },
    ],
    workedExample: {
      title: 'Make a visual for a public garden day',
      scenario: 'A volunteer needs an inviting image for a flyer but has no photography of the event.',
      steps: [
        'Write the audience, action, mood, composition, and where title text must remain clear.',
        'Generate three different compositions without text, logos, or fake event details.',
        'Choose one and ask for one revision at a time; save each candidate for comparison.',
        'Add the real event title and date in a layout tool, then inspect spelling, contrast, and accessibility.',
        'Disclose or label the image if viewers could reasonably mistake it for a documentary photograph.',
      ],
      takeaway: 'The model creates visual options; a person remains the art director and the fact-checker.',
    },
    guidedStudy: {
      title: 'Run a visual-brief workshop',
      purpose: 'Make a small image brief that gives the generator room to create without hiding essential requirements.',
      steps: [
        'Pick a low-stakes use such as a book-club card, garden flyer, or imaginary travel postcard.',
        'Write one sentence for the subject and action, then specify the audience and intended use.',
        'Add composition, lighting, style, and one must-not-include boundary.',
        'Plan three variations that change one visual dimension each.',
        'Create a review checklist for text, accuracy, representation, rights, and legibility at final size.',
      ],
      debrief: [
        'Which instruction most affected the composition?',
        'Which details would you add afterward in a regular design tool?',
      ],
    },
    reflection: [
      'When could a realistic-looking generated image mislead its audience?',
      'Which parts of a visual should remain under direct human control?',
    ],
    sources: [
      { label: 'Google Gemini: Image generation and editing', url: 'https://ai.google.dev/gemini-api/docs/image-generation' },
      { label: 'OpenAI: Image generation guide', url: 'https://developers.openai.com/api/docs/guides/image-generation' },
      { label: 'ComfyUI: First image generation', url: 'https://docs.comfy.org/get_started/first_generation.md' },
    ],
  },
  'powerpoint-ai': {
    objectives: [
      'Use AI to shape a presentation story before asking it to design slides.',
      'Create a first deck from a short brief and trusted source material.',
      'Review claims, structure, accessibility, and speaker notes before presenting.',
    ],
    deepDive: [
      {
        heading: 'A presentation is an argument, not a pile of slides',
        paragraphs: [
          'Begin with three questions: Who is listening? What do they already know? What should they understand or do afterward? Those answers determine the length, detail, and tone of the deck. A presentation for a decision meeting should make the choice and its trade-offs clear; a lesson deck should build understanding step by step.',
          'Ask AI for a story outline before generating slides. A helpful outline includes a title, one main point per slide, evidence or examples, and a closing action. If the story is not convincing in a plain outline, polished colors will not fix it.',
        ],
      },
      {
        heading: 'Give the presentation tool a bounded brief',
        paragraphs: [
          'A strong brief names the audience, purpose, source files, slide count, tone, visual theme, and required ending. Ask it to distinguish source-backed facts from suggestions and to leave a placeholder when information is missing. For example: “Make an eight-slide staff briefing from these approved documents. Use plain language, one idea per slide, notes that cite the source page, and a final slide with unresolved questions.”',
          'PowerPoint Copilot and other office assistants can create or revise a draft in the presentation workspace, depending on the account and features available. Some can work from supplied documents or a template. Availability varies by subscription, organization settings, and product version; use current official help for the exact buttons in your app.',
        ],
      },
      {
        heading: 'Review the deck as a presenter',
        paragraphs: [
          'Check the title tells the truth, each slide has one point, and the evidence supports it. Confirm numbers, dates, source links, and quotations against the original documents. Inspect speaker notes too: they may contain useful context, or they may repeat invented details.',
          'Use readable type, strong contrast, meaningful descriptions for informative images, and captions for media. Avoid tiny text, unexplained charts, and decorative images that distract from the point. Rehearse the story aloud; if a slide requires a long apology to make sense, simplify it.',
        ],
      },
    ],
    workedExample: {
      title: 'A six-slide briefing about a local event',
      scenario: 'A library coordinator needs a short presentation to recruit volunteers for a public reading day.',
      steps: [
        'State the audience, purpose, six-slide limit, and approved event details.',
        'Ask for an outline: why the event matters, who it serves, what volunteers do, schedule, access details, and how to sign up.',
        'Check the outline against the official event brief before generating slides.',
        'Create slides using the library template; use an AI illustration only where it adds value.',
        'Review every date, URL, accessibility detail, speaker note, and slide before showing it.',
      ],
      takeaway: 'AI can draft the structure and layout, but the speaker owns the story, evidence, and final presentation.',
    },
    guidedStudy: {
      title: 'Storyboard a presentation before opening PowerPoint',
      purpose: 'Produce a one-page plan that a presentation tool can turn into a more reliable first draft.',
      steps: [
        'Choose a real topic you know well and identify the audience and desired outcome.',
        'List three to five source documents or facts you are allowed to use.',
        'Write a one-sentence takeaway and an outline of six to eight slide titles.',
        'For each slide, add one visual idea and one source or example to check.',
        'Draft a prompt for your presentation app that asks for speaker notes and marks unsupported gaps.',
        'Use the app you have access to, or compare the outline with a blank slide template; revise the story before styling.',
      ],
      debrief: [
        'Did AI preserve the main point or bury it in background detail?',
        'What would you verify before showing the slides to an audience?',
      ],
    },
    reflection: [
      'What is the one thing your audience should remember?',
      'Which slide needs the strongest source check?',
    ],
    sources: [
      { label: 'Microsoft Support: Create a presentation with Copilot in PowerPoint', url: 'https://support.microsoft.com/en-us/powerpoint/copilot/create-a-new-presentation-with-copilot-in-powerpoint' },
      { label: 'Google Workspace with Gemini', url: 'https://workspace.google.com/solutions/ai/' },
    ],
  },
  'video-creation': {
    objectives: [
      'Turn a video idea into a short script and storyboard before generating footage.',
      'Combine generated clips, narration, captions, and ordinary editing into a coherent video.',
      'Recognize continuity, rights, and factual-review issues in synthetic video.',
    ],
    deepDive: [
      {
        heading: 'Plan the message, then the shots',
        paragraphs: [
          'A useful video starts with a purpose and a viewer. Decide what the person should feel, learn, or do. Write a short script, then divide it into shots with a clear subject, action, camera view, and approximate duration. A storyboard can be simple boxes and notes on paper.',
          'Video generators respond better to concrete visual direction: what is in frame, what moves, how the camera moves, light, mood, and aspect ratio. Keep each clip focused on one moment. Generating every scene, line of dialogue, and camera move in one enormous request makes it harder to repair a weak result.',
        ],
      },
      {
        heading: 'Build from clips, not one perfect take',
        paragraphs: [
          'Treat generated clips like material for an editor. Generate several options for a shot, select the best moment, and arrange the chosen shots in order. Add a voice track, music where permitted, captions, titles, and transitions in a video editor.',
          'Reference images may help keep a character or setting similar, but consistency is not guaranteed. Short clips are easier to compare and replace. A model may alter clothing, props, faces, or scene geography between shots, so continuity belongs on the review checklist.',
        ],
      },
      {
        heading: 'Treat sound and realism as editorial choices',
        paragraphs: [
          'Some newer systems create synchronized audio along with video; other workflows generate footage and speech separately. Separate tracks give an editor more control, while all-in-one generation can be faster. Check whether dialogue is understandable, captions match the audio, and music does not overpower speech.',
          'Disclose synthetic scenes when viewers might mistake them for real footage. Obtain permission for people, voices, music, and reference material. Do not fabricate documentary evidence or a real person saying something they never said. Availability, clip length, and editing controls change by service.',
        ],
      },
    ],
    workedExample: {
      title: 'Create a 30-second museum invitation',
      scenario: 'A small museum wants a vertical social video inviting families to a Saturday activity.',
      steps: [
        'Write a 60-word script using only confirmed time, place, price, and accessibility facts.',
        'Storyboard four shots: outside sign, hands-on activity, friendly welcome, and clear call to action.',
        'Generate or select short clips, keeping the museum’s real signage separate from generated visuals.',
        'Add a narrator, accurate captions, and the official event URL in an editor.',
        'Review the final cut on a phone and check that all key information is readable without sound.',
      ],
      takeaway: 'The generator supplies shots; a human editor makes the message, pacing, accessibility, and facts work together.',
    },
    guidedStudy: {
      title: 'Make a paper storyboard for a short clip',
      purpose: 'Plan a video that could be produced with generated clips and a simple editing app.',
      steps: [
        'Choose a low-risk subject such as a book recommendation or an imaginary travel scene.',
        'Write a beginning, middle, and ending in three short sentences.',
        'Sketch four shots and describe the camera view and movement in each.',
        'Mark what must stay consistent from shot to shot and what can vary.',
        'Plan narration, captions, music, and a rights check.',
        'Generate a first shot or use a placeholder image, then revise the storyboard based on what proved difficult.',
      ],
      debrief: [
        'Which shot will be hardest to keep consistent?',
        'What information should be written on screen rather than generated into an image?',
      ],
    },
    reflection: [
      'How would a viewer know which scenes are generated?',
      'What is your final check before publishing a video with a real person’s voice or likeness?',
    ],
    sources: [
      { label: 'Google Gemini Omni: Generate and edit videos', url: 'https://aistudio.google.com/docs/omni' },
      { label: 'Google Gemini: Video understanding', url: 'https://ai.google.dev/gemini-api/docs/video-understanding' },
    ],
  },
  'voice-agents': {
    objectives: [
      'Compare realtime speech-to-speech agents with a step-by-step speech pipeline.',
      'Design a voice interaction that handles corrections, pauses, and interruptions.',
      'Identify privacy and evaluation needs for voice-based work.',
    ],
    deepDive: [
      {
        heading: 'A voice agent has a conversation loop',
        paragraphs: [
          'A chained voice system turns speech into text, sends that text to an agent, then converts the answer into speech. This makes intermediate words visible and lets a team inspect each stage. A realtime speech-to-speech system can respond more naturally and quickly, but some reasoning is less visible unless the product provides transcripts or event logs.',
          'Both kinds still need instructions, approved knowledge, tools, permissions, and a stopping rule. A natural voice is an interface, not proof of understanding. If an agent says it booked an appointment, the application must confirm that the appointment was actually recorded.',
        ],
      },
      {
        heading: 'Design for how people really speak',
        paragraphs: [
          'People pause, restart, change their mind, talk over a response, use nicknames, and speak with different accents or background noise. Useful agents support clarification and interruption, repeat important details, and let the caller switch to typing or a human.',
          'For a consequential action, read back the key details in a concise way and ask for explicit confirmation. Do not assume that a “yes” was heard correctly if the conversation was noisy or the user was answering a different question.',
        ],
      },
      {
        heading: 'Voice adds privacy and access questions',
        paragraphs: [
          'A microphone may capture people who did not expect to be recorded. Explain when listening begins, whether audio or transcripts are retained, and how a person can stop or delete a session. Avoid using a familiar voice to impersonate a real person without clear permission.',
          'Evaluate both the conversation and the underlying task. Test names, dates, numbers, interruptions, language changes, quiet speakers, and noisy rooms. Have people listen to the output, and verify any real-world action separately from how confident the voice sounds.',
        ],
      },
    ],
    workedExample: {
      title: 'A hands-free recipe helper',
      scenario: 'A cook has messy hands and wants an assistant to guide one recipe step at a time.',
      steps: [
        'The cook asks, “What do I do next?” and the agent reads the current step aloud.',
        'The cook interrupts: “I do not have lemon.” The agent asks whether a substitute is acceptable before changing the recipe.',
        'The agent repeats the new amount and waits for the cook to say they are ready.',
        'If the cook reports a possible allergy, the agent stops improvising and advises checking product labels or a trusted source.',
      ],
      takeaway: 'A voice agent should be interruptible, transparent about uncertainty, and careful when a conversation changes the risk.',
    },
    guidedStudy: {
      title: 'Design a voice-agent conversation',
      purpose: 'Write the interaction before choosing a voice or model.',
      steps: [
        'Choose a low-stakes task such as finding a library opening time or guiding a recipe step.',
        'Write the opening sentence, one clarifying question, and a short confirmation.',
        'Add a scenario where the user interrupts or corrects a misunderstood name.',
        'Decide when the agent should stop, switch to text, or transfer to a person.',
        'List what audio, transcript, and tool history should be retained, and for how long.',
      ],
      debrief: [
        'Could a user tell when the system is listening?',
        'How would you check that the agent completed the task instead of merely saying it did?',
      ],
    },
    reflection: [
      'Which tasks are easier to do by speaking than by typing?',
      'When does a natural-sounding voice create too much trust?',
    ],
    sources: [
      { label: 'OpenAI: Voice agents and architecture choices', url: 'https://developers.openai.com/api/docs/guides/voice-agents' },
      { label: 'Google Gemini Live API overview', url: 'https://ai.google.dev/gemini-api/docs/live' },
    ],
  },
  'vision-agents': {
    objectives: [
      'Describe common ways a model can interpret a still image.',
      'Distinguish a visual description from a verified measurement or diagnosis.',
      'Choose image review and privacy controls suited to the picture and task.',
    ],
    deepDive: [
      {
        heading: 'An image can carry many kinds of information',
        paragraphs: [
          'A vision-capable model can describe a scene, answer questions about visible objects, interpret a chart, summarize a screenshot, or help read text in a photo. People often call these systems vision agents when they also use tools or follow a multi-step task.',
          'The model does not see exactly as a person does. It turns image information into patterns the model can work with. A picture may be blurry, cropped, poorly lit, or missing the context that would make an object identifiable.',
        ],
      },
      {
        heading: 'Use the right tool for the kind of seeing',
        paragraphs: [
          'A general multimodal model is useful for flexible questions such as “What is happening here?” A dedicated OCR tool may be better for reliably extracting printed text; a measurement tool may be needed for exact dimensions; a specialist inspection system may be appropriate for a controlled task.',
          'Even when a model points to an object or region, check the original image. It can overlook a small label, confuse two similar objects, or infer a cause that the picture alone cannot establish. Ask it to state what is visible separately from what it is guessing.',
        ],
      },
      {
        heading: 'Pictures can be sensitive data',
        paragraphs: [
          'A photo may contain faces, addresses, screens, school uniforms, medical details, or location clues in the background. Crop or blur unnecessary details, use an approved service, and get permission from the people shown.',
          'For safety, health, identity, or access decisions, do not rely on a general image answer as the sole authority. Use a trained person or a validated specialized process, and provide a way to challenge an incorrect interpretation.',
        ],
      },
    ],
    workedExample: {
      title: 'Read an appliance control panel',
      scenario: 'Someone is unsure which setting on a washing machine is for a delicate load.',
      steps: [
        'Share a clear, cropped image of the controls without people or unrelated private details.',
        'Ask the model to transcribe visible labels and identify anything it cannot read.',
        'Compare the suggested setting with the appliance manual for the exact model.',
        'Do not use the visual answer to override safety warnings or an unknown symbol.',
      ],
      takeaway: 'A vision model can help interpret visible clues; the manufacturer’s manual remains the authority for safe operation.',
    },
    guidedStudy: {
      title: 'Practice separating visible facts from guesses',
      purpose: 'Learn to ask a vision model for observations that are easier to check.',
      steps: [
        'Choose a non-sensitive image such as a public sign, a simple chart, or a household object.',
        'Write three questions about information plainly visible in the image.',
        'Ask for the answer plus a short description of the visual evidence.',
        'Compare each answer directly with the image and mark uncertain details.',
        'Write one additional source or specialist tool you would need for a consequential conclusion.',
      ],
      debrief: [
        'Which answer went beyond what was actually visible?',
        'What kinds of images should not be uploaded to a general-purpose service?',
      ],
    },
    reflection: [
      'When is describing a picture enough, and when do you need a specialized measurement?',
      'What private information might hide in the background of an image?',
    ],
    sources: [
      { label: 'Anthropic Claude: Vision capabilities', url: 'https://platform.claude.com/docs/en/build-with-claude/vision' },
      { label: 'Google Gemini: Image understanding', url: 'https://ai.google.dev/gemini-api/docs/image-understanding' },
    ],
  },
  'video-understanding': {
    objectives: [
      'Explain how AI can analyze a recorded video and answer timestamped questions.',
      'Distinguish analyzing a clip from understanding every frame continuously.',
      'Choose checks for fast movement, audio, timestamps, and people shown in video.',
    ],
    deepDive: [
      {
        heading: 'A moving image can be an AI input',
        paragraphs: [
          'Yes: some multimodal models accept a video file, public video link, or live stream. They can summarize a clip, find a scene, answer questions, describe visible actions, and sometimes point to a timestamp. Some tools also consider the audio track, so spoken words and visual events can be discussed together.',
          'This is different from giving a model one still image. A clip has order and change: a door opens, a person enters, and an object is moved. Video analysis can use that sequence, but the system’s actual input and sampling method vary by product.',
        ],
      },
      {
        heading: '“Can analyze video” does not mean “noticed everything”',
        paragraphs: [
          'A service may select frames or segments rather than inspect every instant at full detail. A quick gesture, small text, a brief safety event, or a moment obscured by camera movement may be missed. Audio may be processed on a different path from visuals.',
          'Ask for approximate timestamps and verify important moments in the original footage. The model may correctly find a scene but mislabel a person, infer intention, or invent a causal link. Treat summaries as navigation aids, not as evidence that replaces watching the relevant clip.',
        ],
      },
      {
        heading: 'Recorded video and live perception are different products',
        paragraphs: [
          'A batch video tool analyzes a file after it is provided. A realtime voice-and-vision agent has to process incoming signals quickly and respond while the scene changes. Realtime tools may receive images at a limited cadence; they are not necessarily seeing every camera frame.',
          'For monitoring or safety, define the exact event to detect, how quickly an alert must arrive, what happens when the view is blocked, and who reviews the alert. Keep a person responsible for any high-impact response.',
        ],
      },
    ],
    workedExample: {
      title: 'Find a package delivery in a doorbell clip',
      scenario: 'A homeowner wants to know roughly when a package was placed near the door.',
      steps: [
        'Use only footage you are allowed to process and avoid sharing neighbors’ private recordings.',
        'Ask for the timestamp of the package being placed, not for a broad claim about the person’s identity or intent.',
        'Open the suggested moment in the original video and verify the event yourself.',
        'If the video is unclear, record uncertainty instead of treating the guess as fact.',
      ],
      takeaway: 'Video analysis can help search a long clip, but a timestamped answer still needs human verification.',
    },
    guidedStudy: {
      title: 'Design a video review checklist',
      purpose: 'Plan a narrow, respectful task for analyzing a video.',
      steps: [
        'Choose a public, non-sensitive example clip such as a cooking demonstration or recorded lecture.',
        'Write three questions that can be answered from visible or audible evidence.',
        'Ask for timestamps and distinguish direct observation from interpretation.',
        'Check each answer at the matching point in the original video.',
        'List events that a sampling-based system could miss and define when a person must review the clip.',
      ],
      debrief: [
        'Did timestamps make checking easier?',
        'What would be unsafe to infer about a person from a short video?',
      ],
    },
    reflection: [
      'What short event might be lost when a system samples a video?',
      'Would you trust AI-only video review for a safety or disciplinary decision?',
    ],
    sources: [
      { label: 'Google Gemini: Video understanding', url: 'https://ai.google.dev/gemini-api/docs/video-understanding' },
      { label: 'Google Gemini Live API: Realtime audio and vision', url: 'https://ai.google.dev/gemini-api/docs/live' },
    ],
  },
  'multimodal-agents': {
    objectives: [
      'Describe an agent that combines text, image, audio, video, and tools.',
      'Design a multimodal experience that tells people what it can perceive and remember.',
      'Set safe interaction boundaries for microphones, cameras, and real-world actions.',
    ],
    deepDive: [
      {
        heading: 'Combine signals to help with one clear goal',
        paragraphs: [
          'A multimodal agent may listen to a spoken question, inspect a photo, search an approved reference, and answer aloud. This can make an interface useful when someone’s hands are busy, when a screen is difficult to read, or when the answer depends on both what was said and what is shown.',
          'The system may process audio, images, and text through different internal stages. That means one channel can be misunderstood even when another is clear. Ask the agent to repeat what it heard, describe what it can see, and identify which source supports its answer.',
        ],
      },
      {
        heading: 'Realtime does not remove the need for boundaries',
        paragraphs: [
          'A live agent can respond to a changing stream and may support interruptions, translation, or tools. The application still controls which tools are available, what data is stored, and whether an action needs confirmation.',
          'Make camera and microphone status visible. Let the person pause or end the session. Do not let a visual guess trigger a consequential action without an explicit confirmation and a trusted source check.',
        ],
      },
      {
        heading: 'Accessibility and privacy belong in the design',
        paragraphs: [
          'Offer alternatives such as text, captions, larger display, keyboard interaction, or a human representative. A voice-first system may fail a person with a speech disability, while a camera-first system can exclude someone who cannot point a device.',
          'Video and audio may capture bystanders or sensitive surroundings. Explain processing, recording, and retention in plain language. Use the minimum signal needed and avoid keeping raw media when a shorter transcript or answer is enough.',
        ],
      },
    ],
    workedExample: {
      title: 'A museum guide that sees and speaks',
      scenario: 'A visitor points a phone at a public exhibit and asks a spoken question in another language.',
      steps: [
        'The app clearly signals when camera and microphone are active.',
        'The agent uses the photo to identify visible exhibit clues and checks the museum’s approved description.',
        'It answers aloud in the visitor’s language and offers a text transcript.',
        'If it cannot confidently identify the exhibit, it asks the visitor to scan a label or contact a museum guide.',
      ],
      takeaway: 'The best multimodal experience combines human-friendly input with trusted sources, clear uncertainty, and accessible fallbacks.',
    },
    guidedStudy: {
      title: 'Storyboard a multimodal interaction',
      purpose: 'Design a simple experience without assuming the AI can see or hear perfectly.',
      steps: [
        'Choose a helpful setting such as a museum, workshop, or public library.',
        'Write what the person says, what the camera might show, and what the agent is permitted to search.',
        'Add an example of a misheard phrase and a blurry or irrelevant image.',
        'Design a correction, pause, text alternative, and human handoff.',
        'Decide what media is retained and how the person can stop processing.',
      ],
      debrief: [
        'Did the system explain how it reached its answer?',
        'Could the task still be completed without a camera or microphone?',
      ],
    },
    reflection: [
      'Which combination of voice and vision would genuinely help a person?',
      'What should an agent do when its audio and visual clues disagree?',
    ],
    sources: [
      { label: 'Google Gemini Live API overview', url: 'https://ai.google.dev/gemini-api/docs/live' },
      { label: 'OpenAI: Realtime voice agents', url: 'https://developers.openai.com/api/docs/guides/realtime' },
    ],
  },
  'agent-choice': {
    objectives: [
      'Compare agents by task fit rather than by a single intelligence ranking.',
      'Identify why tool access, trusted context, modality, and evaluation change results.',
      'Choose the simplest agent type that can safely complete the task.',
    ],
    deepDive: [
      {
        heading: 'What “better” means depends on the work',
        paragraphs: [
          'An agent is better when it does the required task reliably under the real conditions, with acceptable cost, speed, and risk. A small rule-based agent can be better than a highly flexible model for a fixed approval process. A multimodal agent can be better for asking questions about a video than a text-only assistant.',
          'Compare the whole system: model, instructions, connected knowledge, tools, memory, runtime, permissions, and human review. Two products that use similar models can behave very differently because the surrounding system supplies different context and authority.',
        ],
      },
      {
        heading: 'Sources and tools can matter more than clever wording',
        paragraphs: [
          'A policy-answering agent needs current approved policy documents and a way to show its sources. A scheduler needs access to real calendars and must handle time zones. A voice helper needs good speech recognition and a way to confirm names and numbers.',
          'A model with no access to the relevant system cannot complete the task, no matter how polished its answer sounds. Conversely, an agent with broad access but weak checks may make more damage than a simple chat assistant. Give it only what the task requires.',
        ],
      },
      {
        heading: 'Test the difficult cases, not only the demo',
        paragraphs: [
          'Try realistic examples: missing details, contradictory sources, an unusual request, a tool outage, a wrong name, or a user who changes their mind. Ask a person to judge whether the answer is correct and whether the action matched the request.',
          'Measure quality alongside latency and cost. A multi-agent team may divide research and writing, but can add delay, complexity, and shared blind spots. Keep the system simple until evidence shows that added specialization makes it better.',
        ],
      },
    ],
    workedExample: {
      title: 'Choose between a policy guide and a general agent',
      scenario: 'A nonprofit wants staff to find the current travel reimbursement rules and prepare requests.',
      steps: [
        'Use a source-grounded assistant for questions that need short answers from approved policy.',
        'Use a predictable workflow to collect dates, amounts, and required receipts.',
        'Use a flexible agent only for unusual cases that need several sources and a draft explanation.',
        'Require a finance approver to check policy exceptions and authorize reimbursement.',
      ],
      takeaway: 'Different parts of one process can use different agent types; there is no need to make every step autonomous.',
    },
    guidedStudy: {
      title: 'Create an agent comparison scorecard',
      purpose: 'Compare two tools for one task using practical evidence.',
      steps: [
        'Write the task, user, and what a safe completion looks like.',
        'List data sources, actions, and input modes each agent supports.',
        'Test the same three ordinary and two difficult scenarios in both tools.',
        'Record correct results, unsupported claims, failures, permissions, and time to review.',
        'Choose the least complex option that passes your requirements or decide neither is suitable.',
      ],
      debrief: [
        'What did your test reveal that the marketing page did not?',
        'Which missing capability could be handled by a person instead?',
      ],
    },
    reflection: [
      'When would a predictable workflow be better than a more autonomous agent?',
      'Which failure would change your choice of tool?',
    ],
    sources: [
      { label: 'Microsoft Learn: Copilot Studio harnesses', url: 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/harnesses-overview' },
      { label: 'Google ADK: Core concepts and workflow agents', url: 'https://adk.dev/get-started/about/' },
    ],
  },
  'production-pipeline': {
    objectives: [
      'Map the major parts of a nontechnical AI production pipeline.',
      'Separate planning, content generation, review, publishing, and monitoring.',
      'Decide where human approval and recovery belong before automating a process.',
    ],
    deepDive: [
      {
        heading: 'Think of infrastructure as a small production studio',
        paragraphs: [
          'Infrastructure does not have to mean writing code. At a beginner level, it is the set of connected tools and rules that turn a request into an approved result: an intake form, trusted source files, a planner or workflow, creation tools, a review point, and a publishing location.',
          'A useful flow might be: receive a brief, gather approved information, draft an outline, create text and media, check facts and rights, collect human approval, save the final versions, and note what needs improvement. An ordinary checklist or no-code automation can manage the first version.',
        ],
      },
      {
        heading: 'Give each stage a clear job',
        paragraphs: [
          'A planner decides what kinds of output are needed. A text model writes the script. An image or video tool creates visuals. A presentation editor assembles slides. A reviewer checks sources, names, dates, accessibility, and brand rules. A publishing step moves approved material to a website or shared folder.',
          'Not every stage needs an autonomous agent. Use ordinary workflow steps for stable, repeatable actions and reserve agent decisions for bounded parts that genuinely require interpretation. Keep credentials and publishing authority with the proper account and person.',
        ],
      },
      {
        heading: 'Production systems need quality gates',
        paragraphs: [
          'Decide what happens when a source is missing, a generation fails, two tools disagree, or a reviewer rejects the draft. Keep version history and a way to return to the last approved output. A failure should be visible rather than silently turning into a polished but incorrect deliverable.',
          'Monitor more than output quantity. Track how often drafts need major changes, whether links and citations are correct, how much time people spend reviewing, and whether users can report a problem. Begin with a small pilot and a human approving every publication.',
        ],
      },
    ],
    workedExample: {
      title: 'Turn an approved public guide into a media kit',
      scenario: 'A community organization wants a short presentation, a social image, and a narrated video from its annual program guide.',
      steps: [
        'A person selects the approved guide and writes a brief for audience, tone, facts, and output formats.',
        'A workflow creates a slide outline, image brief, and short script from the source.',
        'Separate tools generate draft slides, visual options, and short clips.',
        'A staff member checks every factual claim, link, visual right, caption, and accessibility detail.',
        'The responsible person approves the final deck and video, then saves them with source and version notes.',
      ],
      takeaway: 'The production line is a coordinated process with review and ownership, not a single prompt that magically creates a finished campaign.',
    },
    guidedStudy: {
      title: 'Sketch your first AI production line',
      purpose: 'Design a small workflow using familiar apps before considering custom software.',
      steps: [
        'Choose one recurring deliverable such as a monthly slide update or event announcement.',
        'Draw boxes for brief, approved sources, draft, media, review, approval, and publishing.',
        'Write which existing app could handle each box; mark any new service as optional.',
        'Add a person who approves the result and a fallback for missing or conflicting information.',
        'Run the workflow manually once and note which step is genuinely worth automating.',
      ],
      debrief: [
        'Where would a polished mistake be most likely to slip through?',
        'Could a checklist or template solve the problem without an agent?',
      ],
    },
    reflection: [
      'Which step should remain human-approved even after the rest is automated?',
      'What evidence would show that this pipeline is saving time without lowering quality?',
    ],
    sources: [
      { label: 'Microsoft Copilot Studio: Agents and workflows', url: 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/fundamentals-what-is-copilot-studio' },
      { label: 'Google ADK: Build and orchestrate agents', url: 'https://adk.dev/get-started/about/' },
      { label: 'ComfyUI: Workflows and deployment options', url: 'https://docs.comfy.org/' },
    ],
  },
  'local-vs-cloud': {
    objectives: [
      'Compare local, hosted cloud, and hybrid AI arrangements in plain language.',
      'Understand how model size, memory, and graphics hardware affect local performance.',
      'Choose a first setup based on privacy, capability, budget, speed, and maintenance.',
    ],
    deepDive: [
      {
        heading: 'Local AI runs on a device you control',
        paragraphs: [
          'A local model is downloaded and runs on a computer or a device nearby. A tool such as Ollama can run language models locally; visual workflows such as ComfyUI can run image and media models on a capable computer. If the system is truly local-only, prompts can stay on that device, though downloading models and updates still needs a network.',
          'Local does not mean effortless or automatically private. The computer must have enough memory and processing power, models take storage space, setup and updates are your responsibility, and any connected app or cloud feature can still send data elsewhere. Check the exact software and model license before using it.',
        ],
      },
      {
        heading: 'Cloud AI rents powerful services when you need them',
        paragraphs: [
          'A hosted service runs on a provider’s computers and is reached through an app or internet connection. This is often the easiest way to try powerful models for presentations, images, video, or realtime voice without buying a specialized workstation.',
          'Trade-offs include internet dependence, usage limits or fees, service availability, and how prompts and uploaded files are handled. Read the product’s data controls, retention terms, and account settings; do not assume that a consumer account has the same protections as an approved work account.',
        ],
      },
      {
        heading: 'Hybrid lets each task use a sensible place',
        paragraphs: [
          'A hybrid setup may keep sensitive notes or a small assistant local, then use an approved cloud tool for a task that needs stronger image or video generation. Another hybrid approach uses a cloud model but stores the final files in an organization’s own workspace with restricted access.',
          'Hardware needs vary by model and output. More available memory usually lets a computer run larger models or more complex inputs; a suitable graphics processor can speed up generation. Text tasks may run acceptably on modest hardware, while high-quality video generation can be far more demanding. Do not buy a computer until you have tested the software and workflow you actually need.',
        ],
      },
    ],
    workedExample: {
      title: 'Prepare a private training presentation',
      scenario: 'A small team wants AI help with internal training, but some source notes contain confidential information.',
      steps: [
        'First check whether the organization already approves a protected cloud tool for those notes.',
        'If not, remove confidential details or use a permitted local tool for early outlining.',
        'Use a cloud presentation or image generator only with material the team is authorized to share.',
        'Keep the approved deck in the organization’s controlled storage and review access before sharing.',
      ],
      takeaway: 'Choose where each step runs based on the sensitivity of its data and the capability it needs.',
    },
    guidedStudy: {
      title: 'Choose local, cloud, or hybrid for three tasks',
      purpose: 'Make an infrastructure choice without starting from hardware shopping.',
      steps: [
        'Choose three tasks: one private text task, one image task, and one video or voice task.',
        'For each, rate privacy sensitivity, desired quality, acceptable wait time, internet availability, and budget.',
        'Decide whether a local, cloud, or hybrid option best fits those needs.',
        'Write what computer resources or service account you would need, without purchasing anything yet.',
        'Plan a small test using non-sensitive sample material and record quality, speed, and cost.',
      ],
      debrief: [
        'Which task needs cloud capability most, and why?',
        'What local setup responsibility might you be underestimating?',
      ],
    },
    reflection: [
      'Does local processing solve every privacy and security concern?',
      'Which task would you test before deciding whether to upgrade hardware?',
    ],
    sources: [
      { label: 'Ollama: Local model and privacy FAQ', url: 'https://docs.ollama.com/faq' },
      { label: 'Ollama: Supported GPU hardware', url: 'https://docs.ollama.com/gpu' },
      { label: 'ComfyUI: Local, server, and cloud options', url: 'https://docs.comfy.org/' },
    ],
  },
  'project-ideas': {
    objectives: [
      'Generate project ideas that combine the right AI capabilities with a human need.',
      'Scope a first version that is small, safe, and possible with tools already available.',
      'Present a capstone plan with an output, source, review step, and deployment choice.',
    ],
    deepDive: [
      {
        heading: 'Start with people and a repeated frustration',
        paragraphs: [
          'AI is not the project by itself. Begin with a person and a task they struggle to finish: finding a policy, understanding a photo, preparing a lesson, remembering steps while cooking, or turning a long recording into searchable notes.',
          'Then choose the capability that helps. A grounded text assistant may answer from trusted documents. A vision model may describe an object. A voice agent may guide hands-free work. A production workflow may create slides and video from approved material. Not every idea needs an agent or a custom application.',
        ],
      },
      {
        heading: 'Ideas worth prototyping',
        paragraphs: [
          'A community-event kit can turn an approved event brief into a draft poster, presentation, captioned clip, and short announcement. A local-history explorer can make consented oral histories searchable and link each summary to its timestamp. A museum guide can answer visitor questions from exhibit descriptions and offer spoken or written help.',
          'Other possibilities include a personal study companion, a recipe helper that reads a menu aloud, an accessible document explainer, or a small-business product-photo studio. For decisions about health, hiring, money, or safety, narrow the AI role to preparation and involve qualified people.',
        ],
      },
      {
        heading: 'Prototype before building infrastructure',
        paragraphs: [
          'Make one example by hand first. Use a familiar chat or design app, a short approved source, and a clear checklist. If the process is useful and repeated, connect steps through a no-code workflow. Only consider custom development when a real need requires more control, scale, or integration.',
          'A good first version explains its limits, protects personal data, and has a human review step. Decide how to tell whether it helped: time saved after review, fewer missed details, easier access, or a better experience for the people using it.',
        ],
      },
    ],
    workedExample: {
      title: 'A neighborhood oral-history story kit',
      scenario: 'A volunteer group wants to share a short story from an interview with an older resident.',
      steps: [
        'Obtain clear permission for recording, transcription, quotation, and public sharing.',
        'Use a transcript to draft a short story and mark every quote with a timestamp.',
        'Ask the speaker to review the story and correct any misunderstanding.',
        'Create an illustration or slide only after checking that it does not misrepresent the person or event.',
        'Publish the approved story with a clear contact and correction path.',
      ],
      takeaway: 'The most meaningful AI project often combines automation with consent, relationships, and careful human editing.',
    },
    guidedStudy: {
      title: 'Design a small capstone project',
      purpose: 'Turn one idea into a safe, testable first version.',
      steps: [
        'Name the person you want to help and the task they need to complete.',
        'Choose one output: answer, image, slide deck, short clip, transcript, or voice interaction.',
        'List the source material, permissions, and AI capability required.',
        'Draw the simplest process, including one human review and one fallback.',
        'Choose local, cloud, or hybrid based on the information and capability involved.',
        'Define a small success measure and a reason you would stop or redesign the project.',
      ],
      debrief: [
        'Could you test the idea manually before building an automated system?',
        'Who should review the result before anyone else relies on it?',
      ],
    },
    handsOnLab: {
      title: 'Build a small capstone prototype',
      tool: 'Choose a project studio that fits your idea: Replit for a quick website, VS Code for a code project, or Foundry for an approved cloud-model prototype.',
      prerequisites: [
        'Use a fictional or public-information project and an account you are allowed to use.',
        'Check the tool’s access, usage limits, and possible costs before starting.',
        'Do not connect sensitive data, payments, or real user accounts in the capstone prototype.',
      ],
      steps: [
        'Choose either the website vibe-coding track, the C++ track, or another small AI project.',
        'Write a short brief with the intended user, the first useful outcome, and one thing the system must not do.',
        'Ask the chosen tool for a plan and review it before approving changes.',
        'Build one small feature, test it with ordinary and unusual examples, and ask for one focused improvement.',
        'Write a short demonstration script and note what still needs human review before sharing.',
      ],
      checkpoints: [
        'A person can try the prototype and see the intended result.',
        'You can explain what the AI generated and what you checked yourself.',
        'You know what data, permissions, and work remain before a public release.',
      ],
    },
    reflection: [
      'Which project idea would make someone’s day easier without making an important decision for them?',
      'What is the smallest safe version you could try this week?',
    ],
    sources: [
      { label: 'ComfyUI: Image, video, audio, and 3D workflows', url: 'https://docs.comfy.org/' },
      { label: 'Google Gemini Live API: Voice and vision applications', url: 'https://ai.google.dev/gemini-api/docs/live' },
    ],
  },
  'builder-workstation': {
    objectives: [
      'Choose a browser studio, low-code builder, or code editor for a first project.',
      'Prepare a clean workspace and a harmless sample brief.',
      'Recognize account, permission, and usage limits before connecting tools.',
    ],
    deepDive: [
      {
        heading: 'A project studio is more than a chat window',
        paragraphs: [
          'A chatbot answers messages. A project studio gives you a place to keep work: a project folder or workspace, an AI helper, files, a preview, and often a way to test or publish the result. More integrated environments can be exciting, but they also have more access and more settings to understand.',
          'Pick the lowest-friction tool for the goal. Replit Agent can build and preview apps from a plain-language brief. Google AI Studio is useful for trying Gemini prompts and getting starter code. VS Code is a flexible editor for working alongside an agent. Microsoft Foundry is a managed place to organize cloud models and application work.',
        ],
      },
      {
        heading: 'Prepare a clean workspace',
        paragraphs: [
          'Create a new sample project rather than starting inside a work folder, a personal photo library, or a project with credentials. Use fictional names and public information. A clean workspace makes it easier to see what the agent created and easier to remove the experiment.',
          'For VS Code, download the editor, open a new project folder, and enable the AI features available to your account. For a browser studio, sign in through its official site and start a blank or tutorial project. Some tools require a subscription, account approval, or an organization administrator.',
        ],
      },
      {
        heading: 'Set boundaries before giving an agent tools',
        paragraphs: [
          'An agent may inspect files, make edits, run commands, or connect services. Start with a read-only explanation or a plan. Approve only the files and actions that make sense, and stop if a prompt asks for access you did not expect.',
          'Check usage allowances and billing before using hosted models or creating cloud resources. A service may have free trials, monthly credits, usage caps, or paid deployments; the exact terms change. Never paste passwords or API keys into a prompt, and do not enter real private data in a practice project.',
        ],
      },
    ],
    workedExample: {
      title: 'Choose a starting place for a community app',
      scenario: 'A volunteer wants a simple page that lists public events and opening times.',
      steps: [
        'Use Replit if you want an integrated brief-to-preview experience with little setup.',
        'Use Google AI Studio if you first want to test how a model answers event questions.',
        'Use VS Code if you want to explore project files and work with a coding agent.',
        'Use Microsoft Foundry if the project needs a managed cloud model or organization controls.',
        'Start with fictional sample event details until the tool, account, and data policy are understood.',
      ],
      takeaway: 'The best first tool is the one that matches the project and your comfort, not the one with the most buttons.',
    },
    guidedStudy: {
      title: 'Make your builder-workstation checklist',
      purpose: 'Prepare for a hands-on build without connecting sensitive accounts or data.',
      steps: [
        'Choose one idea and identify its audience and first useful output.',
        'Compare a browser studio, VS Code, and a managed model platform for that output.',
        'Create a new sample workspace using only public or invented material.',
        'Write down what the AI tool can read, change, run, or publish.',
        'Find the account usage or billing page and the tool’s data controls before proceeding.',
      ],
      debrief: [
        'What is the least powerful tool that can test your idea?',
        'What permission would you refuse during a first experiment?',
      ],
    },
    handsOnLab: {
      title: 'Set up a safe first workspace',
      tool: 'Choose VS Code with its available AI features, or a browser-based builder such as Replit. You do not need an Azure subscription for this orientation lab.',
      prerequisites: [
        'Have access to install or open your chosen editor, or use an account you are allowed to use in the browser.',
        'Use a new empty folder or a blank demo project; do not use confidential files.',
        'Check the tool’s sign-in, plan, and usage information. Skip any step that requests payment or administrator approval.',
      ],
      steps: [
        'Create a project called “first-ai-experiment” or start a blank browser workspace.',
        'Write a three-sentence brief for an imaginary community event page.',
        'Ask the AI to describe its plan without changing files or publishing anything.',
        'Review the plan and list the first two changes you would approve.',
        'Ask the AI to explain which files, tools, and data it would need next.',
      ],
      checkpoints: [
        'The workspace contains only material you are comfortable using for practice.',
        'You know where to inspect the AI usage allowance and connected services.',
        'The agent has not been granted access to unrelated files, credentials, or publishing accounts.',
      ],
    },
    reflection: [
      'Which tool made the first step easiest, and what did it hide from you?',
      'What would need to change before using real organization data?',
    ],
    sources: [
      { label: 'Visual Studio Code: Build with AI and agents', url: 'https://code.visualstudio.com/docs/agents/overview' },
      { label: 'Replit Agent: Create projects from plain-language ideas', url: 'https://docs.replit.com/features/agent/overview' },
      { label: 'Google AI Studio quickstart', url: 'https://ai.google.dev/gemini-api/docs/ai-studio-quickstart' },
    ],
  },
  'foundry-studio': {
    objectives: [
      'Explain what Microsoft Foundry contributes to an AI project.',
      'Navigate the sequence from project to model selection to playground test.',
      'Identify subscription, deployment, access, and cost checks before creating resources.',
    ],
    deepDive: [
      {
        heading: 'Foundry organizes the service side of an AI project',
        paragraphs: [
          'Microsoft Foundry is a cloud platform for working with models, agents, and AI applications. It gives a team a project context and a place to explore available model services, connect application work, and apply organizational access controls.',
          'Think of it as the managed workshop behind an app. Your finished web page may be built in another tool, while Foundry supplies the model or agent service that the app uses. You can learn this separation before you deploy anything.',
        ],
      },
      {
        heading: 'A model catalog is a menu, not a finished application',
        paragraphs: [
          'A catalog helps you discover models and their supported regions, tasks, and deployment options. A playground lets you try a model with sample prompts and instructions. It helps answer “does this model fit?” but does not automatically produce a safe, complete product for your users.',
          'Try one task with a short public or invented sample. Compare answers, note errors, and decide what evidence or review a real application would require. The name and controls of a playground can change as the platform evolves, so follow the current portal labels and official quickstart.',
        ],
      },
      {
        heading: 'Cloud setup has real account and cost boundaries',
        paragraphs: [
          'Creating a Foundry project or model deployment can require an Azure subscription, permissions, a supported region, and available quota. A deployment may incur charges while it exists or while it is used; rates and options vary by model and service.',
          'Do not select a deployment just to get through a lesson. If you lack an approved subscription or clear budget, follow the portal tour using the documentation and stop before creating billable resources. Never use a personal account for work data unless the organization allows it.',
        ],
      },
    ],
    workedExample: {
      title: 'Test whether a model can answer library questions',
      scenario: 'A library is considering an assistant that answers common questions from its public visitor guide.',
      steps: [
        'Create or open an approved Foundry project; do not create a new paid resource without permission.',
        'Review the model catalog for a suitable text model and note any region or access restrictions.',
        'Use the playground with a short, public FAQ and ask three ordinary questions.',
        'Ask one question not answered by the FAQ and observe whether the model admits the gap.',
        'Record the result and decide what sources, evaluation, and human contact the real app needs.',
      ],
      takeaway: 'The playground is a low-risk prototype step; a user-facing service still needs a design, testing, and approval.',
    },
    guidedStudy: {
      title: 'Map a model from catalog to prototype',
      purpose: 'Practice the sequence without assuming access to a paid Azure deployment.',
      steps: [
        'Read the Microsoft Foundry overview and resource quickstart.',
        'Write down the Azure account, role, region, and budget prerequisites listed by the docs.',
        'Choose a small public-information task and define three test questions.',
        'If you have an approved sandbox, explore the catalog and playground; otherwise, sketch the same steps on paper.',
        'List what must be verified before an app can use the model.',
      ],
      debrief: [
        'Which parts are model experimentation, and which parts create cloud resources?',
        'What must you know before clicking a deploy or create button?',
      ],
    },
    handsOnLab: {
      title: 'Tour Foundry and test one model',
      tool: 'Microsoft Foundry portal and its model catalog or playground. This lab can be completed as a documented walkthrough if you do not have an approved Azure subscription.',
      prerequisites: [
        'Use an Azure account with an active subscription and the required Foundry project permissions; an administrator may need to grant them.',
        'Confirm the subscription, permissions, region, quota, and cost information before creating a project or deployment.',
        'Prepare a short public FAQ or fictional sample. Do not upload personal, customer, or confidential material.',
      ],
      steps: [
        'Sign in to the Foundry portal and open the project or resource area.',
        'Create a project only if your subscription owner approved it; choose the permitted subscription and region.',
        'Browse the model catalog, check availability and pricing, and deploy a model only after confirming the budget and required access.',
        'Open the model playground and test a harmless question using your public or fictional sample.',
        'Ask one question the sample cannot answer, record the result, and follow the official cleanup instructions for any resource you created.',
      ],
      checkpoints: [
        'You can explain the difference between a Foundry project, a model, a deployment, and a playground test.',
        'You have not created a billable deployment unless you had explicit authorization and checked the cleanup steps.',
        'You can point to the official documentation for the current portal setup flow.',
      ],
    },
    reflection: [
      'What would make a playground answer trustworthy enough to test with a real user?',
      'Who should approve a cloud subscription or model deployment?',
    ],
    sources: [
      { label: 'Open Microsoft Foundry', url: 'https://ai.azure.com' },
      { label: 'Microsoft Foundry overview', url: 'https://learn.microsoft.com/en-us/azure/foundry/what-is-foundry' },
      { label: 'Microsoft Foundry: Create a project and deploy a model', url: 'https://learn.microsoft.com/en-us/azure/foundry/tutorials/quickstart-create-foundry-resources' },
    ],
  },
  'vscode-studio': {
    objectives: [
      'Set up VS Code and enable an available AI coding agent.',
      'Use an agent to plan and build a small project from plain-language instructions.',
      'Review edits and verify the preview rather than trusting the agent’s summary.',
    ],
    deepDive: [
      {
        heading: 'VS Code puts the project and agent in one workspace',
        paragraphs: [
          'Visual Studio Code is an editor that can show project files, AI chat, a terminal, tests, and an app preview together. Its current agent experiences can work across files, ask to run tools, and help you build a small app from a written request.',
          'The key idea is that the agent works inside a workspace folder you choose. Start with a new tutorial folder so its reach is clear. If a folder came from someone else, check whether you trust it before allowing tools to run.',
        ],
      },
      {
        heading: 'Use natural language to steer the work',
        paragraphs: [
          'Ask the agent to explain the folder first. Then give a short brief: audience, goal, pages or features, visual direction, and what not to include. Ask it to plan before it edits, especially when the task could touch many files.',
          'You can ask for definitions without writing code: “Explain what you changed in plain language,” “Show me the page,” or “Do not publish anything.” This keeps the interaction accessible while giving you concrete points to inspect.',
        ],
      },
      {
        heading: 'A coding agent needs a human reviewer',
        paragraphs: [
          'An agent can make useful changes and still misunderstand the request, use an unapproved package, or report a test as passed when it did not run. Review the file-change summary, see the preview, and try the main behavior yourself.',
          'Learn the basic control buttons: ask a question, approve or reject a proposed action, undo a change, and open the project again. Source-control history is a safety net, not a substitute for understanding what you are sharing.',
        ],
      },
    ],
    workedExample: {
      title: 'Make a personal reading-list page',
      scenario: 'A learner wants a simple page to display three favorite books and a short description of each.',
      steps: [
        'Open a new empty folder in VS Code and enable the AI features available to the account.',
        'Ask the agent to explain its plan for a simple page before it creates files.',
        'Approve a small first version and ask it to open the result in a preview.',
        'Check the names, links, layout, and phone-sized view yourself.',
        'Ask for one focused correction and inspect the new change before keeping it.',
      ],
      takeaway: 'You can describe a useful result without knowing syntax, but you still decide what the agent may change and whether it works.',
    },
    guidedStudy: {
      title: 'Practice a plan-first request',
      purpose: 'Use an AI agent as a supervised collaborator in a new project folder.',
      steps: [
        'Install or open VS Code and enable an AI feature that is available to your account.',
        'Create a new folder for a harmless practice app and use sample content.',
        'Ask the agent to describe the project and propose a plan without editing.',
        'Review the plan and ask it to build one small, visible feature.',
        'Inspect the changed files, run the result, and ask the agent to explain one change.',
      ],
      debrief: [
        'What did the agent do that you could verify in the editor?',
        'Which requested action would you keep behind your approval?',
      ],
    },
    handsOnLab: {
      title: 'Build and preview a one-page app',
      tool: 'Visual Studio Code with its built-in agent experiences or GitHub Copilot features available to your account.',
      prerequisites: [
        'Install VS Code and enable AI features through the official setup guide; check the current usage plan or credits.',
        'Create a new empty practice folder. Do not open a confidential project or paste a secret into chat.',
        'If you cannot install tools, follow the official VS Code agent tutorial as a guided walkthrough instead.',
      ],
      steps: [
        'Open the new folder and ask the agent to summarize what is currently inside.',
        'Give it a brief for a one-page class resource and request a plan only.',
        'Approve the smallest plan and ask the agent to build the first draft.',
        'Use the preview to check the title, content, and layout; ask for one specific improvement.',
        'Review the changed-file list and ask the agent to explain how to undo the last change.',
      ],
      checkpoints: [
        'You can find the project folder, agent conversation, and changed files.',
        'The preview opens and matches the basic request.',
        'You know how to reject, undo, or ask for an explanation before accepting more work.',
      ],
    },
    reflection: [
      'What did seeing the files and preview together help you understand?',
      'What would you ask before letting an agent work in an existing project?',
    ],
    sources: [
      { label: 'VS Code: Complete your first task with an agent', url: 'https://code.visualstudio.com/docs/agents/quickstart' },
      { label: 'VS Code: Build with AI and agents', url: 'https://code.visualstudio.com/docs/agents/overview' },
      { label: 'VS Code: Agentic coding tutorial', url: 'https://code.visualstudio.com/docs/agents/agents-tutorial' },
    ],
  },
  'foundry-vscode-app': {
    objectives: [
      'Explain how a hosted Foundry model connects to an application.',
      'Follow an official starter sample in VS Code without exposing credentials.',
      'Test a model-backed feature and identify its cost and security boundaries.',
    ],
    deepDive: [
      {
        heading: 'Think of Foundry as the engine and VS Code as the workbench',
        paragraphs: [
          'Foundry provides the project and model service. VS Code is where a developer or coding agent opens the application files, edits them, and runs a local test. A small app sends a request to the model service and displays the response.',
          'The app needs the right project endpoint and an approved way to authenticate. Those are connection details, not things to paste into a public webpage or share in a chat. Microsoft’s quickstart describes the current supported setup for its sample.',
        ],
      },
      {
        heading: 'Use one official path from start to finish',
        paragraphs: [
          'Choose one official Foundry SDK quickstart and follow its language, authentication, and model instructions exactly. Ask the VS Code agent to explain a step, but do not combine code snippets from different quickstarts or guess at endpoint values.',
          'A starter project may require a model deployment, account role, software package, and a sign-in method. If your account does not have access, pause and use the documentation as a walkthrough instead of trying to bypass organization controls.',
        ],
      },
      {
        heading: 'Protect the connection and the bill',
        paragraphs: [
          'Use the authentication method and local secret storage recommended by the official guide. Never put a credential in code that runs in a public browser, in a screenshot, or in a source-control commit. If a credential was exposed, ask the administrator to revoke it.',
          'Check the model’s usage cost, quotas, and cleanup instructions before running repeated tests. Stop or remove resources according to the official steps when the lab is done.',
        ],
      },
    ],
    workedExample: {
      title: 'A public visitor-guide assistant',
      scenario: 'A learner has an approved Foundry test deployment and wants a tiny app that answers from a public visitor FAQ.',
      steps: [
        'Open Microsoft’s official Foundry SDK quickstart and choose one supported language sample.',
        'Open the sample project in VS Code and ask the editor agent to explain its files before editing.',
        'Follow the authentication and endpoint steps exactly; keep credentials in the documented local secret location.',
        'Run the sample and ask two questions that the public FAQ answers and one that it does not.',
        'Confirm the response and any uncertainty against the source, then follow the documented cleanup instructions.',
      ],
      takeaway: 'Connecting an app to a model is manageable when you use a trusted sample, approved credentials, and deliberate cost controls.',
    },
    guidedStudy: {
      title: 'Map the model-to-app connection',
      purpose: 'Learn what each connection part does without copying secrets or deploying resources.',
      steps: [
        'Open the Foundry SDK quickstart and note the required project, model, tools, and identity.',
        'Draw a simple diagram: person → app → Foundry model → answer.',
        'Mark where the endpoint is stored and how the application proves it is allowed to connect.',
        'Write two tests for a successful answer and one test for missing information.',
        'Identify the official place to check usage and remove the test deployment.',
      ],
      debrief: [
        'Why should a secret not be placed in a browser page or public repository?',
        'What would you do if the sample asked for a credential you were not authorized to use?',
      ],
    },
    handsOnLab: {
      title: 'Run one official Foundry starter sample',
      tool: 'Microsoft Foundry plus VS Code. This lab requires an approved project and model deployment; without one, complete the connection map and sample walkthrough only.',
      prerequisites: [
        'Use a permitted Azure account with the required project access; do not create a paid deployment without authorization.',
        'Install the runtime and VS Code extensions listed by the current official quickstart.',
        'Have a public FAQ or fictional content sample ready. Keep endpoint credentials and API keys private.',
      ],
      steps: [
        'Open the official Foundry SDK quickstart and select one language and authentication path.',
        'Open its starter project in VS Code and ask the agent to explain the setup without changing credentials.',
        'Configure the approved identity and endpoint exactly as the guide describes; do not commit local secrets.',
        'Run the sample and ask one question answerable from the sample content.',
        'Ask a question the sample cannot answer, compare both responses, and then follow the cleanup instructions.',
      ],
      checkpoints: [
        'The app connects only to the approved model project.',
        'No key, token, or private content appears in source control or public browser code.',
        'You know where to check usage and how to stop or clean up the test resource.',
      ],
    },
    reflection: [
      'What did the SDK quickstart handle that the VS Code agent could not decide for you?',
      'Who is responsible for controlling the model’s access and cloud spending?',
    ],
    sources: [
      { label: 'Open Microsoft Foundry', url: 'https://ai.azure.com' },
      { label: 'Microsoft Foundry SDK quickstart', url: 'https://learn.microsoft.com/en-us/azure/foundry/quickstarts/get-started-code' },
      { label: 'Microsoft Foundry: Set up a project and deploy a model', url: 'https://learn.microsoft.com/en-us/azure/foundry/tutorials/quickstart-create-foundry-resources' },
      { label: 'VS Code: Agentic coding tutorial', url: 'https://code.visualstudio.com/docs/agents/agents-tutorial' },
    ],
  },
  'builder-landscape': {
    objectives: [
      'Compare immersive app builders, model playgrounds, low-code agent studios, and code editors.',
      'Match a project to the tool that best fits its audience, control, and deployment needs.',
      'Check product availability and lifecycle notices before investing in a new project.',
    ],
    deepDive: [
      {
        heading: 'Choose by the kind of work you want to do',
        paragraphs: [
          'Replit Agent is an integrated prompt-to-project workspace: describe an app, review a plan, inspect files, preview the result, and refine it. Google AI Studio is a fast place to try Gemini prompts and request starter code. Microsoft Foundry manages cloud models and AI application or agent work.',
          'VS Code provides a flexible project editor where coding agents can work across files and tools. Microsoft Copilot Studio is a low-code environment for business agents and workflows. Claude Code is an agentic coding tool that can work in a terminal, IDE, desktop app, or web experience.',
        ],
      },
      {
        heading: 'A playground is not the same as a deployed product',
        paragraphs: [
          'A model playground is for experimenting with prompts and settings. A visual agent canvas helps design a workflow. A coding environment manages project files and tests. An app builder may provide previews and hosting. Decide whether you need an experiment, an agent for an organization, or a service other people will use.',
          'You may move between several tools: explore a prompt in Google AI Studio, build an app in Replit, then use a managed model service or a code editor when requirements grow. Keep the starter project small so changing tools does not become a costly rewrite.',
        ],
      },
      {
        heading: 'Lifecycle notices matter as much as features',
        paragraphs: [
          'Products can change names, plans, access, or end-of-life status. As of November 24, 2026, Firebase Studio’s documentation says new workspace creation and sign-up are no longer supported. OpenAI’s Agent Builder documentation says shutdown is scheduled for November 30, 2026.',
          'Use those products’ transition documentation only if you already depend on them; do not choose them for a fresh build without checking the current official status. Ollama can be a useful local-model option, but it is one part of a setup rather than a complete immersive project studio.',
        ],
      },
    ],
    workedExample: {
      title: 'Choose a workspace for a volunteer helper',
      scenario: 'A volunteer wants to prototype an event website, test an FAQ assistant, and later let staff manage approved content.',
      steps: [
        'Use Replit Agent for a quick website prototype with an integrated preview.',
        'Use Google AI Studio to try prompt behavior before choosing a model-backed app.',
        'Use Microsoft Copilot Studio if the main need becomes a business agent and workflow.',
        'Use VS Code and Foundry when the team needs a customized code project and managed cloud model.',
        'Write down the reason for each tool and the data it is allowed to receive.',
      ],
      takeaway: 'A clear project can move from a simple studio to a more controlled platform as its needs grow.',
    },
    guidedStudy: {
      title: 'Build your own tool-selection map',
      purpose: 'Compare tools by their job rather than by their brand name.',
      steps: [
        'Pick a project and identify whether its first milestone is a prompt test, agent workflow, full app, or local experiment.',
        'Compare Replit Agent, Microsoft Foundry, VS Code, Google AI Studio, and Copilot Studio.',
        'For each, note setup effort, data access, preview or testing experience, deployment path, and cost checks.',
        'Read one current official lifecycle or pricing page for the leading option.',
        'Choose one tool for a disposable prototype and one fallback if access changes.',
      ],
      debrief: [
        'Which tool felt most immersive, and what trade-off came with that convenience?',
        'Which product would you avoid for a new build based on its current lifecycle status?',
      ],
    },
    handsOnLab: {
      title: 'Compare three project studios side by side',
      tool: 'Use Replit Agent, Google AI Studio, or VS Code for a live comparison; use Microsoft Foundry and Copilot Studio documentation for a guided tour if you lack access.',
      prerequisites: [
        'Choose a fictional app idea such as a public event guide.',
        'Use only official product sites and public documentation; do not create paid resources just to compare tools.',
        'Check current account availability, pricing, and product lifecycle notes before signing up.',
      ],
      steps: [
        'In a prompt playground, test one sample question and note what the model can and cannot do.',
        'In an app builder or editor, describe the same idea and inspect its project plan or generated files.',
        'In a low-code agent studio, identify what knowledge, actions, and approval steps it supports.',
        'Compare what you can preview, test, export, and share in each environment.',
        'Choose the smallest tool that can produce the next milestone, not the largest platform.',
      ],
      checkpoints: [
        'You can distinguish model testing, low-code agent building, and full project development.',
        'You checked whether the selected tool is currently available for new projects.',
        'You know what data, permissions, and charges would be involved before production use.',
      ],
    },
    reflection: [
      'Which studio makes it easiest to see and correct the work?',
      'What would prompt you to move a project from a playground to a managed platform?',
    ],
    sources: [
      { label: 'Replit Agent overview', url: 'https://docs.replit.com/features/agent/overview' },
      { label: 'Google AI Studio quickstart', url: 'https://ai.google.dev/gemini-api/docs/ai-studio-quickstart' },
      { label: 'Microsoft Copilot Studio overview', url: 'https://learn.microsoft.com/en-us/microsoft-copilot-studio/fundamentals-what-is-copilot-studio' },
      { label: 'Claude Code overview', url: 'https://code.claude.com/docs/en/overview' },
      { label: 'Firebase Studio status and migration', url: 'https://firebase.google.com/docs/studio/migrating-project' },
      { label: 'OpenAI Agent Builder lifecycle notice', url: 'https://developers.openai.com/api/docs/guides/agent-builder' },
    ],
  },
  'project-release': {
    objectives: [
      'Create a small test set for an AI-assisted project.',
      'Check the experience, data, costs, and failure path before sharing.',
      'Plan a controlled release with human approval and a way to pause or undo it.',
    ],
    deepDive: [
      {
        heading: 'Define success with examples',
        paragraphs: [
          'Write down what a good result looks like using a few realistic requests. Include a normal case, an incomplete request, an unexpected question, and a correction. For each, say what the app should do and what would count as a failure.',
          'Run the same examples after changing the prompt, model, source material, or application. A result that looks good once may fail when wording changes or data is missing. Keep examples non-sensitive and ask a person to judge quality.',
        ],
      },
      {
        heading: 'Test the whole experience, not only the model answer',
        paragraphs: [
          'Check the buttons, links, mobile layout, accessibility, and whether the app explains its limits. If it uses tools or data, confirm it reads only the intended sources and does not take actions without permission.',
          'Decide what happens on slow service, empty results, a bad answer, or a user correction. A clear fallback to a person is often safer than asking a model to improvise.',
        ],
      },
      {
        heading: 'Release in a way you can reverse',
        paragraphs: [
          'Keep a known-good version and a person accountable for approving publication. Check where user data is sent and stored, what the service costs, and who can access the app. Avoid collecting data you do not need.',
          'Start with a small pilot, watch how people use it, and keep a way to pause the project or remove the public link. Improve only after learning from real feedback and verified failures.',
        ],
      },
    ],
    workedExample: {
      title: 'Pilot a public visitor FAQ assistant',
      scenario: 'A volunteer organization wants to share an AI-assisted guide based on a public visitor FAQ.',
      steps: [
        'Write five sample questions and the official answer or expected fallback for each.',
        'Test the assistant with the sample and confirm links, dates, and contact details.',
        'Try an unrelated and an unanswerable question; make sure it does not invent policy.',
        'Ask a reviewer to check accessibility, privacy, and the source of each answer.',
        'Share with a small group first and define who can pause or correct the assistant.',
      ],
      takeaway: 'A safe project is not just generated; it is tested, approved, monitored, and reversible.',
    },
    guidedStudy: {
      title: 'Write a release checklist',
      purpose: 'Prepare a simple AI project for a small, supervised pilot.',
      steps: [
        'Write five realistic tests and expected results, including one case the AI should decline or hand off.',
        'Check the user journey on a phone and with keyboard navigation.',
        'List what data, accounts, costs, and external services the project uses.',
        'Name the reviewer, the pilot audience, and the way to report a problem.',
        'Write down how to pause, roll back, or remove the project.',
      ],
      debrief: [
        'Which test revealed a failure that a demo would hide?',
        'What needs to be true before the project can be shown publicly?',
      ],
    },
    handsOnLab: {
      title: 'Test a prototype before showing it to others',
      tool: 'Use the preview or test interface in the builder you selected. Keep the project private while checking it.',
      prerequisites: [
        'Have a working prototype that uses fictional or public content.',
        'Write down its intended user and one action it must never take.',
        'Do not add real accounts, payment details, or sensitive customer information to a practice release.',
      ],
      steps: [
        'Try three ordinary requests and compare the results with your expected behavior.',
        'Try one missing-information request and one out-of-scope request.',
        'Check the visible layout, links, keyboard use, and mobile view.',
        'Ask a second person to test the project without explaining how it works.',
        'Write a short release note, issue list, and pause or rollback plan before sharing.',
      ],
      checkpoints: [
        'You know which test cases pass, fail, or need human review.',
        'You can describe data access, ongoing cost, and the owner of the release decision.',
        'You know how to stop or reverse the pilot.',
      ],
    },
    reflection: [
      'What evidence would convince you the prototype is ready for a small pilot?',
      'Who is responsible if the project gives a wrong answer or stops working?',
    ],
    sources: [
      { label: 'Microsoft Foundry overview and application lifecycle', url: 'https://learn.microsoft.com/en-us/azure/foundry/what-is-foundry' },
      { label: 'VS Code: Review and validate agent-generated work', url: 'https://code.visualstudio.com/docs/agents/agents-tutorial' },
      { label: 'Replit Agent overview and deployment workflow', url: 'https://docs.replit.com/features/agent/overview' },
    ],
  },
  'vibe-web-start': {
    objectives: [
      'Turn a plain-language idea into a small website brief.',
      'Use an AI builder to plan, create, and preview a first website without typing code.',
      'Recognize the difference between a visual mockup and a working, connected feature.',
    ],
    deepDive: [
      {
        heading: 'A website brief can be written in everyday language',
        paragraphs: [
          'Start with the visitor: who they are, what they came to find, and what they should do next. Name the pages or sections, provide sample wording, describe the look, and set clear boundaries such as “no sign-in, no payments, and no data collection.”',
          'A useful request is specific but small: “Build a one-page site for an imaginary neighborhood book club. Show the next meeting, three book picks, and a link to a public library page. Use large readable text and a calm color palette. Do not add a login or collect personal details.”',
        ],
      },
      {
        heading: 'Let the tool make a draft you can see',
        paragraphs: [
          'A project builder such as Replit Agent can take a description, create a project, and show a preview in one environment. Ask it to summarize the plan before building, then use the preview to decide what is right and what needs changing.',
          'You do not need to know HTML or CSS to request a title, a picture, or a more readable layout. Those are implementation details the tool can propose. You do need to describe what the visitor should experience and check that the result matches.',
        ],
      },
      {
        heading: 'A visual element may be only a mockup',
        paragraphs: [
          'A button may look clickable but lead nowhere. A form may have no secure destination. A sign-in screen can be a picture of a sign-in screen, not an actual account system. Ask the builder what each control does and test it in the preview.',
          'Keep the first site static and public-information-only. Connecting accounts, databases, payments, maps, or email changes the risk. Add those later only when you understand the provider, data flow, access rules, and cost.',
        ],
      },
    ],
    workedExample: {
      title: 'Create a one-page book-club website',
      scenario: 'A beginner wants to invite neighbors to an imaginary monthly book club.',
      steps: [
        'Write the audience, purpose, next meeting, three book titles, and one public contact link.',
        'Ask the builder to plan a one-page website and repeat that it must not collect visitor information.',
        'Review the plan; remove anything beyond the simple page.',
        'Generate the first draft and open its preview.',
        'Check the title, dates, links, and readability before asking for any visual changes.',
      ],
      takeaway: 'A strong brief plus a visible preview lets a beginner direct a website without writing its code.',
    },
    guidedStudy: {
      title: 'Write your first website brief',
      purpose: 'Prepare a bounded request for an AI website builder.',
      steps: [
        'Choose a fictional club, local event, personal portfolio, or simple information page.',
        'Name the target visitor and the one action they should take.',
        'List three content sections and one visual style.',
        'Add two must-not-do instructions, such as no login or no collection of private data.',
        'Ask a friend whether the brief is clear without showing them the AI tool.',
      ],
      debrief: [
        'What is the smallest useful first version?',
        'Which feature should wait until the basic page works?',
      ],
    },
    handsOnLab: {
      title: 'Build your first website from a description',
      tool: 'Replit Agent or another prompt-to-app builder with a live preview. Check current account access and plan details before starting.',
      prerequisites: [
        'Use an account you are allowed to use and a fictional project idea.',
        'Do not add real contact forms, private information, payments, or personal account connections.',
        'If you cannot sign in, follow the steps using the official Replit Agent walkthrough and sketch the expected preview.',
      ],
      steps: [
        'Start a new web project and describe who the site helps and what the first page should contain.',
        'Ask the agent to present its plan before it builds.',
        'Approve a small one-page version with no data collection or sign-in.',
        'Open the preview and list three things that match your brief and one that does not.',
        'Ask for one change, such as “make the event date easier to find,” and inspect the new preview.',
      ],
      checkpoints: [
        'The preview shows the requested page and content.',
        'You can identify which controls are real links and which are only visual placeholders.',
        'No private information or unapproved connection has been added.',
      ],
    },
    reflection: [
      'Which plain-language details made the generated page more useful?',
      'What would you test before letting real visitors use it?',
    ],
    sources: [
      { label: 'Replit Agent overview and getting started', url: 'https://docs.replit.com/features/agent/overview' },
      { label: 'VS Code: Build a simple app with an AI agent', url: 'https://code.visualstudio.com/docs/agents/agents-tutorial' },
    ],
  },
  'vibe-web-refine': {
    objectives: [
      'Improve a generated website through small, precise natural-language requests.',
      'Test links, layout, and interactive behavior using the preview.',
      'Avoid treating unconnected forms or mock data as production-ready features.',
    ],
    deepDive: [
      {
        heading: 'Ask for one observable improvement at a time',
        paragraphs: [
          'After the first draft, describe what you see and what you want to be different. “The schedule is hard to find on a phone; move it above the book list and use a clearer heading” is more useful than “make it better.”',
          'Change one feature, then compare the preview. If several things change at once, it is harder to tell which request helped or which new problem appeared.',
        ],
      },
      {
        heading: 'Specify behavior, not just appearance',
        paragraphs: [
          'For a link, say where it should go. For a button, say what happens after it is pressed. For a form, say what information is collected, where it is stored, who can see it, and what a visitor sees after submitting.',
          'If you do not have a safe, approved answer to those questions, keep the form as a non-functional mockup or replace it with a public email link. A generated interface can look finished before the service behind it exists.',
        ],
      },
      {
        heading: 'Make accessibility and mobile use part of the brief',
        paragraphs: [
          'Ask for readable contrast, descriptive link text, clear headings, and controls that work with a keyboard. Use the phone preview and try text zoom if the builder provides those views.',
          'Check images for misleading claims and use assets you have permission to publish. Ask the AI to describe the image’s role so you can add appropriate alternative text or remove decoration that adds no information.',
        ],
      },
    ],
    workedExample: {
      title: 'Improve the club page for a phone',
      scenario: 'The site looks good on a laptop, but the meeting date is buried on a small screen.',
      steps: [
        'Open the preview at a narrow screen size.',
        'Ask the builder to move the meeting date to the top without changing the other sections.',
        'Check the new layout and confirm the page still reads in a sensible order.',
        'Test the library link and any navigation controls.',
        'Ask for a final explanation of what changed and what remains a placeholder.',
      ],
      takeaway: 'Precise requests and repeated previews make the human the product designer, even when AI writes the code.',
    },
    guidedStudy: {
      title: 'Run a two-change improvement cycle',
      purpose: 'Practice iterating without losing a working version.',
      steps: [
        'Open the website from the first course lesson or use a prepared example.',
        'Write down one content problem and one layout problem.',
        'Ask the agent to fix only the content problem and inspect the result.',
        'Then ask it to fix only the layout problem and compare again.',
        'Test every link, button, and form after both changes.',
      ],
      debrief: [
        'Which request produced the change you expected?',
        'What feature looked functional but was not connected?',
      ],
    },
    handsOnLab: {
      title: 'Refine the website through an inspect-and-ask loop',
      tool: 'Continue in the same AI website builder and use its preview after every change.',
      prerequisites: [
        'Have a first draft or a provided project preview open.',
        'Keep the project private and do not connect real forms or accounts.',
      ],
      steps: [
        'Inspect the page on a phone-sized preview and note one confusing section.',
        'Ask for one specific content or layout change and state what must remain unchanged.',
        'Check the result in both phone and desktop previews.',
        'Test links and keyboard navigation; report any broken control to the agent.',
        'Ask the agent to list any mockups, placeholders, or services that are not actually connected.',
      ],
      checkpoints: [
        'The revised layout works at both screen sizes.',
        'Each button and link has a known purpose and destination.',
        'You can name the remaining work before the website is ready to publish.',
      ],
    },
    reflection: [
      'How did “change one thing only” affect the result?',
      'What information should never be collected by an unreviewed practice website?',
    ],
    sources: [
      { label: 'Replit Agent overview', url: 'https://docs.replit.com/features/agent/overview' },
      { label: 'VS Code: Review and refine an agent-built project', url: 'https://code.visualstudio.com/docs/agents/agents-tutorial' },
    ],
  },
  'vibe-web-ship': {
    objectives: [
      'Test a beginner-built website before sharing it.',
      'Distinguish a private preview from a public deployment.',
      'Plan basic ownership, data, cost, and rollback responsibilities.',
    ],
    deepDive: [
      {
        heading: 'A preview is not a public launch',
        paragraphs: [
          'A preview lets you inspect the current project in a controlled environment. Publishing makes an address available to others and may expose project content, images, or data. Check who can access the preview and what the host does when you publish.',
          'Hosting plans, custom addresses, usage limits, and public visibility differ across builders. Read the current publishing screen and account terms. Do not assume a “Publish” button means free, private, or permanent.',
        ],
      },
      {
        heading: 'Test the site with a small checklist',
        paragraphs: [
          'Check every visible link, heading, date, and image. Use the page at phone width, keyboard through its controls, and see whether important information can be found quickly. Have someone else try it without your explanation.',
          'If there is a form, confirm it is connected to an approved destination and does not request more information than needed. Do not use real identity, payment, health, or contact records in a learning project.',
        ],
      },
      {
        heading: 'Keep ownership and a way to undo',
        paragraphs: [
          'Know who owns the account and project files, how to change the page, and how to unpublish it. Keep a copy of the brief and a known-good version. If the builder or hosting service changes its terms, have a plan for moving or removing the site.',
          'Publishing carries responsibility for accuracy, accessibility, rights to images and text, and how visitors are treated. Start with a low-risk site and ask a responsible person to approve it before public sharing.',
        ],
      },
    ],
    workedExample: {
      title: 'Publish an approved club-information page',
      scenario: 'A club organizer has reviewed the fictional book-club site and wants to share the address.',
      steps: [
        'Ask the organizer to verify all dates, links, and descriptions.',
        'Test the page on a phone, with keyboard navigation, and using a second person.',
        'Check the host’s visibility, pricing, custom-address, and removal options.',
        'Publish only the approved static page and test the public address.',
        'Write down who can update or unpublish it and how visitors can report a problem.',
      ],
      takeaway: 'A public website needs an owner and a maintenance plan, even when an AI created the first draft.',
    },
    guidedStudy: {
      title: 'Complete a launch-readiness walk-through',
      purpose: 'Prepare a safe launch checklist for a small personal or community site.',
      steps: [
        'Review all facts, dates, links, images, and spelling.',
        'Check mobile layout, keyboard access, and readable contrast.',
        'Identify anything that collects data or depends on a third-party service.',
        'Confirm the hosting plan and public/private visibility.',
        'Name the person who will update or remove the site.',
      ],
      debrief: [
        'What should make you pause instead of publishing?',
        'Who should be able to take the site down?',
      ],
    },
    handsOnLab: {
      title: 'Test a website before you share its address',
      tool: 'Use the preview and publishing controls in the builder. Keep the project private unless you have approval to publish.',
      prerequisites: [
        'Have a site draft that uses public or invented material.',
        'Do not add personal data, payment information, or unreviewed legal or medical claims.',
        'Check the current hosting plan and account owner before publishing.',
      ],
      steps: [
        'Test every link and interactive control.',
        'Review the page at phone width and with keyboard navigation.',
        'Ask a second person to find the meeting time and contact information.',
        'Read the host’s publishing and removal instructions.',
        'If approved, publish a small static version and test its public URL; otherwise, document what still needs approval.',
      ],
      checkpoints: [
        'The page contains no private or unapproved data.',
        'The public version matches the approved preview.',
        'You know how to update or unpublish it.',
      ],
    },
    reflection: [
      'What changes when a private draft becomes publicly accessible?',
      'What ongoing task is required after launch?',
    ],
    sources: [
      { label: 'Replit Agent: Create and publish projects', url: 'https://docs.replit.com/features/agent/overview' },
      { label: 'VS Code: Preview, review, and commit an AI-built app', url: 'https://code.visualstudio.com/docs/agents/agents-tutorial' },
    ],
  },
  'vibe-cpp-start': {
    objectives: [
      'Understand what an editor, compiler, and AI coding agent each do.',
      'Use plain language to create and run a first C++ console program.',
      'Recognize that C++ requires a compiler setup even when AI writes the code.',
    ],
    deepDive: [
      {
        heading: 'C++ needs a translator before it can run',
        paragraphs: [
          'A C++ program is text written for a compiler, which checks and translates it into a runnable program. VS Code is the editor and project workspace; its C/C++ extension helps with language features, but the extension is not itself a compiler.',
          'On Windows, the official VS Code setup guide uses a supported compiler toolchain such as MinGW-w64 through MSYS2. Installing and configuring it may take longer than the lesson and can require administrator permission. Ask for help on a managed device instead of bypassing controls.',
        ],
      },
      {
        heading: 'Let AI create the first draft from a behavior brief',
        paragraphs: [
          'Describe what the program should ask, what rules it follows, and what it should display. A beginner can start with a short quiz, a tip calculator, or a number guessing game. Ask the agent to keep the project simple and explain how to build and run it.',
          'You do not have to type C++ syntax to direct the work. You can ask what a file does, what a compiler message means, and how to change one behavior. Avoid asking the agent to run unexplained commands or download unknown files.',
        ],
      },
      {
        heading: 'Build success is the first test, not the last',
        paragraphs: [
          'A successful build means the compiler accepted the program. It does not prove that the answers, score, or behavior are correct. Run the program and compare what happens with your written brief.',
          'C++ programs can access files, run commands, or communicate with other software if they are written to do so. For a first lesson, keep it as a small console program with no internet, no file access, and no system changes.',
        ],
      },
    ],
    workedExample: {
      title: 'Create a three-question quiz',
      scenario: 'A beginner wants a C++ program that asks three general-knowledge questions and counts the correct answers.',
      steps: [
        'Prepare VS Code, its C/C++ extension, and a supported compiler by following the official setup guide.',
        'Ask the AI agent to create a simple console quiz and explain which files it will make.',
        'Build and run the project using the official instructions for the chosen compiler.',
        'Answer the questions correctly and incorrectly to check the score.',
        'Ask the agent to explain one part in everyday language before adding features.',
      ],
      takeaway: 'AI can write the syntax, but the compiler and your real test answers tell you whether the program works.',
    },
    guidedStudy: {
      title: 'Write a behavior brief for a C++ program',
      purpose: 'Plan an application without starting with code.',
      steps: [
        'Choose a small console program such as a quiz, tip calculator, or guessing game.',
        'Write what information the user enters and what result the program shows.',
        'List three ordinary examples and one unusual input.',
        'Ask an AI to describe a plan and explain the C++ files it would create.',
        'Decide what the first run must prove before adding another feature.',
      ],
      debrief: [
        'What part required a compiler rather than only an AI extension?',
        'What would you ask the AI before allowing it to run a command?',
      ],
    },
    handsOnLab: {
      title: 'Build and run your first C++ console program',
      tool: 'Visual Studio Code with the C/C++ extension and a supported compiler. The official Windows walkthrough uses MinGW-w64 through MSYS2.',
      prerequisites: [
        'Install VS Code, the C/C++ extension, and a compiler by following the current official setup guide; allow extra time for setup.',
        'If installation requires administrator permission, ask the device owner. Do not disable security controls.',
        'Use a new empty folder and a tiny program with no files, network access, or system actions.',
      ],
      steps: [
        'Open the empty folder in VS Code and ask the agent to explain how a C++ project is organized.',
        'Describe a three-question quiz and ask the agent to make the smallest version.',
        'Review the files and ask what the build and run actions will do before approving them.',
        'Use the compiler instructions to build and run the program.',
        'Try correct and incorrect answers, then ask for one explanation rather than adding more features immediately.',
      ],
      checkpoints: [
        'The compiler is installed through an approved method and the program builds.',
        'The quiz runs and its score matches your test answers.',
        'You can explain in plain language what the editor, extension, agent, and compiler each contributed.',
      ],
    },
    reflection: [
      'What could go wrong if you ran generated code without knowing what it does?',
      'Which one small change would you ask for next?',
    ],
    sources: [
      { label: 'VS Code: Configure C++ with MinGW on Windows', url: 'https://code.visualstudio.com/docs/cpp/config-mingw' },
      { label: 'Microsoft Learn: Create a console calculator in C++', url: 'https://learn.microsoft.com/en-us/cpp/get-started/tutorial-console-cpp?view=msvc-170' },
      { label: 'VS Code: Complete your first task with an agent', url: 'https://code.visualstudio.com/docs/agents/quickstart' },
    ],
  },
  'vibe-cpp-features': {
    objectives: [
      'Request a C++ change by describing its inputs, rules, and expected output.',
      'Iterate on one feature while preserving a known-working program.',
      'Use examples and unusual inputs as tests for the requested behavior.',
    ],
    deepDive: [
      {
        heading: 'Describe a change as a small user story',
        paragraphs: [
          'Tell the AI who uses the program, what they do, and what should happen next. “After the final score, ask whether to play again; accept only Y or N; explain any other input” is a testable request.',
          'Mention what must stay the same. Ask for one feature at a time and have the AI name the files it plans to change. This limits unintended rewrites and makes the result easier to check.',
        ],
      },
      {
        heading: 'Let examples carry the requirements',
        paragraphs: [
          'Give one expected example for a normal case and one for an unusual case. For a quiz, say what should happen when the player enters a letter instead of a number or chooses to restart.',
          'If the output does not match your example, show the exact input and result. The AI can then compare observed behavior with expected behavior instead of guessing at what “better” means.',
        ],
      },
      {
        heading: 'Protect a working version as you experiment',
        paragraphs: [
          'Before a larger change, save a copy or use source control so you can return to a working state. Ask the agent to explain and summarize its changes before accepting another feature.',
          'Do not add file access, network access, or system commands just to make a small console game more interesting. Every new capability creates more setup and more things you must review.',
        ],
      },
    ],
    workedExample: {
      title: 'Add a replay option to the quiz',
      scenario: 'The first quiz runs, but it exits after the score is shown.',
      steps: [
        'Write the expected interaction in plain language: show the score, ask to play again, and accept Y or N.',
        'Ask the agent to add only that behavior and preserve the existing questions.',
        'Review its file-change summary and ask it to explain the new input handling.',
        'Test Y, N, lowercase input, and an unrelated word.',
        'Ask the agent to fix only the failing case and rerun all four tests.',
      ],
      takeaway: 'Clear examples give a non-programmer a practical way to direct and verify a code change.',
    },
    guidedStudy: {
      title: 'Write a feature request with test examples',
      purpose: 'Turn a broad idea into an incremental, verifiable change.',
      steps: [
        'Choose one new behavior for your program.',
        'State what the user enters and what the program should display.',
        'Write one normal and two unexpected-input examples.',
        'Ask the AI to make only that change and explain it.',
        'Run all three examples and note any difference from your expected result.',
      ],
      debrief: [
        'Which example caught the most important mistake?',
        'What changed outside the feature you requested?',
      ],
    },
    handsOnLab: {
      title: 'Add one feature without losing the working version',
      tool: 'Continue in VS Code with the C++ project from the first course lesson and the same approved compiler.',
      prerequisites: [
        'Start from a version that builds and runs.',
        'Save a copy or create a source-control checkpoint before asking for a bigger edit.',
        'Keep the program local and avoid features that access files, networks, or other system resources.',
      ],
      steps: [
        'Choose one simple feature, such as replay, a difficulty choice, or a final score summary.',
        'Write the expected behavior and three example inputs before prompting.',
        'Ask the agent to change only that feature and explain its plan.',
        'Inspect the file summary, build the program, and run every example.',
        'If something breaks, give the agent the exact expected and observed behavior and request a focused repair.',
      ],
      checkpoints: [
        'The original behavior still works.',
        'The new feature passes the examples you wrote.',
        'You can return to the saved working version if you want to undo the change.',
      ],
    },
    reflection: [
      'How did examples make your request clearer than a feature name alone?',
      'What is one change you should postpone until the program is well understood?',
    ],
    sources: [
      { label: 'VS Code: Agentic coding tutorial', url: 'https://code.visualstudio.com/docs/agents/agents-tutorial' },
      { label: 'VS Code: Configure C++ with MinGW on Windows', url: 'https://code.visualstudio.com/docs/cpp/config-mingw' },
    ],
  },
  'vibe-cpp-debug': {
    objectives: [
      'Use a compiler message and observed behavior to diagnose a C++ problem with AI.',
      'Test ordinary, boundary, and invalid input cases.',
      'Prepare a small C++ project for sharing without distributing unknown or unsafe code.',
    ],
    deepDive: [
      {
        heading: 'Compiler errors are feedback from a tool',
        paragraphs: [
          'A compiler reads the source and reports when it cannot build the program. The message may point to a line or an earlier missing symbol; the first visible line is not always the root cause. Copy the full message and ask the AI to explain its likely meaning before asking for a fix.',
          'A runtime bug is different: the program builds but behaves incorrectly. Describe the exact inputs, what you expected, and what appeared. That lets the agent reason from evidence instead of rewriting everything.',
        ],
      },
      {
        heading: 'Test more than the happy path',
        paragraphs: [
          'Try a normal answer, a wrong answer, empty input, an unexpected word, and a boundary value. For a score, check zero correct and all correct. For a replay option, try both choices and an invalid response.',
          'A passing build does not prove these behaviors are correct. Keep your expected outputs written down and compare them directly with what the program prints.',
        ],
      },
      {
        heading: 'Share the project with a simple run guide',
        paragraphs: [
          'A beginner-friendly handoff says what the program does, what tools are needed, how to build and run it, and which behaviors you tested. Keep the guide with the source files and the known compiler instructions.',
          'Do not send an executable to others until you know what it does and have scanned it using trusted tools. For a learning project, sharing the source and the steps is often safer than distributing a binary.',
        ],
      },
    ],
    workedExample: {
      title: 'Fix a quiz that miscounts answers',
      scenario: 'The quiz builds and runs, but the final score is higher than the number of correct answers.',
      steps: [
        'Write the expected score for three specific answer combinations.',
        'Run the same inputs and record the actual output.',
        'Ask the agent to explain the scoring behavior and inspect the relevant code before changing it.',
        'Request a minimal correction and ask the agent to preserve all questions.',
        'Build again and repeat every score test, including zero and all correct.',
      ],
      takeaway: 'A concrete failing example is more useful than a vague request to “fix the code.”',
    },
    guidedStudy: {
      title: 'Create a mini test card for your program',
      purpose: 'Record a small set of checks that can be repeated after future changes.',
      steps: [
        'List three normal inputs and the expected outputs.',
        'Add two unusual inputs and decide how the program should respond.',
        'Run the tests and mark each as pass, fail, or unclear.',
        'Ask the AI to investigate one failure and explain its suggested fix.',
        'Repeat all tests after the change.',
      ],
      debrief: [
        'Which test should always be run after a new change?',
        'What needs to be included so another beginner can run the program?',
      ],
    },
    handsOnLab: {
      title: 'Use a failing test to guide an AI repair',
      tool: 'VS Code, its approved C++ compiler, and the same simple quiz or calculator from the previous course lessons.',
      prerequisites: [
        'Keep a copy of the last version that built successfully.',
        'Use only code you created for this lesson or a trusted tutorial.',
        'Do not approve commands that delete files, install unknown software, or access unrelated folders.',
      ],
      steps: [
        'Run three test cases and write the expected and actual output for each.',
        'Choose one failing case and give the exact input and output to the AI agent.',
        'Ask it to explain the cause and propose a minimal fix before editing.',
        'Review the changed-file summary, then build and rerun the failing case.',
        'Repeat the full test card and write a short run guide for another person.',
      ],
      checkpoints: [
        'You can distinguish a build error from a program that runs but behaves incorrectly.',
        'The repaired program passes the recorded test cases.',
        'The project includes enough instructions for someone else to run it safely.',
      ],
    },
    reflection: [
      'What made the AI’s diagnosis easier to verify?',
      'When would you ask a more experienced person to review generated C++?',
    ],
    sources: [
      { label: 'VS Code: Configure C++ with MinGW on Windows', url: 'https://code.visualstudio.com/docs/cpp/config-mingw' },
      { label: 'Microsoft Learn: Build and troubleshoot a C++ console app', url: 'https://learn.microsoft.com/en-us/cpp/get-started/tutorial-console-cpp?view=msvc-170' },
    ],
  },
}
