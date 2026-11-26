import type { GuideSource, LessonGuide } from './lessonGuides.js'

const checkedOn = 'Checked November 2026'

const src = {
  agentforcePricing: { label: 'Salesforce: Agentforce pricing, Flex Credits, and worked examples', url: 'https://www.salesforce.com/agentforce/pricing/' },
  helpAgent: { label: 'Salesforce News: Agentforce Help Agent and pay-per-resolution pricing', url: 'https://www.salesforce.com/news/stories/agentforce-help-agent-announcement/' },
  roiCalculator: { label: 'Salesforce: Agentforce for Service ROI calculator', url: 'https://www.salesforce.com/service/resources/agentforce-roi-calculator/' },
  maturityModel: { label: 'Salesforce: the Agentic Maturity Model', url: 'https://www.salesforce.com/blog/agentic-maturity/' },
  developerEdition: { label: 'Salesforce Developers: free Developer Edition with Agentforce and Data 360', url: 'https://developer.salesforce.com/signup' },
  agentExchange: { label: 'Salesforce: the new unified AgentExchange', url: 'https://agentexchange.salesforce.com/new' },
  partnerFaq: { label: 'Salesforce Help: partner program revenue-share FAQ', url: 'https://help.salesforce.com/s/articleView?id=000394757' },
  securityReview: { label: 'Salesforce Help: AgentExchange security review fee', url: 'https://help.salesforce.com/s/articleView?id=005467094' },
  copilotStudio: { label: 'Microsoft: Copilot Studio and Microsoft 365 Copilot pricing', url: 'https://www.microsoft.com/en-us/copilot/pricing/copilot-studio' },
  microsoftMarketplace: { label: 'Microsoft Learn: Marketplace transaction capabilities and store fee', url: 'https://learn.microsoft.com/en-us/partner-center/marketplace-offers/marketplace-commercial-transaction-capabilities-and-considerations' },
  awsMarketplace: { label: 'AWS: AWS Marketplace listing fees', url: 'https://docs.aws.amazon.com/marketplace/latest/userguide/listing-fees.html' },
  fin: { label: 'Intercom Fin: outcome-based pricing and billing rules', url: 'https://fin.ai/help/en/articles/13975800-fin-pricing-outcomes' },
  stripeAi: { label: 'Stripe: usage-based billing for AI companies', url: 'https://stripe.com/resources/more/ai-companies-and-usage-based-billing' },
  stripeTokens: { label: 'Stripe Docs: token billing for AI products', url: 'https://docs.stripe.com/billing/token-billing' },
  ftc: { label: 'FTC: Operation AI Comply, crackdown on deceptive AI claims', url: 'https://www.ftc.gov/news-events/news/press-releases/2024/09/ftc-announces-crackdown-deceptive-ai-claims-schemes' },
} satisfies Record<string, GuideSource>

export const monetizationLessonGuides: Record<string, LessonGuide> = {
  'ai-value-map': {
    objectives: [
      'Name the four main routes by which AI creates financial value, and identify the buyer and proof for each.',
      'Use Salesforce’s Agentic Maturity Model to match a use case to a realistic level of autonomy and risk.',
      'Turn one candidate use case into a measurable value hypothesis with a baseline you can prove.',
    ],
    deepDive: [
      {
        heading: 'Four routes from AI to money',
        paragraphs: [
          'Most successful AI monetization follows one of four routes. Cost and time savings: an agent answers routine questions, drafts summaries, or routes cases so people can spend time on harder work. Revenue growth: faster quotes, better lead follow-up, personalized offers, or fewer customers leaving. New AI products or features: a paid add-on, an agent sold in a marketplace, or an API priced by usage. AI services: helping other organizations plan, build, govern, and run agents, which is how many Salesforce, Microsoft, and AWS partners earn revenue.',
          'Each route has a different buyer and proof. Operations or finance leaders usually approve savings, measured against an operations baseline. Growth is proven with conversion, deal size, or retention data. A product is proven when customers keep paying after the novelty fades, and a service when the outcomes it delivers lead to repeat engagements. Name the route first; it determines what you measure and how you price.',
        ],
      },
      {
        heading: 'Match ambition to maturity',
        paragraphs: [
          'Salesforce’s Agentic Maturity Model is a useful, vendor-published framework for sizing ambition. Level 0 covers fixed rules and repetitive tasks, such as basic chatbots. Level 1 agents retrieve information and recommend actions. Level 2 agents orchestrate simple tasks in one domain, such as checking an order or updating a record. Level 3 agents orchestrate complex workflows across several domains with harmonized data. Level 4 is multi-agent orchestration across different systems, with supervision.',
          'Higher levels can create more value but need cleaner data, tighter permissions, more testing, and more oversight. For a first monetization project, a Level 1 or Level 2 use case with high volume and low risk is usually easier to prove and price than an ambitious multi-agent system. Examples include order status, appointment changes, and internal policy questions.',
        ],
      },
      {
        heading: 'Write a value hypothesis and measure the baseline',
        paragraphs: [
          'A value hypothesis connects one AI capability to one business metric: “If an agent resolves 60% of order-status questions without staff help, we will return about 50 staff hours a month and answer customers in seconds instead of hours.” It must be specific enough to be proven wrong. Avoid vague promises such as “AI will transform service.”',
          'Measure the baseline before launch: monthly volume, average handling minutes, fully loaded cost per hour, current resolution time, error or rework rate, and customer satisfaction. Keep two to four weeks of data if you can. The baseline later supports the ROI case, the price, and any public claim you make, and it tells you when the project is not working.',
        ],
      },
    ],
    workedExample: {
      title: 'Size the bike shop’s order-status opportunity',
      scenario: 'An online bike shop wants to know whether an AI agent for order-status questions is worth building or buying, and what it might be worth.',
      steps: [
        'Export one month of support messages and tag them by topic: order status accounts for 1,200 of 2,000 messages.',
        'Time a sample: staff spend about four minutes per order-status message, or about 80 hours a month.',
        'Apply an illustrative fully loaded staff cost of $30 an hour: the current cost is about $2,400 a month, or $2 per message.',
        'Write the hypothesis: an agent that resolves 75% of these messages returns about 60 hours, worth about $1,800 a month.',
        'Check maturity: looking up an order is a Level 2, single-domain action, so it needs read-only access to order data and a human fallback.',
        'Set a ceiling: the AI should cost well below $1,800 a month, including setup, to leave a clear return.',
      ],
      takeaway: 'The value is the measured staff time and faster answers, not the presence of AI. The baseline also sets an upper bound on what the solution should cost.',
    },
    guidedStudy: {
      title: 'Map AI value in an organization you know',
      purpose: 'Practice spotting work that could be monetized and turning it into a testable hypothesis.',
      steps: [
        'Choose a workplace, club, school office, or small business you know well, using only general, non-confidential knowledge.',
        'List ten repetitive tasks and estimate the monthly volume and minutes for each.',
        'Label each task with a route: save cost, grow revenue, new product, or service.',
        'Assign a maturity level from 0 to 4, and mark tasks that touch money, health, legal matters, or personal data as high-risk.',
        'Pick the high-volume, low-risk task with the clearest metric and write a one-sentence value hypothesis.',
        'List the baseline data you would need and who would own it.',
      ],
      debrief: [
        'Which task had the largest value but the highest risk, and why did you not choose it first?',
        'Is your metric something a finance leader would accept?',
        'What result would prove your hypothesis wrong?',
      ],
    },
    handsOnLab: {
      title: 'Build an AI value map spreadsheet',
      tool: 'A spreadsheet (Excel, Google Sheets, or Numbers) and, optionally, an approved AI assistant to suggest tasks. All numbers can be fictional.',
      prerequisites: [
        'Describe any real organization only from public or general knowledge; use fictional numbers if you are unsure.',
        'Do not paste confidential customer, employee, or financial data into an AI assistant.',
        'Keep the Agentic Maturity Model levels from this lesson visible while you work.',
      ],
      steps: [
        'Create columns: Task, Route, Monthly volume, Minutes per task, Cost per hour, Monthly cost, Maturity level, Risk, and Metric.',
        'Enter at least eight tasks. Ask an AI assistant for more candidate tasks for this type of organization, and keep only the realistic ones.',
        'Calculate Monthly cost as volume × minutes ÷ 60 × cost per hour.',
        'Add an Expected automation % column with a conservative estimate, and calculate Monthly value as monthly cost × automation %.',
        'Sort by monthly value, filter out high-risk rows, and highlight the top two remaining candidates.',
        'For the top candidate, write a value hypothesis and list the baseline measurements in a notes tab.',
        'Add a Maximum AI budget cell set to 30% of monthly value, an illustrative rule of thumb you can change, to protect a clear return.',
      ],
      checkpoints: [
        'Every task has a route, metric, maturity level, and risk rating.',
        'Your top candidate is high-volume, measurable, and low or medium risk.',
        'The hypothesis names a number that could be proven wrong.',
        'The AI budget ceiling comes from measured value, not from a vendor’s price list.',
      ],
    },
    keyFigures: {
      title: 'Data to anchor the value conversation',
      asOf: checkedOn,
      note: 'Vendor-reported results describe the vendor’s own deployment. Treat them as evidence of what is possible, not as a forecast for your organization.',
      items: [
        { value: 'Levels 0–4', label: 'Salesforce Agentic Maturity Model', detail: 'From fixed-rule chatbots (Level 0) to multi-agent orchestration (Level 4). First projects usually start at Level 1 or 2.', source: src.maturityModel },
        { value: '4.3M', label: 'Inquiries handled on Salesforce’s help site', detail: 'Salesforce reports that Agentforce handled 4.3 million inquiries on help.salesforce.com and resolved about 70% of them.', source: src.helpAgent },
        { value: '$0', label: 'Salesforce Foundations list price', detail: 'Includes builder tools such as Agentforce Builder and Prompt Builder; agent usage is billed separately, for example through Flex Credits.', source: src.agentforcePricing },
        { value: 'Free', label: 'Developer Edition with Agentforce and Data 360', detail: 'A non-production Salesforce org for learning and prototyping agents before any purchase.', source: src.developerEdition },
      ],
    },
    reflection: [
      'Which of the four routes best fits your skills or organization?',
      'What baseline could you start measuring this week?',
      'Where would AI create value but also unacceptable risk?',
    ],
    sources: [src.maturityModel, src.helpAgent, src.roiCalculator, src.developerEdition, src.agentforcePricing],
  },

  'ai-pricing-models': {
    objectives: [
      'Explain seat, usage, outcome, and hybrid pricing with current published market examples.',
      'Calculate the crossover point between two pricing models.',
      'Choose a value metric that customers can predict and that rises with the value they receive.',
    ],
    deepDive: [
      {
        heading: 'Seats and subscriptions: simple to buy, risky to serve',
        paragraphs: [
          'Per-user pricing charges a fixed monthly fee for each person who can use the AI. It is familiar to buyers and easy to budget. Microsoft lists Microsoft 365 Copilot at $30 per user per month, and Salesforce lists Agentforce add-ons at $125 per user per month for unmetered employee use, with industry add-ons at $150.',
          'The risk sits with the seller. Every AI request has a cost, so a small group of heavy users can wipe out the margin on an entire account. Seat plans therefore often include fair-use limits, credits, or higher tiers. Seats work best when usage per person is fairly predictable and the AI is part of daily work.',
        ],
      },
      {
        heading: 'Usage and credits: price follows consumption',
        paragraphs: [
          'Usage pricing charges for each unit consumed: tokens, credits, actions, documents, or minutes. Salesforce Flex Credits cost $500 per 100,000 credits; a standard Agentforce action uses 20 credits ($0.10) and a voice action uses 30 credits ($0.15). Microsoft Copilot Studio bills Copilot Credits through pre-purchased commit units, which Microsoft says can save up to 20%, or through pay-as-you-go.',
          'Usage pricing keeps the seller’s margin stable because revenue rises with cost. The buyer’s risk is an unexpected bill. Good usage plans include a cost estimator, prepaid or committed tiers, live dashboards, alerts, and hard caps. Salesforce, for example, offers pre-purchase, pre-commit, and pay-as-you-go buying models and tracks consumption in a Digital Wallet.',
        ],
      },
      {
        heading: 'Outcomes and hybrids: pay for results',
        paragraphs: [
          'Outcome pricing charges only when the AI delivers a defined result. Intercom Fin charges $0.99 per outcome (a resolution or a configured procedure handoff) on a $49 monthly base plan that includes 50 resolutions, and it does not charge when a customer asks for a human. Salesforce lists its Help Agent at $2 per resolution and says customers are not charged when someone asks for a human or gives negative feedback.',
          'Outcome pricing aligns incentives, but it depends on a precise, auditable definition. Fin, for example, counts an “assumed resolution” when a customer leaves without asking for more help, and charges at most once per conversation. Many current plans are hybrids: a platform fee for predictability, included usage, overage rates, and sometimes an outcome component. When comparing vendors, read the definition of the billable unit before you compare prices.',
        ],
      },
    ],
    workedExample: {
      title: 'Find the crossover between per-action and per-conversation pricing',
      scenario: 'A team is comparing a price of $0.10 per action with a price of $2 per conversation for a customer-service agent.',
      steps: [
        'Express both prices per conversation: per-action cost = actions × $0.10; per-conversation cost = $2.',
        'Set them equal: actions × $0.10 = $2, so the crossover is 20 actions per conversation.',
        'Run 50 realistic test conversations and count the actions: the median is 3 and the 95th percentile is 9.',
        'At 3 actions, per-action pricing costs $0.30 per conversation, 85% less than $2.',
        'Check the tail: even the 95th percentile (9 actions, $0.90) stays well below the crossover.',
        'Decide that per-action pricing is cheaper for this workload, and revisit the decision if conversations become longer or more complex.',
      ],
      takeaway: 'Compare pricing models in the same unit, using real usage distributions rather than averages alone.',
    },
    guidedStudy: {
      title: 'Compare three price models for one product',
      purpose: 'See how the same AI product looks to buyers and sellers under different price metrics.',
      steps: [
        'Pick a fictional AI product, such as a meeting-notes assistant or an invoice-reading agent.',
        'Define three customer types (light, typical, and heavy) with monthly task counts for each.',
        'Propose a seat price, a usage price, and an outcome price.',
        'Calculate what each customer type pays under each model.',
        'Assume a cost to serve per task and calculate your margin on each customer under each model.',
        'Choose the model that is fair to light users, profitable on heavy users, and easy to explain.',
      ],
      debrief: [
        'Which model created the biggest gap between light and heavy customers?',
        'Which billable unit would be easiest for a customer to audit?',
        'What cap or included allowance would make your preferred model safer?',
      ],
    },
    handsOnLab: {
      title: 'Build a pricing comparison model',
      tool: 'A spreadsheet and the official pricing pages listed in Sources. Use fictional product numbers.',
      prerequisites: [
        'Open the current pricing pages: prices change, and the figures in this lesson are a dated snapshot.',
        'Decide on one product and one candidate billable unit before you start.',
        'Keep official prices and your own assumptions in separate, clearly labeled cells.',
      ],
      steps: [
        'Create a Customers table with light, typical, and heavy users, including tasks per month and actions per task.',
        'Add an Inputs block: seat price, price per action, price per conversation, price per outcome, and success rate.',
        'Calculate each customer’s monthly bill under seat, per-action, per-conversation, and per-outcome pricing.',
        'Add the crossover formula: price per conversation ÷ price per action = break-even actions per conversation.',
        'Add a hybrid option: a base fee that includes an allowance, plus an overage price.',
        'Chart the monthly bill for each customer type under each model.',
        'Write two sentences recommending a model, including the cap or allowance that protects the buyer.',
      ],
      checkpoints: [
        'Official figures show their source and the date you checked them; assumptions are labeled as assumptions.',
        'The crossover calculation matches a manual check.',
        'The heavy customer is not loss-making under your recommended model.',
        'The recommendation explains the billable unit in plain language.',
      ],
    },
    keyFigures: {
      title: 'Published AI prices to compare',
      asOf: checkedOn,
      note: 'List prices in U.S. dollars from vendor pages at the time of writing. Vendors change pricing often, and discounts, minimums, and regional terms apply, so verify before you rely on them.',
      items: [
        { value: '$0.10', label: 'Salesforce Agentforce standard action', detail: '20 Flex Credits, which cost $500 per 100,000. A voice action uses 30 credits ($0.15).', source: src.agentforcePricing },
        { value: '$125', label: 'Agentforce add-on, per user per month', detail: 'For unmetered employee use. Industry add-ons are listed at $150 per user per month.', source: src.agentforcePricing },
        { value: '$0.99', label: 'Intercom Fin, per outcome', detail: 'On a $49 monthly base plan that includes 50 resolutions; no charge when the customer asks for a human.', source: src.fin },
        { value: '$30', label: 'Microsoft 365 Copilot, per user per month', detail: 'Copilot Studio is credit-based: pre-purchased commit units (up to 20% savings) or pay-as-you-go.', source: src.copilotStudio },
      ],
    },
    reflection: [
      'Which billable unit best reflects the value your idea creates?',
      'How would a customer predict next month’s bill under your model?',
      'What would you do if your model provider doubled its price?',
    ],
    sources: [src.agentforcePricing, src.copilotStudio, src.fin, src.helpAgent],
  },

  'salesforce-agentforce-value': {
    objectives: [
      'Read Salesforce’s Agentforce pricing and estimate a use case’s monthly cost from actions, credits, and volume.',
      'Compare Flex Credits, per-user add-ons, and pay-per-resolution pricing for a specific workload.',
      'Build an ROI estimate from Salesforce’s published examples and your own baseline, including the costs those examples leave out.',
    ],
    deepDive: [
      {
        heading: 'The Agentforce pricing menu',
        paragraphs: [
          'Salesforce publishes several ways to pay for Agentforce. Salesforce Foundations is listed at $0 and includes builder tools. Flex Credits pay for consumption: $500 buys 100,000 credits, a standard action uses 20 credits ($0.10), and a voice action uses 30 ($0.15). Per-user add-ons ($125 per user per month, or $150 for industry add-ons) cover unmetered employee use. An Agentforce user license is listed at $5 per user per month and requires Flex Credits. Customer conversations can also be priced at $2 each, and the Help Agent at $2 per resolution.',
          'Salesforce offers three buying models: pre-purchase (buy credits up front), pre-commit (commit to an amount and true up at the end of the term), and pay-as-you-go. Consumption is tracked in a Digital Wallet. Choose the buying model after a pilot shows real usage, because committing before you know your volume risks unused credits or a surprise true-up.',
        ],
      },
      {
        heading: 'Estimate cost the way Salesforce does',
        paragraphs: [
          'Salesforce’s pricing page uses a simple method: count the actions one interaction needs, multiply by 20 credits, then multiply by monthly volume. Its published examples include an order-status agent (2 actions, $0.20 per conversation; 20 a day for 30 days is 24,000 credits, about $120 a month) and case management (3 actions, $0.30; 100 users handling 3 cases a day for 20 days is about $1,800 a month). They also include field service (5 actions, $0.50; 10 reps, 3 jobs a day, 20 days is about $300) and IT onboarding (1 action, $0.10; 20 employees asking 5 questions is $10).',
          'These examples exclude Data 360 and other costs. A full estimate also includes implementation and integration work, admin time to maintain topics and actions, knowledge-article upkeep, testing, and human escalation. Salesforce provides an Agentforce ROI calculator, and a free Developer Edition org with Agentforce and Data 360 lets you prototype an agent and count its actions before buying anything.',
        ],
      },
      {
        heading: 'Turn cost into value, then choose the model',
        paragraphs: [
          'Value comes from the outcome, not the action. For service, that means resolved conversations multiplied by the cost of a human-handled contact, plus faster answers and better satisfaction. Salesforce reports that Agentforce on its own help site handled 4.3 million inquiries and resolved about 70%. Treat that as a vendor’s result on its own data; your rate depends on your knowledge quality, integrations, and mix of questions.',
          'Next, compare models for the same workload. Flex Credits suit variable, customer-facing volume. Per-user add-ons suit employees who rely on agents all day: at $0.30 per case, 100 users would need about 41,700 cases a month before $125-per-user add-ons became cheaper. Pay-per-resolution moves performance risk to the vendor, because you pay only for successful outcomes, but $2 per resolution equals the cost of 20 standard actions, so compare carefully.',
        ],
      },
    ],
    workedExample: {
      title: 'Estimate an Agentforce case-summary agent for a service team',
      scenario: 'A 100-person service team already uses Salesforce and wants an agent that summarizes cases, suggests replies, and updates fields. This mirrors Salesforce’s published case-management example.',
      steps: [
        'Count the actions per case: summarize, draft a reply, and update fields make 3 standard actions, or 60 Flex Credits ($0.30).',
        'Estimate volume: 100 agents × 3 cases a day × 20 workdays = 6,000 cases a month.',
        'Calculate consumption cost: 6,000 × $0.30 = $1,800 a month, before Data 360 and implementation.',
        'Compare per-user add-ons: 100 × $125 = $12,500 a month, so Flex Credits cost far less at this volume.',
        'Estimate value: if each case saves 5 minutes at an illustrative $36 an hour, the saving is $3 per case, or $18,000 a month at full adoption.',
        'Discount for reality: at 50% adoption in the first quarter, value is about $9,000 a month against $1,800 plus setup costs.',
        'Plan a 30-day pilot with 10 agents, track actions per case in the Digital Wallet, then choose between pay-as-you-go and pre-commit.',
      ],
      takeaway: 'Credit math gives you the cost, and your baseline gives you the value. A small pilot reveals the real number of actions per case before you commit to a purchase.',
    },
    guidedStudy: {
      title: 'Price two Agentforce use cases from the official examples',
      purpose: 'Practice reading a real vendor pricing model and adapting it to a different organization.',
      steps: [
        'Open the Agentforce pricing page and find the Flex Credit rate and the worked examples.',
        'Recalculate the order-status and field-service examples yourself to confirm the math.',
        'Adapt each example to an organization you know by changing the volume, actions, or workdays.',
        'List three costs that the official examples exclude.',
        'Estimate the value of one successful interaction for each use case.',
        'Decide which option (Flex Credits, a per-user add-on, or per-resolution pricing) fits each case, and explain why.',
      ],
      debrief: [
        'Did your recalculation match Salesforce’s numbers? If not, which assumption differed?',
        'Which excluded cost would most change the decision?',
        'What usage data would you need before choosing pre-commit?',
      ],
    },
    handsOnLab: {
      title: 'Estimate, prototype, and price an Agentforce use case',
      tool: 'The calculator in this lesson, a spreadsheet, and optionally a free Salesforce Developer Edition org with Agentforce and Data 360. Product and menu names change, so follow current Salesforce documentation.',
      prerequisites: [
        'Practice with sample data in a Developer Edition org; never connect production customer data.',
        'Keep the Agentforce pricing page open so you can confirm current rates.',
        'Pick one use case: order status, appointment changes, case summaries, or internal policy questions.',
      ],
      steps: [
        'Load the order-status preset in the calculator and confirm that it shows about $120 a month, matching Salesforce’s example.',
        'Replace the resolution rate and the value per resolution with your own baseline assumptions, and note how the ROI changes.',
        'Load the two case-management presets and compare Flex Credits with per-user add-ons; raise tasks per month until the cheaper option changes.',
        'Optional: in a Developer Edition org, create a test agent from a template and run five test conversations, recording the actions each one uses.',
        'Enter your measured average actions per task in the calculator and recalculate the cost.',
        'Add a fixed monthly cost for implementation, maintenance, and data work, spread over 12 months.',
        'Write a one-paragraph recommendation covering the use case, pricing option, buying model, pilot length, and the metric that would stop the project.',
      ],
      checkpoints: [
        'Your recalculated example matches the official math or explains the difference.',
        'The cost includes at least one item beyond Flex Credits.',
        'The value uses a stated baseline and a realistic resolution or adoption rate.',
        'The recommendation names a buying model and a stop condition.',
      ],
    },
    keyFigures: {
      title: 'Salesforce Agentforce pricing data',
      asOf: checkedOn,
      note: 'Salesforce states that pricing is subject to change and that its examples exclude Data 360 and other costs. Confirm current rates and contract terms with Salesforce.',
      items: [
        { value: '$500', label: 'Per 100,000 Flex Credits', detail: 'A standard action uses 20 credits ($0.10); a voice action uses 30 credits ($0.15).', source: src.agentforcePricing },
        { value: '$120/mo', label: 'Salesforce’s order-status example', detail: '2 actions per conversation × 20 conversations a day × 30 days = 24,000 credits.', source: src.agentforcePricing },
        { value: '$2', label: 'Per Help Agent resolution', detail: 'Pay-per-resolution pricing; Salesforce says there is no charge when a customer asks for a human or gives negative feedback.', source: src.helpAgent },
        { value: '70%', label: 'Resolved on Salesforce’s help site', detail: 'Salesforce reports that Agentforce handled 4.3 million inquiries on help.salesforce.com and resolved about 70%.', source: src.helpAgent },
      ],
    },
    calculator: {
      title: 'Agentforce cost and ROI calculator',
      intro: 'Start with Salesforce’s published examples, then replace the assumptions with your own. A standard action costs $0.10 (20 Flex Credits). Results are estimates, not quotes.',
      presets: [
        {
          id: 'agentforce-order-status',
          label: 'Order-status agent',
          note: 'Volume and credit cost follow Salesforce’s published example: 20 conversations a day for 30 days at 2 actions each. The 70% resolution rate and the $4 value per resolved conversation are illustrative assumptions; replace them with your baseline.',
          inputs: { tasksPerMonth: 600, successRate: 70, actionsPerTask: 2, costPerAction: 0.1, otherCostPerTask: 0, fixedMonthlyCost: 0, pricingModel: 'internal', price: 0, seats: 0, valuePerSuccess: 4 },
        },
        {
          id: 'agentforce-cases-credits',
          label: 'Case management on Flex Credits',
          note: 'Salesforce’s example: 100 users × 3 cases a day × 20 days, at 3 actions ($0.30) per case. The 90% success rate and the $3 saving per case (5 minutes at $36 an hour) are illustrative.',
          inputs: { tasksPerMonth: 6000, successRate: 90, actionsPerTask: 3, costPerAction: 0.1, otherCostPerTask: 0, fixedMonthlyCost: 0, pricingModel: 'internal', price: 0, seats: 0, valuePerSuccess: 3 },
        },
        {
          id: 'agentforce-cases-add-ons',
          label: 'Same team on per-user add-ons',
          note: 'The same 100 users on $125-per-user add-ons for unmetered employee use: a fixed $12,500 a month with no per-action charge. Raise tasks per month to see when add-ons beat Flex Credits.',
          inputs: { tasksPerMonth: 6000, successRate: 90, actionsPerTask: 3, costPerAction: 0, otherCostPerTask: 0, fixedMonthlyCost: 12500, pricingModel: 'internal', price: 0, seats: 0, valuePerSuccess: 3 },
        },
      ],
    },
    reflection: [
      'Which Agentforce pricing option would your finance team find easiest to approve?',
      'What would you need to measure in a pilot before choosing pre-commit?',
      'Which part of your value estimate is weakest, and how could you test it?',
    ],
    sources: [src.agentforcePricing, src.helpAgent, src.roiCalculator, src.developerEdition],
  },

  'ai-unit-economics': {
    objectives: [
      'Calculate the cost to serve per task and per successful outcome, including the costs teams often forget.',
      'Compute gross margin, break-even price, and the share of customer value you capture.',
      'Plan metering, usage limits, and billing so that revenue keeps pace with cost.',
    ],
    deepDive: [
      {
        heading: 'Build the cost-to-serve stack',
        paragraphs: [
          'List every cost that scales with use: model tokens or platform credits, tool and API calls, search or retrieval, storage, human review or escalation, payment-processing or marketplace fees, and support. Then list fixed monthly costs: hosting, monitoring, licenses, and the time spent maintaining prompts, knowledge, and evaluations. Cost per task = (variable costs + fixed costs) ÷ tasks.',
          'Do not hard-code model prices in your plan. Look up the current rate card for the exact model and region, multiply by the tokens or actions you measure per task, and record the date. Rate cards change, models are retired, and a longer prompt or an extra tool call can double the cost per task without anyone noticing.',
        ],
      },
      {
        heading: 'Margin, break-even, and value share',
        paragraphs: [
          'Gross margin = (revenue − cost to serve) ÷ revenue. Break-even price = total cost ÷ billable units. With outcome pricing, the billable units are successful outcomes, so cost per outcome = total cost ÷ (tasks × success rate). A 50% success rate doubles the cost of each billable outcome, which is why quality improvements are also margin improvements.',
          'Check the customer side too. Value created = successful tasks × what each one is worth to the customer. If your price captures a modest share of that value, the customer keeps a clear saving and the purchase is easy to justify. If the price approaches the value created, expect churn or pressure for discounts. The calculator in this lesson shows both sides.',
        ],
      },
      {
        heading: 'Meter, cap, and bill usage',
        paragraphs: [
          'Usage-based billing needs reliable metering. Stripe describes a flow in which usage events feed meters, which roll up into invoices, and its token-billing tools support usage-based prices, fixed fees with included usage, credit packs, and hybrids. A common pattern is to reserve the expected cost before an AI action runs and settle the actual amount afterwards, so balances cannot go negative.',
          'Protect both sides with controls: per-customer usage dashboards, alerts at 50%, 80%, and 100% of budget, hard caps or approval before overage, and rate limits on expensive actions. Record cost and revenue per customer each month. When a model or rate card changes, rerun the unit economics before customers notice a slowdown or you discover a loss.',
        ],
      },
    ],
    workedExample: {
      title: 'Price an outcome-based support agent',
      scenario: 'A fictional startup sells a support agent to online stores and charges only for resolved conversations.',
      steps: [
        'Measure the cost per conversation: 4 actions × $0.05 plus $0.02 of other variable costs = $0.22.',
        'At 10,000 conversations a month, variable cost is $2,200; adding $1,500 of fixed costs brings the total to $3,700.',
        'With a 60% resolution rate there are 6,000 billable outcomes, so each outcome costs about $0.62.',
        'At $1.50 per outcome, revenue is $9,000 and gross margin is about 59%.',
        'Check customer value: if a human-handled contact costs a store $6, 6,000 resolutions are worth $36,000, so the store keeps about $27,000 of value.',
        'Stress-test it: if the resolution rate falls to 40%, revenue drops to $6,000 and margin to about 38%.',
      ],
      takeaway: 'With outcome pricing, quality is a financial variable. Track resolution rate as closely as cost per action.',
    },
    guidedStudy: {
      title: 'Stress-test a pricing plan',
      purpose: 'Learn which assumptions break an AI business model first.',
      steps: [
        'Load the outcome-priced preset in the calculator and write down revenue, cost, and margin.',
        'Lower the success rate in 10-point steps and note where margin falls below your comfort level.',
        'Double the cost per action to simulate a pricier model and record the new break-even price.',
        'Load the two seat-priced presets and compare the typical and power-user versions.',
        'Change one input to fix the power-user loss: the price, a usage cap, or fewer actions per task.',
        'Write down the two assumptions that matter most and how you would monitor each.',
      ],
      debrief: [
        'Which input moved margin the most: price, success rate, or cost per action?',
        'How much customer value did you leave on the table, and was that intentional?',
        'Which metric would you put on a weekly dashboard?',
      ],
    },
    handsOnLab: {
      title: 'Model three AI business scenarios with the calculator',
      tool: 'The interactive calculator in this lesson and a spreadsheet for recording scenarios. All preset figures are fictional unless stated otherwise.',
      prerequisites: [
        'Read the cost-stack and margin ideas in this lesson.',
        'Have a current rate card open if you want to replace the fictional cost per action with a real one.',
        'Create a spreadsheet with one row per scenario and columns for inputs and results.',
      ],
      steps: [
        'Load each preset and record revenue, cost, gross margin, break-even price, and customer net value.',
        'For the outcome-priced agent, find the lowest success rate at which margin stays above 40%.',
        'For the seat-priced copilot, find the most tasks per month it can handle before the plan loses money.',
        'Design a hybrid fix for the power-user case, such as a higher tier or an included allowance with overage, and model it with the per-task or flat options.',
        'Replace the fictional cost per action with a figure from a current rate card, or Agentforce’s $0.10 per action, and note the date.',
        'Add a marketplace or payment fee to the other cost per task and see how margin changes.',
        'Write a pricing recommendation that names the billable unit, price, included allowance, cap, and the metric you would monitor.',
      ],
      checkpoints: [
        'Every scenario records its inputs so another person could reproduce it.',
        'You found at least one break-even or threshold value, not just a single result.',
        'The recommendation protects margin on heavy users.',
        'The customer still keeps a clear share of the value created.',
      ],
    },
    keyFigures: {
      title: 'Billing and metering reference points',
      asOf: checkedOn,
      note: 'Fees and features vary by country, plan, and contract. Check the current documentation before you design a billing system.',
      items: [
        { value: '$0.10', label: 'Agentforce standard action', detail: 'A published per-action price you can use as a real-world benchmark for cost per action.', source: src.agentforcePricing },
        { value: '$0.99', label: 'Fin price per outcome', detail: 'Charged at most once per conversation, and only for resolutions or configured procedure handoffs.', source: src.fin },
        { value: '4 models', label: 'Stripe token-billing options', detail: 'Usage-based pricing, fixed fees with included usage, credit packs, and hybrids.', source: src.stripeTokens },
        { value: '3%', label: 'Common marketplace fee for SaaS', detail: 'Microsoft lists a 3% standard store fee, and AWS lists 3% for public SaaS offers. Include fees in your cost per task.', source: src.microsoftMarketplace },
      ],
    },
    calculator: {
      title: 'AI unit-economics calculator',
      intro: 'Choose a preset or enter your own numbers. Change one input at a time to see which assumption matters most. The presets are fictional examples for learning.',
      presets: [
        {
          id: 'outcome-support-agent',
          label: 'Outcome-priced support agent',
          note: 'Fictional startup: $1.50 per resolved conversation, 4 actions at $0.05, and $1,500 of fixed monthly costs. Each resolution is worth $6 to the customer because it replaces a human-handled contact.',
          inputs: { tasksPerMonth: 10000, successRate: 60, actionsPerTask: 4, costPerAction: 0.05, otherCostPerTask: 0.02, fixedMonthlyCost: 1500, pricingModel: 'per-outcome', price: 1.5, seats: 0, valuePerSuccess: 6 },
        },
        {
          id: 'seat-copilot-typical',
          label: 'Seat-priced team copilot',
          note: 'Fictional: 25 seats at $40, with a typical 200 tasks per user each month. Each successful task saves the customer about $2 of time.',
          inputs: { tasksPerMonth: 5000, successRate: 85, actionsPerTask: 3, costPerAction: 0.02, otherCostPerTask: 0, fixedMonthlyCost: 200, pricingModel: 'per-seat', price: 40, seats: 25, valuePerSuccess: 2 },
        },
        {
          id: 'seat-copilot-power-users',
          label: 'Same copilot with power users',
          note: 'The same plan when usage grows five times. The price stays flat while cost rises, the heavy-user trap. Try a higher price, a usage cap, or per-task pricing.',
          inputs: { tasksPerMonth: 25000, successRate: 85, actionsPerTask: 3, costPerAction: 0.02, otherCostPerTask: 0, fixedMonthlyCost: 200, pricingModel: 'per-seat', price: 40, seats: 25, valuePerSuccess: 2 },
        },
      ],
    },
    reflection: [
      'What is your cost per successful outcome, and how confident are you in it?',
      'What usage limit would protect you without frustrating good customers?',
      'How often will you recheck your unit economics?',
    ],
    sources: [src.stripeAi, src.stripeTokens, src.agentforcePricing, src.fin, src.microsoftMarketplace],
  },

  'sell-ai-marketplaces': {
    objectives: [
      'Compare Salesforce AgentExchange, Microsoft Marketplace, and AWS Marketplace as channels for selling AI.',
      'Calculate net revenue after revenue shares, store fees, and review costs.',
      'Prepare a listing plan covering packaging, pricing, security review, and private offers.',
    ],
    deepDive: [
      {
        heading: 'Salesforce AgentExchange and the partner model',
        paragraphs: [
          'Salesforce’s new AgentExchange unifies AppExchange, Slack Marketplace, and the Agentforce ecosystem so that customers can discover, buy, activate, and manage solutions in one place. Partners can list and sell agents, MCP servers, apps, and automations, and Salesforce describes partner features such as private offers and unified billing. Customers already on Salesforce can find add-ons that run inside the org they use every day.',
          'Salesforce’s partner program FAQ describes its revenue-share models. ISVforce partners pay 15% of app revenue, or a fixed annual fee based on orgs or users. OEM partners, whose solution bundles Salesforce platform licenses, pay 25% of the combined solution’s revenue. Paid and freemium solutions must pass a security review that costs $999 per attempt; the fee is waived for free listings with an approved business plan.',
        ],
      },
      {
        heading: 'Microsoft Marketplace and AWS Marketplace',
        paragraphs: [
          'Microsoft Marketplace lists a 3% standard store service fee for transactable offers. SaaS offers can be priced at a flat rate, per user, or with usage-based billing. It is a natural channel for agents and apps that extend Microsoft 365, Copilot, Teams, or Azure.',
          'AWS Marketplace lists a 3% fee for public SaaS offers, which also applies to agentic commerce products, and 20% for server, AMI, container, and machine-learning products. Private offers are charged 3% below $1 million in total contract value, 2% from $1 million to under $10 million, and 1.5% at $10 million or more, with all renewals at 1.5%. On every marketplace, read the current fee schedule, payout timing, tax handling, and listing requirements before you commit.',
        ],
      },
      {
        heading: 'Choose a channel and package the offer',
        paragraphs: [
          'Fees matter, but buyer fit matters more. A 15% share on a marketplace where your buyers already work, and where your agent installs in minutes, can outperform a 3% fee on a platform where nobody looks for your product. Ask where your buyer spends the day, which platform your product integrates with, and which procurement route their finance team will approve fastest.',
          'Package the offer clearly. State the outcome in one sentence, then list supported editions and prerequisites, data access and permissions, the pricing metric with included usage and caps, trial or pilot terms, and support. Budget time for review, because security reviews check how you store data, handle credentials, and respect permissions. Private offers let you negotiate custom terms with larger customers while billing still runs through the marketplace.',
        ],
      },
    ],
    workedExample: {
      title: 'Compare net revenue for a $50,000-a-year agent',
      scenario: 'A small partner sells an AI quoting agent to one customer for $50,000 a year and is deciding where to list it first.',
      steps: [
        'Salesforce AgentExchange (ISVforce, 15% share): $50,000 − $7,500 = $42,500, minus a $999 security review in the first year, leaves $41,501.',
        'Microsoft Marketplace (3% store fee): $50,000 − $1,500 = $48,500.',
        'AWS Marketplace public SaaS offer (3%): $48,500. A renewal at 1.5% would keep $49,250.',
        'Add the hidden costs for each platform: integration work, listing assets, compliance reviews, and support.',
        'Check buyer fit: the agent reads Salesforce opportunities and creates quotes, so Salesforce customers are the natural buyers.',
        'Decide to list on AgentExchange first despite the higher share, and plan a Microsoft or AWS listing only if a standalone version is built.',
      ],
      takeaway: 'Net revenue is only one input. The best channel is where your buyer already works and where your product delivers value immediately.',
    },
    guidedStudy: {
      title: 'Draft a marketplace listing plan',
      purpose: 'Prepare a concrete plan for listing an AI agent or app in one marketplace.',
      steps: [
        'Choose a fictional AI agent and the platform it extends: Salesforce, Microsoft 365, or AWS.',
        'Write a listing headline and a one-sentence outcome statement with no unsupported claims.',
        'List the data and permissions the agent needs, and why each one is necessary.',
        'Choose a pricing metric, a list price, and an included allowance or cap.',
        'Calculate net revenue at your expected first-year volume using that marketplace’s current fee.',
        'List the review steps, listing assets, and support commitments you need before launch.',
      ],
      debrief: [
        'Which permission would a security reviewer question first?',
        'Does your price still work after fees and support costs?',
        'What would make a buyer trust a new, unknown vendor?',
      ],
    },
    handsOnLab: {
      title: 'Build a marketplace channel comparison',
      tool: 'A spreadsheet plus the official marketplace pages and fee documentation listed in Sources.',
      prerequisites: [
        'Open the current fee pages, because marketplace fees and programs change.',
        'Use a fictional product and price.',
        'Decide on your expected first-year deal count and average deal size.',
      ],
      steps: [
        'Create rows for Salesforce AgentExchange (ISVforce and OEM), Microsoft Marketplace, and AWS Marketplace (public and private offers).',
        'Add columns for fee type, fee percentage, one-time review costs, gross revenue, fees, and net revenue.',
        'Calculate first-year net revenue for your expected deals on each channel.',
        'Add columns rating buyer fit, integration effort, and time to list from 1 to 5.',
        'Calculate a weighted score that combines net revenue and buyer fit.',
        'Browse AgentExchange and one other marketplace for two similar AI listings, and note how they describe outcomes, pricing, and data access.',
        'Write a channel recommendation and the first three listing tasks.',
      ],
      checkpoints: [
        'Each fee percentage cites its source and the date you checked it.',
        'One-time costs, such as a security review, appear in the first-year total.',
        'The recommendation weighs buyer fit as well as fees.',
        'Your listing description avoids unsupported performance claims.',
      ],
    },
    keyFigures: {
      title: 'Marketplace economics',
      asOf: checkedOn,
      note: 'Fees summarized from official partner documentation at the time of writing. Programs differ by contract, region, and product type, so confirm the current terms before you list.',
      items: [
        { value: '15%', label: 'Salesforce ISVforce revenue share', detail: 'Or a fixed annual fee based on orgs or users. OEM partners pay 25% of the combined solution’s revenue.', source: src.partnerFaq },
        { value: '$999', label: 'Salesforce security review, per attempt', detail: 'Required for paid and freemium listings; waived for free listings with an approved business plan.', source: src.securityReview },
        { value: '3%', label: 'Microsoft Marketplace store fee', detail: 'Standard store service fee on transactable offers. SaaS can be priced at a flat rate, per user, or by usage.', source: src.microsoftMarketplace },
        { value: '3% → 1.5%', label: 'AWS Marketplace SaaS fees', detail: '3% for public SaaS offers; private offers pay 3%, 2%, or 1.5% depending on contract value, and renewals pay 1.5%.', source: src.awsMarketplace },
      ],
    },
    reflection: [
      'Where do your future buyers already purchase software?',
      'Which marketplace requirement would take you longest to meet?',
      'How would you describe your agent’s results without overstating them?',
    ],
    sources: [src.agentExchange, src.partnerFaq, src.securityReview, src.microsoftMarketplace, src.awsMarketplace],
  },

  'ai-monetization-plan': {
    objectives: [
      'Write a one-page AI monetization plan that connects value, price, cost, channel, and risk.',
      'Design a time-boxed pilot with a baseline, success metrics, and stop conditions.',
      'Apply honest-claims, disclosure, privacy, and fair-billing practices to an AI offer.',
    ],
    deepDive: [
      {
        heading: 'The one-page plan',
        paragraphs: [
          'A good plan fits on one page. It covers the customer and their problem; the job the AI does and its maturity level; the value metric and baseline; the pricing model, price, allowance, and caps; the cost to serve and target margin; and the channel (direct, AgentExchange, Microsoft, AWS, or services). It also sets out the pilot design, the risks and controls, and the conditions for stopping. Every line should point to evidence or a clearly labeled assumption.',
          'Use the earlier lessons as building blocks. The value map supplies the use case and baseline, and the pricing comparison supplies the model. The Agentforce and unit-economics calculators supply cost and margin, and the marketplace comparison supplies the channel. An AI assistant can help tighten the wording or spot gaps, but the numbers and commitments must come from your own analysis.',
        ],
      },
      {
        heading: 'Pilot, prove, then scale',
        paragraphs: [
          'Run a time-boxed pilot of 30 to 60 days with a small group, a clear baseline, and a weekly scorecard. Track volume, resolution or success rate, satisfaction, escalations, errors, cost per outcome, and revenue or savings. Agree in advance which results trigger expansion, which trigger changes, and which trigger a stop. Outcome pricing that does not charge for human handoffs, like Salesforce’s Help Agent or Intercom Fin, can make a pilot easier for a customer to accept.',
          'Scale only when the numbers hold up with real users. Then choose a longer-term buying or billing model, such as committed credits, annual seats, or a marketplace private offer. Keep monitoring, because AI quality, usage, and model prices drift. Reviewing unit economics and customer outcomes quarterly is a reasonable minimum.',
        ],
      },
      {
        heading: 'Price and promote honestly',
        paragraphs: [
          'In 2024 the U.S. Federal Trade Commission announced Operation AI Comply, stating that “there is no AI exemption from the laws on the books.” Its actions included DoNotPay, which agreed to a proposed settlement requiring it to pay $193,000 over claims that its AI service could stand in for a lawyer, made without testing to support them. The FTC also cited a business-opportunity scheme that allegedly promised guaranteed income from AI-powered online storefronts and cost consumers more than $15.9 million. Claims about accuracy, savings, or earnings need evidence before you publish them.',
          'Build trust into the offer. Tell users when they are talking to AI, offer a human option, and explain what data is used and whether it trains models. Publish the billable unit and how disputes are handled, provide usage dashboards and caps, and keep records of the evidence behind every claim. Other countries have their own consumer-protection and AI rules, so check the ones that apply to your customers. Fair billing is not only ethical; it also reduces churn and refund requests.',
        ],
      },
    ],
    workedExample: {
      title: 'A one-page plan for an order-status agent',
      scenario: 'The consultant who built the bike shop’s order-status agent plans to offer the same agent to other online retailers.',
      steps: [
        'Customer and job: online retailers that answer 1,000 or more order-status messages a month; a Level 2 agent with read-only order lookups.',
        'Baseline and value: 4 minutes per message at $30 an hour, so each staff-handled message costs about $2.',
        'Cost: about $0.20 per conversation in platform actions (two $0.10 actions), plus $300 a month for maintenance.',
        'Price: a $199 monthly base fee that includes 300 resolutions, then $0.75 per resolved conversation, up to a monthly cap each shop chooses.',
        'Pilot: 45 days with three shops; expand if resolution reaches at least 60%, satisfaction does not fall, and each shop saves at least twice what it pays.',
        'Trust: AI disclosure in the chat window, a “talk to a person” button, no charge for escalations, and claims limited to measured pilot results.',
      ],
      takeaway: 'A plan becomes credible when every number traces back to a baseline, an official price, or a labeled assumption, and when customers can see exactly what they pay for.',
    },
    guidedStudy: {
      title: 'Peer-review an AI monetization plan',
      purpose: 'Practice finding weak assumptions and unsupported claims before customers or regulators do.',
      steps: [
        'Take your plan or the worked example and highlight every number.',
        'Mark each number as a baseline, an official price, or an assumption.',
        'Find the assumption that would hurt most if it were 30% wrong, and model that scenario.',
        'Rewrite any marketing sentence that promises results you have not measured.',
        'Check the billing rules: what is billable, what is free, how caps work, and how disputes are handled.',
        'Write the stop condition as one sentence that a non-expert would understand.',
      ],
      debrief: [
        'Which claim did you soften, and what evidence would let you restore it?',
        'Would you accept this billing model as a customer?',
        'Who should approve the plan before the pilot starts?',
      ],
    },
    handsOnLab: {
      title: 'Write and test your one-page AI monetization plan',
      tool: 'A document editor, your spreadsheets from the earlier monetization lessons, the calculators in this path, and optionally an approved AI assistant for review.',
      prerequisites: [
        'Complete or skim the value map, pricing, Agentforce, unit-economics, and marketplace lessons.',
        'Use fictional or public information, and keep confidential numbers out of AI tools.',
        'Decide whether you are using AI inside an organization or selling it to customers.',
      ],
      steps: [
        'Create nine headings: Customer, Job, Value metric and baseline, Price model, Cost and margin, Channel, Pilot, Risks and controls, and Stop conditions.',
        'Write two or three lines under each heading, citing a baseline, official price, or labeled assumption for every number.',
        'Paste in your calculator results for an expected case and a pessimistic case.',
        'Write a pilot scorecard with five weekly metrics and the thresholds for expanding, changing, or stopping.',
        'Draft one marketing sentence and one plain-language billing explanation for customers.',
        'Ask an AI assistant to review the plan for missing risks and unsupported claims, then verify each suggestion yourself.',
        'Revise the plan and ask a peer or mentor to challenge its weakest assumption.',
      ],
      checkpoints: [
        'Every number traces to a baseline, an official source, or a labeled assumption.',
        'The plan includes AI disclosure, a human option, and clear billing rules.',
        'The pessimistic case is still survivable or triggers a clear stop.',
        'No public claim goes beyond what the pilot can measure.',
      ],
    },
    keyFigures: {
      title: 'Why honesty is part of the business model',
      asOf: checkedOn,
      note: 'The regulatory examples come from U.S. enforcement and are not legal advice. Check the consumer-protection and AI rules that apply where your customers are.',
      items: [
        { value: 'No AI exemption', label: 'FTC position in Operation AI Comply', detail: '“There is no AI exemption from the laws on the books,” the FTC said when it announced five enforcement actions in 2024.', source: src.ftc },
        { value: '$193,000', label: 'DoNotPay proposed settlement', detail: 'Over claims that its AI service could substitute for a lawyer, made without testing to support them.', source: src.ftc },
        { value: '$15.9M+', label: 'Alleged losses in an AI earnings scheme', detail: 'The FTC alleged that a scheme promising guaranteed income from AI-powered online storefronts cost consumers more than $15.9 million.', source: src.ftc },
        { value: '$0', label: 'Charge for a requested human handoff', detail: 'Intercom Fin does not bill an outcome when a customer asks for a human, a fair-billing rule that makes pilots easier to accept.', source: src.fin },
      ],
    },
    reflection: [
      'What is the smallest pilot that would prove or disprove your plan?',
      'Which promise in your plan could you defend with evidence today?',
      'What would make you stop, and who would make that call?',
    ],
    sources: [src.ftc, src.helpAgent, src.fin, src.agentforcePricing, src.agentExchange],
  },
}
