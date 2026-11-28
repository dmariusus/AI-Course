# AI for Everyone — Project Plan

**Status**: Approved
**Created**: 2026-11-23
**Mode**: New project

## 1. Project Overview

Build a responsive, illustrated educational website that helps non-technical learners understand and use AI. The MVP is a self-guided course with 41 substantial, one-hour guided lessons, practical examples, hands-on tool labs, guest progress saved in the browser, and optional signed-in progress synchronization through Entra External ID and Azure.

## 2. Goals and Requirements

- Teach AI basics, prompt writing, agentic systems and workflows, agent harnesses, kinds of agents, vendor approaches, AI capabilities, limitations, and safety.
- Teach practical image, PowerPoint, video, voice, and vision uses; video understanding; production pipelines; and local, cloud, and hybrid choices.
- Teach practical setup and use of Microsoft Foundry, VS Code AI agents, and other immersive project studios.
- Provide separate three-lesson, no-prior-programming vibe-coding tracks for building a website and a C++ program.
- Provide 41 approachable, engaging, illustrated lessons, each designed as a 60-minute study session with objectives, substantive explanations, worked examples, guided study, and reflection.
- Link to current official Microsoft, Google, and Anthropic documentation when explaining vendor-specific products.
- Work well on mobile, tablet, and desktop.
- Let learners mark lessons complete and see their course progress.
- Let guests save completion state in browser `localStorage`; let signed-in learners sync lesson completion through the Azure API.
- Support Google, Apple, and personal Microsoft sign-in through Entra External ID. Personal Microsoft accounts must be federated through a custom OIDC provider limited to consumer accounts and verified in the target tenant.
- Do not collect prompts, notes, exercise responses, or grading data.
- Include ungraded, offline guided-study activities; do not collect learner answers or add automated grading.
- Keep interactive exercise submission and grading as a future phase.

## 3. Users and Learning Experience

The primary audience is people with little or no technical background. Use plain language, familiar analogies, concrete examples, and a reassuring tone. Avoid assuming programming knowledge. Each lesson is a one-hour guided session, not a short read: provide a timeboxed agenda, learning objectives, multiple substantial concept sections, a step-by-step worked example, an ungraded guided-study activity, and reflection prompts. A course landing page introduces the learning path; lesson pages provide clear navigation, progress context, and a return path to the course.

## 4. Application Architecture

- **Frontend**: Responsive TypeScript and React single-page application; MSAL browser sign-in uses popup flow to preserve lesson hash navigation.
- **Identity**: Entra External ID external tenant with Google and Apple federation and personal Microsoft federation via custom OIDC. Provider registration and credentials are configured outside the repository.
- **Backend/API**: TypeScript Azure Functions API with bearer-token validation for issuer, tenant, audience, authorized SPA client, and delegated `progress.manage` scope.
- **Data store**: Azure Table Storage for account-scoped lesson completion; the Functions app uses managed identity and table-level data permissions. Hash the verified identity subject before using it as a partition key.
- **Deployment shape**: Static frontend host plus Azure Functions and Azure Table Storage. `services/api/infra/main.bicep` provisions the API resources; identity providers and frontend hosting are configured separately.
- **State behavior**: Guests retain browser-local progress. Signed-in accounts keep an account-specific local cache and a persisted queue for offline changes, then synchronize with the API. Keep the course usable if storage or sign-in is unavailable and surface sync errors.

## 5. MVP Scope and Lesson Outline

The MVP includes course browsing, 41 one-hour lesson guides, completion toggles, an overall progress indicator, and responsive navigation:

1. What AI is (and is not)
2. A brief history of AI
3. How modern AI learns from examples
4. Generative AI: text, images, audio, and more
5. Create and refine images with AI
6. Build a PowerPoint with AI, step by step
7. Make a short video with AI
8. Where AI appears in everyday life
9. Voice agents: talk, listen, interrupt, and act
10. Vision agents: what AI can learn from a picture
11. Can a vision agent watch a moving video?
12. Multimodal agents: voice, image, video, and tools together
13. Writing a clear prompt
14. Adding context, constraints, and examples
15. Revising prompts and checking the result
16. What an AI agent is
17. Agentic AI: fixed workflows versus flexible agents
18. The agent harness: runtime, tools, context, permissions, and recovery
19. Common kinds of agents and how they differ
20. Why some agents work better than others
21. Microsoft, Google, and Anthropic: what they offer
22. How agents use tools and follow workflows
23. Design an AI pipeline that produces a real deliverable
24. Local AI, cloud AI, and the useful middle ground
25. Set up your AI builder workstation
26. Microsoft Foundry: your AI project control room
27. VS Code: build with an AI agent beside your project
28. Website track 1/3: Vibe-code your first website
29. Website track 2/3: Make your site useful and polished
30. Website track 3/3: Test and share your site
31. C++ track 1/3: Build your first program with AI
32. C++ track 2/3: Add features by describing behavior
33. C++ track 3/3: Test, explain errors, and improve your program
34. Connect a Foundry model to a VS Code project
35. Choose an immersive AI project studio
36. Test, improve, and share an AI project safely
37. What AI is good at: patterns, drafts, and summaries
38. What AI struggles with: errors, uncertainty, and context
39. Privacy, bias, safety, and responsible use
40. A practical routine for working with AI and verifying output
41. What can you build? A project studio and capstone

Examples should be concrete and recognizable, such as drafting a polite email, summarizing public information, brainstorming a meal plan, comparing vendor offerings for a staff travel helper, or organizing a trip. Illustrations should be original, lightweight SVG/CSS artwork or bundled assets, and should clarify concepts rather than rely on decorative stock imagery.

**Future phase, not MVP**: interactive exercise submission, stored learner responses, automated or rubric-based grading, and associated persistence. The MVP's written guided-study activities are ungraded and stay in the learner's own notes.

## 6. Design System & UI

**Component Library**: Fluent UI v9

Use a warm, approachable learning aesthetic with strong readability, generous spacing, clear visual hierarchy, and an accessible color-contrast system. Apply Fluent UI components consistently for navigation, buttons, progress, cards, and status. Use bespoke lesson diagrams and friendly visual motifs to make abstract concepts tangible. Avoid dense technical dashboards and avoid relying on color alone to communicate completion.

Primary screens:

- **Course home**: course introduction, total lesson count, completion progress, and ordered lesson list with clear completed/current/available states.
- **Lesson view**: lesson title and 60-minute agenda, learning objectives, substantive concept sections, prominent original illustration, worked example, ungraded guided-study activity, optional step-by-step hands-on tool lab with prerequisites and checkpoints, reflection prompts, optional official sources, previous/next navigation, and a completion action.
- **Responsive navigation**: usable touch targets and a compact mobile layout; lesson and progress context remain understandable at all widths.

## 7. Progress and Privacy

For guests, store only completed lesson identifiers in a versioned local-storage entry (for example, `ai-for-everyone.progress.v1`). For signed-in learners, scope a separate local cache and offline-operation queue to the authenticated account and synchronize only lesson IDs and completion timestamps with the API. The API validates Entra access tokens and derives the account partition key from the verified subject; never trust a browser-supplied user ID. Do not store names, email addresses, prompts, notes, or exercise answers in the progress store. Validate stored values against known lesson IDs, recover gracefully from invalid JSON or storage errors, surface sync failures, and provide a confirmed clear-progress action. Explain that guest progress remains on the current device and that distinct provider accounts are not automatically merged.

## 8. Accessibility and Quality

- Use semantic headings, landmarks, and buttons; support keyboard navigation and visible focus.
- Provide meaningful alternative text for informative illustrations and empty alternative text for purely decorative visuals.
- Maintain readable contrast, scalable text, and reduced-motion-aware transitions.
- Ensure completion and progress information is conveyed in text as well as visually.
- Test responsive layouts, lesson navigation, guest and account-scoped progress persistence, account switching, offline queue retries, reset behavior, and storage failure handling. Verify API authorization and input validation with tests.

## 9. Acceptance Criteria

- The course contains 41 distinct, illustrated lessons, each designed for a 60-minute guided study session and covering all required topic areas.
- Practical tool lessons include setup prerequisites, guided build steps, and checkpoints. Website and C++ vibe-coding are each taught as a dedicated three-lesson beginner track with no prior programming experience assumed.
- Lessons explicitly teach agentic AI, workflow-versus-agent distinctions, the agent harness concept, and current Microsoft, Google, and Anthropic offerings using official references.
- Each lesson contains substantive learning content, objectives, a worked example, an ungraded guided activity, and a debrief; the course does not claim that a brief skim alone takes one hour.
- Lessons include practical real-world examples written for non-technical learners.
- The site is responsive and navigable by keyboard.
- Guests can mark lessons complete, see aggregate progress, refresh the page, and retain completion state in the same browser.
- After Entra provider/app setup, learners can sign in, sync completion across devices, sign out, switch accounts without seeing another account's progress, and recover queued operations after transient failures.
- The API rejects invalid or insufficiently scoped tokens and never accepts a user identity supplied in the request body.
- The Azure API infrastructure is described and validates as Bicep; no Azure resources or provider secrets are deployed or committed as part of the application source.
- The site remains usable when browser storage is unavailable or contains invalid data.
- Interactive answer submission and grading are explicitly deferred; existing guided-study activities are ungraded and do not collect responses.
