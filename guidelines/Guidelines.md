# Casespace Guidelines

Source of truth: Figma file ROSHAN Project, page "Hifi Designs + Components" (node 133:2586)
Components section: 182:753
Color and type scales: page "Moodboard, Colors, Typography" (Color scale 1725:31027, Type scale 1725:31127)
Base screen size: 1700 x 994 desktop web app (dark only)
Stack: React + TypeScript + Tailwind (Figma Make default), React Router with HashRouter

Read this file before every change. When a screen and this file disagree, the Figma frame wins.


## 0. Hard rules

1. Match the Figma frames. Same copy, same order, same spacing. Do not invent sections.
2. UI text has NO periods or dots. No trailing periods, no middle dots, no ellipses in placeholders.
   Join metadata with " | " (pipe with spaces). Example: "Figma | 4 versions | Last edited Oct 12"
   File names and URLs keep their dots (Final report.pdf, casespace.site/aaron).
   Exceptions, asked for: the two Welcome paragraphs end with a period, the Prompt Input placeholder ends with "...".
3. Dark theme only. Never use pure white backgrounds for screens or cards.
4. Use the tokens below. No raw hex in components.
5. Every screen sits inside the App Shell (section 3) except Welcome, Login, Onboarding and Preview.
6. Reuse components from section 4. Make a new one only when nothing fits, and add it to this file.
7. AI features call `aiService` (section 6). Never call an AI API from inside a component.


## 1. Tokens

Code: `src/styles/tokens.css` holds every value as a CSS variable. `src/styles/globals.css` maps them to Tailwind v4 classes and is imported once at the app entry.
Default Tailwind colors, font sizes and radii are switched off, so only these tokens work.

### Color (CSS variables, name = Figma variable)

Tailwind: `bg-*`, `text-*`, `border-*` with the token name, for example `bg-grey-975`, `text-grey-300`, `bg-primary-tint-16`.
System-Green, System-Yellow and System-Red in Figma are `green`, `yellow` and `red` in code.

```
--white:            #FFFFFF
--black:            #000000

--grey-000:         #F2F2F2   primary text
--grey-100:         #DCDCE0   strong secondary text
--grey-200:         #C2C2C8   icons
--grey-300:         #A3A3AB   secondary text
--grey-400:         #8A8A93   muted text, placeholders
--grey-500:         #6B6B73   disabled
--grey-600:         #4A4A51   hover borders
--grey-700:         #2B2B30   borders, chips, count badges
--grey-800:         #232327   raised surface, neutral button fill
--grey-900:         #1A1A1D   card surface
--grey-950:         #0F0F11   content panel
--grey-975:         #09090B   app background, sidebar

--primary-000:      #EEF5FF
--primary-100:      #C4D5FF
--primary-200:      #9BB6FF   selected nav icon
--primary-300:      #7798FF   primary hover (lighter step of 400)
--primary-400:      #5B7CFA   main action, toggles on, progress fill
--primary-500:      #3E58C4
--primary-600:      #253789
--primary-700:      #101B4F
--primary-tint-16:  rgba(91,124,250,0.16)   selected fill
--primary-tint-40:  rgba(91,124,250,0.40)   selected stroke

--secondary-000:    #FFEEF1
--secondary-100:    #FFC6CE
--secondary-200:    #FD9CAC
--secondary-300:    #F7728E   AI suggestion label text
--secondary-400:    #EA4D75   accent action (pink), share meter
--secondary-500:    #B52B53
--secondary-600:    #7D1334
--secondary-700:    #47041A

--green-000:        #EAFAEF
--green-100:        #C3EBD0
--green-200:        #96DFB0
--green-300:        #65D492   success text
--green-400:        #34C77B
--green-500:        #009655
--green-600:        #006535
--green-700:        #003819   success badge fill

--yellow-000:       #FDF4E6
--yellow-100:       #F9E4C1
--yellow-200:       #F9D596
--yellow-300:       #F9C566
--yellow-400:       #F5B83D   warning icon and text
--yellow-500:       #BA8604
--yellow-600:       #805900
--yellow-700:       #482F00

--red-000:          #FFEFEC
--red-100:          #FFC8C2
--red-200:          #FF9F97
--red-300:          #FC766F
--red-400:          #F0524F   danger
--red-500:          #BA2F31
--red-600:          #80171A
--red-700:          #490609

--scrim:            rgba(0,0,0,0.6)   modal scrim
```

Glow (Welcome, Onboarding prompt box): horizontal gradient Secondary 400 to Primary 400, blurred, under the bottom edge (`--glow-gradient`).

### Type

Font: Instrument Sans weights 500, 600, 700, self-hosted from npm (@fontsource) and imported in globals.css. The word logo "Casespace" (NATS Regular in Figma) is an outlined SVG in `src/components/brand/Logo.tsx`, so NATS is never loaded.
Tailwind: `text-h2`, `text-body-m`, `text-label-xxs` and so on set size, line height, tracking and the default weight below.
Figma also has Medium, SemiBold and Bold of most styles: switch with `font-medium`, `font-semibold`, `font-bold`.

```
Style       Size/LH  Track  Default  Figma weights        Class             Use
Display L   52/56    -4%    600      SemiBold | Bold      text-display-l
Display M   46/50    -4%    600      SemiBold | Bold      text-display-m
H1          36/40    -4%    600      SemiBold | Bold      text-h1
H2          30/32    -4%    600      SemiBold | Bold      text-h2           page titles ("Your projects", "Decision log")
H3          24/26    -4%    600      SemiBold | Bold      text-h3
H4          20/22    -4%    600      SemiBold | Bold      text-h4           modal titles, big card titles
H5          16/18    -4%    600      SemiBold | Bold      text-h5           card titles
H6          14/16    -4%    600      SemiBold | Bold      text-h6
Body XL     16/23    -2%    500      Medium | SemiBold | Bold   text-body-xl
Body L      15/22    -2%    500      Medium | SemiBold | Bold   text-body-l   page subtitles
Body M      14/20    -2%    500      Medium | SemiBold | Bold   text-body-m   paragraph text
Body S      13/19    -2%    500      Medium | SemiBold | Bold   text-body-s   card descriptions
Body XS     12/17    -2%    500      Medium | SemiBold | Bold   text-body-xs
Body XXS    11/16    -2%    500      Medium | SemiBold | Bold   text-body-xxs
Label XL    16/20    -1%    500      Medium | SemiBold | Bold   text-label-xl
Label L     15/18    -1%    500      Medium | SemiBold | Bold   text-label-l
Label M     14/17    -1%    500      Medium | SemiBold | Bold   text-label-m  nav items, buttons (buttons 600)
Label S     13/16    -1%    500      Medium | SemiBold | Bold   text-label-s
Label XS    12/16    -1%    500      Medium | SemiBold | Bold   text-label-xs meta lines
Label XXS   11/14    -1%    600      Medium | SemiBold | Bold   text-label-xxs tags, badges
Overline S  11/14    +8%    500      Medium | SemiBold    text-overline-s + uppercase   UPPERCASE section labels (DASHBOARD, LIBRARY, OUTLINE, WHERE IT GOES)
Micro L     8/10     0%     500      Medium | SemiBold    text-micro-l      tiny text inside thumbnails and mockups
Micro M     7/9      0%     500      Medium | SemiBold    text-micro-m
Micro S     6/6      0%     500      Medium | SemiBold    text-micro-s
```

### Radius, spacing, motion

```
radius (as used in the Figma Components section):
         4  checkbox                                                        rounded-xs
         6  menu items, follow-up chips, dropdown search box                rounded-chip
         8  select field, segments, option chips, icon button, font menu    rounded-control
         10 buttons, text and search fields, nav items, segmented control,
            context pill, project and source dropdowns                      rounded-field
         12 cards                                                           rounded-card
         14 project card, import card, dropzone, summary card, trade-off,
            outcome metric, exploration and site template cards, modals    rounded-tile
         16 the content panel                                               rounded-panel
         tags, counts, progress bars, avatars, send button                  rounded-full
shadow:  shadow-menu 0 12 28 black (Font Menu) | shadow-dropdown 0 8 12 black 40% (Project and Source dropdowns) | shadow-drag 0 8 24 black (File Card while dragging) | shadow-modal 0 16 40 black (Modal)
spacing: 4 8 12 16 20 24 32 40 (4px grid). Tailwind unit = 4px, so use steps 1 2 3 4 5 6 8 10 (p-6 = 24, gap-3 = 12)
border:  1px var(--grey-700) on cards and inputs, never brighter (default border color in code)
hover:   150ms ease-out (transition | duration-hover)
click / state change / screen change: 300ms ease-out, dissolve between screens (duration-state | animate-dissolve)
modal:   scrim rgba(0,0,0,0.6) (bg-scrim), modal on grey-900 with a grey-700 border, radius 14, pt 24 px 24 pb 20, 16 gap, shadow-modal
```


## 2. Button hierarchy (strict)

| Role | Look | Use for |
|---|---|---|
| Primary | primary-400 fill, white text, hover primary-300 | the one main action per view: Create project, Save & next, Publish, Review, Add teammate, Sort my project |
| Accent | secondary-400 fill, white text | the next forward action: Start from Figma, Open project, Apply suggestion, Upload new version, Preview, Browse files, Open decision log, Edit line, Fix now, Rewrite, Export |
| Neutral | grey-800 fill, grey-700 border, grey-000 text | utility: Skip, Previous, Copy, Connect, Back, Not now, Select all |
| Danger | red-400 fill, white text | Cancel, Reject, Disconnect, Remove |
| Quiet | grey-700 fill, grey-300 text, hover white fill with grey-950 text | Edit, Log out |
| Text link | grey-300 text, no fill | Dismiss, back links ("← Home") |

Never a white primary button. Icons inside buttons take the label color. Radius 10.
Primary: px 16, py 10, Label M SemiBold (37 high). Other roles: pl 12, pr 14, py 10, Label M Medium; Neutral adds a 1px border (39 high).
Accent and Danger have no hover frame in Figma: hover uses the lighter step (secondary-300, red-300).
Code: `<Button variant="primary | accent | neutral | danger | quiet | text">` in `src/components/ui/Button.tsx`, plus `PrimaryButton` and `SecondaryButton state=...` matching the Figma names.


## 3. Layouts

### 3a. App Shell (most screens)
```
+------------------------------------------------------------+
| Sidebar 224 wide | Content panel (rounded 16, grey-950)    |
| bg grey-975      | 4px gap around panel, fills the rest     |
| 20 padding       | 24 to 40 inner padding                   |
+------------------------------------------------------------+
```
Main Sidebar (Sidebar 2, 304:4729), top to bottom:
- Logo (O mark + the "Casespace" word logo)
- "+ New Project" button (Button 3, full width, grey-950 fill, hover grey-800 with grey-700 border)
- DASHBOARD (overline): Home, Projects, Community, Connections, Portfolio site
- LIBRARY (overline): Review a case study, Decision Log, Style kit
- bottom: avatar 40, name "Aaron", plan "Free", Log out (Quiet button)
Nav item (Button 4, `NavItem`): 40 high, 18 icon, Label M, radius 10. Rest grey-975, hover grey-950. Selected = primary-tint-16 fill, primary-tint-40 1px border, primary-200 icon, grey-000 text.
Highlight rules: Home for Home, AI conversation, Start from Figma, Recover a decision flow, Make a short version. Projects for Projects and New project.

### 3b. Project Shell (inside one project)
Project Sidebar (579:5727): logo, "← All projects", project name ("Student commute app"), then Timeline, Decisions, Contribution, Case study, Visuals, Publish. Same nav item style.

### 3c. Editor Shell (Case study editor)
Outline Sidebar (735:7913): logo, "← Student commute app", OUTLINE overline, outline items (Overview, Problem, Research, Key decisions, My role, Solution, Outcome, + Add section). Editor Top Bar (744:7927) across the content: breadcrumb left, Short | Long segment, Preview (Accent), Publish (Primary) right. Right rail 320 wide (px 20): "Source for selected sentence" cards, Writer box at bottom. The editor screen renders the Editor Shell itself (EditorLayout is only a full-screen wrapper) because it owns the outline, rail and Publish modal.

### 3d. Three-column work layout
Used by AI conversation, Recover decisions, Contribution, Decision log, Connections, Visuals ready: sidebar | main (flex) | right rail 300 to 380 wide on grey-950 with its own sticky footer action.

### 3e. Full-bleed screens (no sidebar)
Welcome (182:805, built): left column 372 (logo, headline "Your case studies deserve a better story!", two paragraphs, Sign in / Sign up, prompt box with the pink to blue glow) + right bento grid of portfolio examples scrolling on a 24s loop. Sign in / Sign up goes to Login. The prompt's + attaches files, and Enter goes to Login. The typed text and the files are kept in this browser for after sign in (`src/services/pendingPrompt.ts`: text in sessionStorage, files in IndexedDB), and the first composer after sign in takes them with `takePendingPrompt()`.
Login (225:2014, built): centered card on the Dot Background (card grey-950 so it stands off the page, heading H1, no "For creators" line, all asked for), Continue with Google signs in for real through Firebase Auth in a popup. Continue with Outlook is a guest pass for now (Microsoft sign in is parked): no account, nothing saved, straight to Onboarding every time, lasting for the tab until Log out. A new Google account goes to Onboarding step 1, an account that finished onboarding goes Home, and opening /login while signed in goes the same way. While the popup is open both buttons wait (spinner on the one picked); a failed sign in shows one yellow-400 line under the buttons with what to do, closing the popup shows nothing.
Who lands where: signed out (first visit, or after Log out) means every app screen, Onboarding included, lands on Welcome. Welcome, Login and /components are always open. Firebase keeps the account in the browser, so a reload stays signed in; while it reads the saved account, guarded screens show a blank grey-975 screen instead of bouncing to Welcome. Log out signs out of Firebase and lands on Welcome; the account's profile, projects and files stay saved in this browser for its next sign in.
Onboarding (244:1259, built, 11 frames): left column 372 as on Welcome (logo, 3-bar progress, section title and text, then the question and its prompt with the glow) + the Portfolio Grid Bento that fills in live from the user's answers. Steps: 1 work fields (pick presets or type your own, Skip) | 2 what you study (text, Skip) | 3 portfolio website (Yes or No, Skip; Yes opens an optional link field, not in Figma, so the website card shows their real site) | 4 workspace name (text, no Skip; empty uses "<First>'s Design") | 5 tools (pick, Skip). Steps 1 to 3 fill one bar, step 4 two, step 5 three. Enter or the return button saves the answer and moves on (it does nothing until there is an answer); Skip saves the skip, moves on, and the card shows its skipped state. Back keeps the answers. The last step saves the profile (`user`, with the workspace name) and lands on Home | First visit, so the next sign in goes Home. The steps are one screen (`ScreenFade` keys every /onboarding path the same), so only the left column changes. Cards show only the user's answers: before an answer a card is dimmed with its Figma placeholder; template suggestions and the work fields note come from rules in `src/data/onboarding.ts`, never invented content.
Home (289:3757) and Home | First visit (1337:14067), built: centred 720 column with the greeting (time of day + first name, no name for a guest), the Chat Composer with Project (the user's own projects) and Source pills opening their dropdowns below. Home adds "Continue where you left off" (most recent project, only when there is one: decisions left to recover, or file count) and 4 Action Cards (Start from Figma, Recover decisions, Review a case study, Share a quick version). First visit shows "How Casespace works" (Add your files, Recover decisions, Write and publish) with New project (Primary) and Start from Figma (Accent). Sending hands the message (text, pills, files) to the AI conversation through `src/services/composerHandoff.ts`: asking for a review opens /ai/review, a short version (LinkedIn post, résumé bullets, blurb, summary) /ai/short, anything else /ai/files. Type steps up where the frame read small (subtitle Body XL, section label Label L).

AI conversation (/ai/:mode, files 1153:11102, review 1345:16243, short 1345:16603), built: App Shell with the right rail outside the panel (`src/app/rail.tsx`, a portal into the aside AppLayout renders on /ai/ routes). Header "Casespace AI / <context>" with the mode's Accent action (Open project → project timeline, Start full review → /review, Open editor → case study editor; the first two create a project from the conversation's files when none is picked). The thread is 720 wide: User Message with File Chips, Assistant Message (AI mark, prose, Gap List, Evidence Card, Suggestion Card, Follow-up Chips). The reply streams from `aiService.streamMessages` after a short loading state; `services/conversation.ts` asks the model for prose, then `###`, then JSON (mode, gaps, evidence, strongest, card, followups, sort, counts). Every quote is checked word for word against the student's text and dropped when it is not there. The model's `mode` switches the URL (a review that turns into a short version moves to /ai/short). Suggestion Card: Accept saves the reason to the Decision log (matches an existing decision or adds one, status AI accepted), Edit saves it as Confirmed, Reject keeps nothing; the short version card copies, edits or removes the draft; the review card starts the full review. Follow-up chips send their text. Links in a message are read by `services/linkReader.ts`: Figma through the Casespace AI Worker (section 6), with up to 10 screens sent to Gemini as images. Google Drive and Docs links are not opened: the AI asks for the PDF as an attachment. The AI is a senior design mentor (`MENTOR` in `services/conversation.ts`): it answers any question about the student's design and decisions (why, trade-offs, alternatives, hierarchy, accessibility, flows, test results), keeps facts about the project to their files and screen images, and labels its own judgement "my take". Context includes the picked project (or one named in the message), other projects and their decisions. Thinking panel (asked for, no Figma frame, `ThinkingBlock` in Chat.tsx) at the top of each reply: the real steps (reading a file, opening the Figma file, how many screens it looked at) with checks, then Gemini's own thought summary streamed (`thinkingConfig.includeThoughts`). Open while it works, closes to "Thought for Ns" when the answer starts, the chevron opens it again. Rail: Found in your files (Research, Ideas, Design, Final from the AI's sort, counted only for real file names | review: Pages, Decisions, Images, Words), Sources, Project CTA.
Projects (508:4358), built: Search Field filters by title, Option Chips All | Team | Solo | In progress | Published (one at a time) filter the cards, New project (Primary) opens /projects/new, each Project Card opens its timeline, Import another project opens /start-from-figma. Cards come from the user's projects, newest first: tags are kind and term, the cover is the cover file or the first uploaded image, the status line is what the project needs next (files to sort, reasons missing for N screens, ready to write, ready to publish, none once published). A search or filter with no match says so in one grey-400 line.
New project (610:6680, Sorting 610:6682), built: Project name, Semester, Solo | Team project segment, Dropzone with Browse files, Figma link field with Connect (reads the file through the Worker and lists it with its frame count), Google Drive (says to drop a PDF instead, Drive is not read). Uploads show a short upload bar, then type and size. Sort my project needs a name and at least one finished item, else one yellow line says what is missing. The Sorting Card replaces the form, its steps (built from what was added) tick one by one over 2.5 s, then the project is created with its files (first guess at the timeline column from each name and type), Import Done, Decisions Current, and the timeline opens. Cancel closes the card and creates nothing.
Start from Figma (374:2615), built: same details row, then the Figma card: paste a file link and Connect, the file's frames load through the Worker with real thumbnails, all picked at first, Checkbox per frame (a click on the preview toggles too), Select all | Clear all, Change file, "<n> frames selected". Right: Dropzone and ADDED SO FAR (the picked frames as one Figma row plus the uploads). Only the picked frames' text is saved with the project. Sort my project shares the sorting overlay and project creation with New project (`src/pages/screens/projectSetup.tsx`).
Project timeline (610:6684), built in the Project Shell: "Project timeline" H2, "We sorted <n> files into stages | Drag anything we got wrong". Gap Banner only when something is missing (decisions without a reason, no decisions yet, an empty stage, files that could not be read), Fix gaps opens Decisions. 4 equal Stage Columns Research | Ideas | Design | Final with File Cards (images show their own thumbnail). A file without a column gets a first guess from its name and type. Dragging shows Drop here in every column, the drop saves the file's column and the counts follow.
Recover decisions (610:6686, complete 628:6723), built in the Project Shell: the screens are the project's own (frames from its saved Figma files, rendered through the Worker, plus uploaded images). Saved Figma text starts with `FIGMA FILE | <key> | <name>` and each `SCREEN | <name> | page <p> | id <frame>` line so the frames can be found again (`parseFigmaText` in linkReader). Starts at the first screen without a reason. For each screen the live AI (`services/recover.ts`, screen image sent to Gemini) asks one question, links evidence (checked word for word) and suggests a reason only when evidence backs it. Answer box with a mic that dictates through the browser's speech recognition. Accept fills the answer, Edit fills it to change, Reject hides the suggestion. Save to decision log saves the decision (AI accepted if the suggestion was kept as is, Confirmed otherwise), ticks the thumbnail and moves on. Skip records it as Needs evidence. After the last screen the Summary Card shows Confirmed by you, AI suggestions you accepted, Still need evidence, with Go back to skipped, Open decision log (Accent) and Tag who did what (Primary, Contribution).
Contribution (664:6926, Add teammate 711:7386), built in the Project Shell: Person chips (You, teammates) with + Add teammate (Teammate Modal, adding someone adds a chip). Parts start from `DEFAULT_CONTRIBUTION_PARTS` (all Mine on a solo project, Shared on a team one) and the user adds their own. Each Contribution Row has Mine | Shared | Teammate's; Teammate's with no teammates yet opens the modal and gives the part to the person added, with two or more a small picker chooses who. Right rail: Summary Share Meters (live), Your role line (built from the tags until the user edits it, Match my tags brings it back), Edit line (Accent), Continue to case study (Primary).
Case study editor (763:7936, Publish modal 1429:21058), in the Editor Shell: the first time a version opens, the live writer (`services/caseStudy.ts`) writes it from the project context (files, decisions, role line, who did what) as JSON sections of sentences, each with sources. A file source stays only if its quote is in the files word for word, a decision source only if that decision exists ("Decision log #N", excerpt = decision | status). A section with nothing behind it gets a "To add: ..." sentence (grey-500 in the editor, left out of Preview) instead of invented content. The writer also picks up to 2 screens per section (uploaded images and Figma frames, `useScreenImages`), the hero is the cover or the first unused screen. Outline click scrolls to the section and flashes it (primary-tint-16), the outline follows the scroll. Clicking a sentence takes the Highlight Sentence look and shows its Source Cards in the rail. Writer chips Shorten, Add evidence, Write captions and the Ask the writer field (sparkle icon) work on the selected sentence, or on the whole section when none is selected, and replace it in place. Short | Long lives in `?length=long` so Preview and Back to editing keep it, each version is written once and kept in the store (`caseStudies`), Write this version again rewrites it. Publish opens Publish case study: Readiness Row (decisions still needing evidence, Fix now goes to Decisions), WHERE IT GOES with three Destination Options (portfolio site, private link, PDF), Cancel (Danger), Next, choose site theme (Primary) to /publish?to=site|link|pdf. + Add section opens a small modal and adds it to the outline.
Visuals (Mockups 1364:31877, ready 1364:32574, Captions 1364:32086), built in the Project Shell: tabs Mockups | Captions (`?tab=captions`). PICK SCREENS grid of the project's own screens (uploaded images and Figma frames, first 4 picked on the first visit) with checkboxes, MOCKUP STYLE Option Chips (Laptop and phone, Laptop only, Phone only). Generate mockups draws each picked screen into the device frames on a dark 1600 px canvas in the browser (`services/visuals.ts`), then the ready state: "<n> mockups ready", Regenerate (Accent), Next, write captions (Primary), the big mockup with a strip to switch, and the Export panel (Web | 1600 px, Web | 2x as PNGs, PDF | A4 as one PDF built in the browser, a page per mockup). Style or pick changes redraw on their own. Captions: a Caption Card per picked screen (every screen when none are picked). Write caption, Shorten and Rewrite call the live AI with the screen image; the source line shows only when its quote is in the files word for word or it names a decision. Rail: CAPTIONS "<n> of <m> written" with a bar, Write all captions fills the empty ones one by one (Stop writing while it runs). Picks, style, export size and captions are kept per project (`visuals` in the store), the images are drawn again on each visit.
Publish (1364:29722, Custom domain 1364:29724), built in the Project Shell: readiness card lists only what is really missing for the project (decisions needing evidence → Decisions, case study not written → editor, screens without captions or mockups → Visuals, team role line → Contribution), each Fix now opens that screen. Your Casespace site: Site address (casespace.site/<slug>, editable), Use my own domain opens the modal: domain field, the CNAME record to add (www for a bare domain, the subdomain itself otherwise, value sites.casespace.site), Verify domain does a real DNS lookup (dns.google DNS over HTTPS) and saves the domain as verified or waiting. This case study as Short | Long, INCLUDE ON SITE Page Rows (Home, every project; a project is on once it has a case study, Draft tag when it has none). Private link with Copy link (says Copied for 2 s). Have your own site? Copy text, Images (Visuals), Markdown (downloads the case study as .md). Next, choose site theme goes to /portfolio. Site settings live in the store as `site` (`siteParts.tsx` has `useSite`, `SiteView`, `CopyButton`).
Portfolio – Choose template (1451:21383), App Shell: ← Publish (back to the project it came from), three Site Template Cards Catalogue (grid), Story (big rows, words first), Index (list), each with its own wireframe; picking one marks it Selected and saves it. Uses your style kit row with Edit style kit (Accent). Publish site opens /portfolio/site.
Portfolio site (1482:21681, Site is live 1364:29726), App Shell: Change template (Accent), Publish changes (Primary), the site in a browser frame at its address (the verified domain, else casespace.site/<slug>), laid out by the template from the included case studies (cover, title, subtitle | term), the headline written in place. Publish changes marks the included projects published and shows Your site is live (template | what is on it, address with Copy link, Back to Casespace, View site → /site, the full page site). Known gap: casespace.site and custom domains need real hosting (a backend) before visitors can open them, the site lives in the student's browser until then.
Recover a decision (/recover, /recover/q/1 to 6, /recover/rationale | Start 1721:30180 and 1721:30338, Q1 to Q6 1540:27276 1721:29036 1559:27657 1598:28051 1614:28415 1633:28769, Rationale ready 1653:29147), App Shell with Home highlighted, centred 820 column. Start: Before you start, How it works (3 steps), Existing project (the student's projects as radio rows, Find changes) | New project (name, Figma link read through the Worker, research notes as an optional upload since Drive is not read, Create project and find changes). Finding: the live AI reads the project (`services/recoverFlow.ts`) and finds the one design change worth explaining, then pre-fills all six questions from the files: quotes checked word for word, screen and file names checked against the project, numbers only if they appear in the files as written. The session lives in the store (`recover`) so a reload keeps it. Step Progress shows the question. Q1 quote cards + suggested chips, Q2 before → after screens + chips, Q3 Exploration Cards to select, Q4 Evidence Rows to keep (strong matches kept at first) and Browse files adds proof to the project, Q5 Trade-off chips to remove plus add fields, Q6 Outcome Metrics with Add another number and We didn't measure this yet. Chips fill the answer, Save & next (or the composer's send / Enter) and Previous move, Skip question skips. Write rationale: the live AI writes the six Rationale Sections (Context, Decision, Alternatives, Evidence, Trade-off, Outcome) from the answers, skipped questions become "To add: ...", each source line says which answer and files it came from, Rewrite rewrites one part, Edit answers goes back to Q1 (a changed answer writes it again). Add to Decision Log saves the decision with its rationale (Confirmed when evidence was kept, Needs evidence otherwise), ends the session and opens /decision-log.
Decision log (879:8366, Editing 901:8824), App Shell with Decision Log highlighted: every decision saved anywhere in the app (Recover decisions, Recover a decision, the AI conversation's Accept) from the store, the most recently worked on project first. Search Field (screen, decision, reason, evidence, project) and Option Chips All projects | Confirmed | AI suggestion, accepted (pink label) | Needs evidence filter the Decision Table. A row selects it into the Decision Detail Panel on the right (the first row when none is picked): number, title, that screen's image from the project, reason, evidence card (or the file), status and saved tags, Used in (the case study sections that cite "Decision log #N"). Edit → Editing: the reason becomes a field, Add evidence opens a modal (pick a project file, paste the quote, or Find it for me: the live AI finds a quote, checked word for word), Cancel drops the changes, Save changes saves them (Confirmed with a reason and evidence, Needs evidence otherwise). Open in case study opens that project's editor. Export for interview prep downloads the filtered log as Markdown with reasons, evidence and rationales. No decisions: one line and Recover a decision.
Make a short version (/short-version | 479:3954, empty 1346:16821, Select project 1340:25779), App Shell with Home highlighted: left card From (Select Field whose menu lists the student's projects, a divider, Upload a case study and Upload a PDF; ?project=<id> preselects), Length 150 | 300 | 500 words (Segmented Control), Format Portfolio blurb | LinkedIn post | Resume bullets and Tone Professional | Conversational | Playful as single select Option Chips, Generate (Primary). Generate calls `aiService.shortVersion` through `useAi` with the project's files, decisions, role and the case study they wrote (`buildContext` with `caseStudy: true`), or `shortVersionFromText` with the uploaded file's text. Right card: empty line until then, the result with format, word count and Ready, Copy (Copied), Regenerate (Accent), Save to project (Primary, saved in the store as `shortVersions`, needs a project as the source).
Community (1204:12827) and Template details (1239:14313, Use template 1250:14876), App Shell with Community highlighted. Templates and layouts are product config made by the Casespace team (`src/data/community.ts`), never invented designers or use counts (the Figma names and numbers need a shared backend). A template is a case study structure (sections + what the writer covers in each), a layout changes how the case study reads (Text first, Visual first, Side by side) in the editor, Preview and site. Community: header with Start with a template (scrolls to the grid) and Create a custom portfolio (Home composer), Featured this week (rotates weekly) with Use template and View, tabs Templates | Layouts | Case studies | Saved with real counts, category chips All | UX research | Product | Graphic | UI, wireframe Template Cards that open /community/:id, and a search box at the bottom (name, description, best for, sections). Case studies says shared work needs a shared space and points to the portfolio site. Details: breadcrumb, tag, name, description, Made by the Casespace team, Save (Saved tab, `savedTemplates` in the store), Preview (a modal with each section and its prompt), Use template, big preview, PAGES, What's inside, BEST FOR. Use this template modal: Apply to a project (project picker, how many recovered decisions fill the prompts) | Start a new project (/projects/new?template=<id>, applied when the project is created). Apply template sets `project.template` (or `project.layout`), moves any written case study into the new sections by name and keeps sections that do not fit at the end (nothing deleted), then opens that project's case study editor; the writer uses the template's sections and prompts.
Connections (1357:17009, Connect 1362:17678, Disconnect 1362:18198), App Shell with Connections highlighted: Search Field filters, DESIGN TOOLS and FILES AND NOTES Connection Cards (Google Drive hidden, the student uploads PDFs). Clicking any card shows it in the right rail with its permission Toggles (saved as they flip, disabled until connected), Connected <date>, and an honest status line: Figma is really read by link through the Worker, the others save the choice and permissions but direct sync is not live yet, so the line says to upload exports. Connect opens Connect <name> with the permissions to choose, Continue to <name> connects (`connection/connect`). Manage files (Figma → Start from Figma, others → New project) and Disconnect (text, red) → confirm modal (Cancel Quiet, Disconnect Danger) flips the card back to Connect.
Style kit (1040:9999, Font menu 1080:10526), App Shell with Style kit highlighted: left panel (grey-950) Logo or monogram (upload or drop, kept in this browser), Heading font and Body font Select Fields opening the Font Menu, Accent colour swatches + hex field (6 digit check), Corners Sharp | Soft | Round, Save style kit (stores `styleKit`, then says Style kit saved until something changes). Right: LIVE PREVIEW card built from the student's own latest case study (name, logo or initials in the accent, cover, title in the heading font, first line, Read case study in the accent with readable text) that updates on every change. `src/lib/styleKit.ts`: fonts load from Google Fonts on demand, `kitStyle` sets --kit-heading, --kit-body, --kit-accent, --kit-radius, read by Preview and the portfolio site.
Review a case study (1153:11951 Start, 1156:12290 Reading, 1156:12744 Suggestions, 1224:13370 How it reads, 1232:13907 Upload new version, 1251:14860 Version 2), built: /review takes a link (Behance, Notion, a portfolio page: Gemini opens it through its URL context tool, Casespace AI only, a private or sign-in page fails with "Check that it is public, or upload a PDF of it"), an uploaded PDF, Word or text file (Upload PDF, Accent), or the whole case study pasted into the field. Recent reviews are cards (name, Today | Story 6/10 | 5 to fix | Version 2). /review/:id runs the review while its status is reading (a reload picks it up again): Reading Card steps are real (sections and words found, checking role, reasoning and results, matching suggestions). Left: the case study as read (title, subtitle line, headings, paragraphs, [Image] lines as grey boxes), open suggestions marked where they apply with a numbered dashed primary box, only when the quoted words are really in the text. Right: Clarity, Story, Visuals tiles (7 → 8/10 on a new version), Suggestions (n) | How it reads. Apply suggestion asks the AI for find and replace edits, each find checked against the text, missing facts left as [brackets], never invented; the preview shows the edited text and Download new version (Primary, off until something is applied) saves it as Markdown. Dismiss hides it, "n dismissed | Bring them back" restores. How it reads: Score Card, then "Behind the weak ratings" (open suggestions whose row is Weak: Role → Your role, Reasoning → Reasoning behind decisions, Structure → Process, Visuals, Impact → Results). Upload new version (modal, Dropzone, picked file row, Cancel / Review new version) reviews the new file against the earlier suggestions: fixed ones show as Applied with what changed, the rest stay in Still to fix, subtitle "x of y fixed since version 1, z left".

Preview (805:8166): top bar only ("Preview: short version" or long), Back to editing, Publish (opens the same modal), the case study centered about 760 wide.

### 3f. Modals
Centered, 420 to 520 wide (460 default), title H4 grey-200, subtitle Label M grey-000 at 60%, 16px close X top right, actions bottom right (Danger Cancel on the left of Primary).
Code: `<Modal open onClose title subtitle actions>` in `src/components/ui/Modal.tsx`. Esc and scrim click close, focus moves to the first field, Tab stays inside, focus returns to the trigger on close. `ModalPanel` is the panel on its own.


## 4. Component inventory

Name = Figma component name. Build each as one React component with the listed variants as props.
Built so far are shown on `/#/components`:
- `src/components/ui`: buttons, controls, menus, fields, chips, context pills, progress
- `src/components/layout`: MainSidebar (Sidebar 2), ProjectSidebar, OutlineSidebar, EditorTopBar, PreviewTopBar, AppShell, ProjectShell, EditorShell
- `src/components/content`: ChatComposer, UserMessage, FileChip, GapList, SourceRow, ProjectCTA, ActionCard, RecentItem, ProjectCard, ImportCard, GapBanner, Dropzone, FileRow, FileCard, DropSlot, StageColumn, SortingCard
- `src/components/content/Decisions.tsx`: EvidenceCard, SuggestionCard, SummaryCard, DecisionTable, DecisionRow, DecisionDetailPanel (editing prop), AiTag
- `src/components/content/Review.tsx`: ScoreCard, FixItem, FeedbackItem (applied prop), ReadingCard, HighlightSentence, SourceCard
- `src/components/content/Story.tsx`: ExplorationCard, EvidenceRow, TradeOffCard, OutcomeMetric (empty when before or after is missing), RationaleSection, QuestionBlock
- `src/components/content/Publish.tsx`: ConnectionCard, CaptionCard, DeviceMockup, PageRow, ReadinessRow, DestinationOption, SiteTemplateCard, PreviewCard
- `src/components/content/Team.tsx`: AddTeammate, ContributionRow, ShareMeter, RoleLine, TeammateModal | `src/components/ui/Modal.tsx`: Modal, ModalPanel
- `src/components/ai/AiSettingsDialog.tsx`: AI settings (token and model), opened from the avatar menu in the Main Sidebar
- `src/components/ui/AuthButtons.tsx`: OutlineButton (Figma "Button" 215:3397, Sign in / Sign up), ProviderButton (Figma "Button 2" 237:2695, Continue with Google or Outlook, grey-900 fill, hover grey-800). Only for Welcome and Login, outside the button hierarchy
- `src/components/content/Prompt.tsx`: PromptInput (182:776 with its Default, Hover, Text Enter and File enter states | + or drop attaches files as File Chips, up to 10 files of 25 MB | a pasted Figma link becomes a chip with the Figma logo and the file's name (from the link, then Figma's own name through the Worker), sent as the link | grows upward as the text gets longer | Send turns primary-400 once there is text or a file and does nothing while empty | Enter sends, Shift+Enter adds a line), PromptGlow (198:2166, pink and blue lights on a continuous 12s loop)
- `src/components/brand/Logo.tsx`: LogoMark (the exact Figma path of 182:755, grey-200), WordLogo (the outlined Figma export of 182:763, "Casespace" in NATS 34px, -6%, grey-100, 114 x 22.3 with the p's tail), SystemLogo (177 x 22, word 9px after the mark, capital 2.4px from the top, the p's tail hangs below the row | `size="lg"` is the 25px version on Login | `size="xl"` is Bento Brand, 1.62x). Never set the word as live text
- `src/components/brand/`: PortfolioBento (Portfolio Grid 225:1270, scrolling bento), DotBackground (244:1049, a canvas dot grid: one ring wanders across it, its colour gliding slowly between primary-400 and secondary-400, pushing the dots out from its edge and leaving a short glowing trail, asked for | one still frame with reduced motion)
- `src/components/content/Onboarding.tsx`: OnboardingQuestion (264:2652), OptionsPrompt (259:1825), TextPrompt (269:3293, 279:2260), ChoicePrompt (273:1331), ToolsPrompt (289:2711), OnboardingBento (281:2849) with BentoBrand, BentoWebsite (empty | linked | has | starter), BentoWorkspace (waiting | naming | named), BentoStudy (waiting | asking | answered | skipped), BentoWorkFields (picking | answered | skipped, ghost tiles), BentoDoodleStrip (tools lit at step 5), ToolLogo
- `src/components/icons/BrandIcons.tsx` tool logos exported from Figma: Canva, Sketch, Photoshop, Illustrator, Google Docs, Framer (Framer draws in currentColor so it shows on a light selected chip)
- `src/components/icons/BrandIcons.tsx` also has GoogleLogo and OutlookLogo
- Showcase sections pass sample content as props. Components never default to sample content: the Main Sidebar shows "Guest | Signed out" until the app passes the signed-in user
- Shells fill their parent's height: wrap a route in `h-screen`

Images in the frames (covers, thumbnails, profile pictures) are context only. Components show an empty grey-800 slot (`ImageSlot`) until a src comes in from user data.

Where the Figma Components section differs from the notes below, the Figma build wins:
- Button 3 rests on grey-950 (hover: grey-800 fill, grey-700 border)
- Button 4 nav item rests on grey-975, hover grey-950, selected primary tint
- Text Field focus is a grey-600 border (the 2px primary-400 focus ring is for keyboard focus on buttons)
- Option Chip 2 selected is a grey-000 fill with grey-950 text
- Icons use lucide-react; Figma and Google Drive logos live in `src/components/icons/BrandIcons.tsx`
- Log out in the sidebar is a small quiet chip (Label S, px 10, py 6, radius 8), hover white fill with grey-950 text
- Action Card and Recent Item use a grey-800 border, grey-950 fill, hover grey-900
- Modal: radius 14, grey-700 border, shadow-modal, subtitle Label M grey-000 at 60% (Teammate Modal 709:7386)
- Preview Card is a light card (grey-000 fill, yellow-400 avatar and CTA) because it shows the published site, not the app
- "AI suggestion" tags are grey-700 fill with secondary-300 text (`AiTag`)
- Onboarding: the prompt's return button turns primary-400 once there is an answer (Figma keeps it grey), same as Welcome | Illustrator uses the brown and orange mark in the prompt chip too (Figma's chip shows a plain grey square) | at step 5 unpicked tool slots fade to 40% so picks read live | a typed work field is a grey-000 chip with an x (Option Chip `tone="light"`)
- Welcome and Login assets (dot PNG, glow SVGs, Outlook icon) are rebuilt in CSS and inline SVG because Figma asset downloads are blocked. The bento loop moves exactly one grid per cycle so it never jumps (Figma moves 866.9 of 986)
- Bento tiles (225:643) match the side panel: grey-975 fill, Grey/300 dashed stroke 6/6 centred on the edge, radius 10. The stroke is an SVG rect because CSS dashed borders can't set dash length, drawn 1px at 20% to stand in for Figma's 0.2px. Empty example tiles stay grey-975, an image only renders when there's a src
- The prompt glow loops continuously on 12s: Figma's motion runs 12s then holds for 12s, the hold is removed so the lights never stop
- Decorative loops (bento scroll, glow, dot rings, loader) stop when the user prefers reduced motion
- Welcome second paragraph is Body XL 16 (the frame has Body S 13), Sign in / Sign up hovers to a primary-400 fill with a white label, and the prompt's Send turns primary-400 once filled (Figma keeps it grey)
- Hover looks with no Figma frame: Decision Row grey-900, Add Teammate full grey-000 label, card borders step up to grey-700 or grey-600

Brand and icons
- Logo, Word Logo, System Logo: O mark + "Casespace"
- Nav Icons (Home, Projects, Community, Connections, Portfolio site, Review a case study, Decision Log, Style kit, Timeline, Publish): use lucide-react equivalents (home, folder, users, share-2, globe, file-search, signpost, palette, columns-3, send)
- AI Icons (Paperclip, Arrow Up, Arrow Right, Chevron Down, Import, Shorten, Sparkle), Menu Icons, Screen Icons: lucide-react
- Google Icon (Google | Outlook), devicon figma and tool logos
- Profile Pic (40 round), AI Avatar (28 round, O mark)

Text
- Heading, Paragraph, Dynamic Heading, Screen Header (title H2 + subtitle Body L grey-300 + optional back link)

Buttons and controls
- Primary Button (Default | Hover)
- Secondary Button (Default | Hover | Danger | Quiet | Quiet Hover | Accent)
- Button, Button 2 (auth buttons), Button 3 (New Project), Button 4 (nav item: Default | Hover | Selected)
- Icon Button (Default | Hover), Send Button (primary-400 circle 34, white arrow up)
- Skip Button, Checkbox (Checked true | false), Radio (Selected true | false), Toggle (On | Off), Toggle Row
- Segment + Segmented Control (Selected = primary tint), Tab Item (Selected = 2px primary underline)
- Select Field (Default | Open), Menu Item (Default | Hover | Selected with check), Font Menu
- Color Swatch (Default | Selected ring)
- Page Row (Included | Excluded), Readiness Row (text + Fix now), Destination Option (Default | Selected)

Inputs and chips
- Text Field (Default | Focused: grey-600 border), Search Field (search icon, 40 high)
- Prompt Input (Default | Hover | Text Enter | File enter), Writer Input (sparkle icon)
- Option Chip (Default | Hover | Selected = primary tint), Option Chip 2 with a tool logo (Selected = grey-000 fill, grey-950 text)
- Tag (Neutral | Warning | Impact | Success), Person Chip (initial circle + name), Follow-up Chip
- Context Pill (Type Project | Source, Value, State Default | Hover | Open) with Project Dropdown and Source Dropdown that open BELOW the pill
- Source Item (Default | Hover | Selected)

Progress and loading
- Loader, Loader07 (spinner 48), Progress Bar (Empty | Filled) and Progress system (3 bars for onboarding)
- Step Progress (6 segment bar for Q1 to Q6), Stage (Done | Current | To do), Step Item and Step Row (Done | Working spinner), Count (Default | Success | Warning), Count Row

Onboarding
- Onboarding Prompt 1 to 5 (states Empty | Selected | Typing | Yes selected | No selected), Question, Login System

AI and conversation
- Chat Composer (720 wide: textarea, paperclip, Project pill, Source pill, Send)
- User Message (light bubble grey-000 fill, grey-950 text, right aligned) with file chips under it
- Gap List + Gap Row (yellow alert icon rows), Source Row, Project CTA (right rail card with Primary button)
- Recent Item, Action Card (Home: icon tile, title, description, arrow; Default | Hover)

Projects and files
- Project Card (cover image, title, Tags, status line with yellow icon, 4 Stage dots Import | Decisions | Write | Publish)
- Import Card (dashed "+ Import another project"), Dropzone (dashed, upload icon, Browse files Accent)
- File Chip icon by kind: Figma logo for a Figma link, image icon for images, a page with PDF in it for PDFs, file icon otherwise (`chipKind`, `PdfIcon` in Chat.tsx)
- File Row (Done check | Uploading with bar and percent), File Card (Default | Dragging), Drop Slot ("Drop here")
- Sorting Card (spinner, title, progress, Step Items, Danger Cancel)
- Stage Column (title + Count + File Cards), Gap Banner (yellow border, list of gaps, Fix gaps Accent)

Content and previews
- Output Card, Settings Card, Preview Card (style kit live preview), Highlight Sentence, Source Card
- Site Template Card (Selected | Default), Connection Card (Connected | Default | Selected), Caption Card (Written | Empty)
- Doc Preview, Phone Mock, Frame Thumbnail, Exploration Preview, Template Preview, Template Card, Image Placeholder, Strip Thumb, Thumbnail, Screen Thumb, Mini Screen, Device Mockup

Decisions and feedback
- Metric, Decision Card, Evidence Card ("Linked" green tag + quote), Suggestion Card (dashed border, "AI suggestion" pink tag, Accept Primary | Edit Quiet | Reject Danger)
- Summary Row, Summary List, Summary Card
- Decision Table Header, Decision Row (Default | Selected), Decision Table, Decision Detail Panel (Default | Editing)
- Score Row, Score Card, Fix Item, Feedback Item (Open | Applied), Reading Card
- Exploration Card (Default | Selected), Evidence Row (Default | Selected), Trade-off Card (gained green | gave up yellow), Outcome Metric (Found | Empty), Rationale Section, Question Block

Team
- Add Teammate (chip button), Contribution Row (part name, owner, Mine | Shared | Teammate's segment), Share Meter (track grey-700, fill secondary-400), Role Line, Teammate Modal

Window Panel (182:774): one variant per screen. In code this is just the App Shell + the screen.


## 5. Routes (HashRouter so GitHub Pages works)

```
/#/welcome                         Welcome
/#/login                           Log in
/#/onboarding/:step                Onboarding 1 to 5 (+ skipped and a/b states inside)
/#/                                Home (redirect from /home)
/#/home/first-visit                Home | First visit
/#/ai/:mode                        AI conversation  mode = files | review | short
/#/start-from-figma                Start from Figma
/#/projects                        Projects
/#/projects/new                    New project (+ sorting overlay)
/#/projects/:id/timeline           Project timeline
/#/projects/:id/decisions          Recover decisions (+ complete state)
/#/projects/:id/contribution       Contribution (+ Add teammate modal)
/#/projects/:id/case-study         Editor (+ Publish modal)
/#/projects/:id/preview            Preview
/#/projects/:id/visuals            Visuals (Mockups | Mockups ready | Captions)
/#/projects/:id/publish            Publish (+ Custom domain modal)
/#/recover                         Recover a decision start (Existing | New project)
/#/recover/q/:n                    Questions 1 to 6
/#/recover/rationale               Rationale ready
/#/decision-log                    Decision log (+ Editing)
/#/review                          Review a case study start
/#/review/:id                      Reading, Suggestions, How it reads, Upload modal, Version 2
/#/short-version                   Make a short version (+ select menu, result)
/#/community                       Community
/#/community/:templateId           Template details (+ Use template modal)
/#/connections                     Connections (+ Connect Notion, Disconnect modals)
/#/portfolio                       Portfolio choose template
/#/portfolio/site                  Portfolio site (+ Site is live modal)
/#/style-kit                       Style kit (+ font menu)
/#/site                            The portfolio site full page (View site)
/#/components                      Component library with sample data (for checking against Figma)
```
Modals and in-page states are component state, not routes, unless listed.
Code: routes in `src/App.tsx`, path helpers in `src/app/paths.ts`, shells per route in `src/app/layouts.tsx` (BareLayout, AppLayout, ProjectLayout, EditorLayout, PreviewLayout). Each screen is its own lazy-loaded file in `src/pages/screens`.
Session guard: `RequireSession` in `src/app/layouts.tsx` wraps Onboarding and every app screen, and sends anyone signed out to /welcome (`useAuth().status`).
Bad params redirect: unknown project id to /projects, onboarding step outside 1 to 5 to step 1, question outside 1 to 6 to Q1, unknown AI mode to /ai/files, unknown review id to /review, anything else to /.


## 6. Data and AI

AI runs through the Casespace AI Worker (`worker/casespace-ai.js`, Cloudflare, free plan) so signed in users need no token. The Worker holds GEMINI_KEY and FIGMA_TOKEN as Cloudflare secrets, answers only the Casespace site, and passes requests straight through (native Gemini `streamGenerateContent`, Figma files, image exports and rendered images). Its address is `AI_PROXY` in `src/services/aiService.ts` (VITE_AI_PROXY overrides it), not a secret. Google's new "AQ." keys only work on Gemini's native endpoint, not the OpenAI compatible one, so the app sends a native Gemini body. A Hugging Face token saved in AI settings is an optional override. Figma files must be shared with the team Figma account ("Anyone with the link can view"); up to 10 screens are rendered as small JPGs so Gemini sees the design, and uploaded images are sent as images too.

The app's content always comes from the user: what they type, upload, connect and decide. The components stay the same, the content changes.
Sample data (`src/data/sample.ts`, copied from the Figma frames) is ONLY for the `/#/components` showcase. App screens, the store and aiService never import it, and `npm run build` fails if they do (`scripts/check-sample-imports.mjs`).

- `src/data/types.ts` holds the domain types (User, Project, ProjectFile, Decision, ReasonSuggestion, ContributionPart, Teammate, Review, Connection, Conversation, CaseStudy with its Short and Long versions).
- `src/data/integrations.ts` holds product config: the integrations Casespace offers (all start disconnected), timeline columns, new project stages.
- Sign in: `src/services/auth.tsx` (`AuthProvider`, `useAuth()` with status, account, signIn, signOut) on Firebase Auth (`src/services/firebase.ts`, loaded on demand so Welcome never waits for it). Sign in uses `signInWithPopup` because GitHub Pages isn't Firebase Hosting and browsers that block third-party storage break the redirect flow there.
  - Config: Firebase project `casespace-162a0`, web config committed in `src/services/authConfig.ts`. It is not a secret (it ships in the built JS either way): access is controlled by the providers enabled in Firebase and its authorized domains, which must include `rxshn22.github.io`. `VITE_FIREBASE_*` variables (`.env.local`, or repo Actions variables through the deploy workflow) override it.
  - Microsoft (Outlook) sign in is parked: `firebase.ts` still supports `microsoft.com` (tenant common) for when an Azure app registration exists; `auth.tsx` routes Outlook to the guest pass until then.
  - Testing: `firebase emulators:start --only auth` plus `.env.emulator.local` with `VITE_FIREBASE_AUTH_EMULATOR=http://127.0.0.1:9099`, then `vite --mode emulator`. In that mode only, `window.__casespaceEmulatorSignIn(provider, email, name)` signs in without the popup.
- Onboarding answers live in the store as `onboarding` (`OnboardingAnswers` in `src/data/types.ts`: each answer is `{ skipped: true }` or `{ skipped: false, value }`, undefined until reached), saved per step. Options and rules (work fields, tools, template suggestions, the fields note, workspace suggestion, site slug) are product config in `src/data/onboarding.ts`.
- `src/store/AppStore.tsx` keeps app state in React context + localStorage, versioned. One store per account: `casespace:store:<uid>`, and `main.tsx` remounts the store when the account changes, so two people on one browser never see each other's work. Signed out, nothing is saved. It starts EMPTY: no user, no projects. `user` (the profile onboarding fills in) is how Login picks Onboarding or Home, and logging out never deletes it. Accept a suggestion and it shows in Decision log, add a teammate and it shows in the chip row, publish and the project's stages flip to Done.
  - Read with `useStore`, `useProject`, `useProjectFiles`, `useProjectDecisions`, `useAllDecisions`. Change with `dispatch` or `useStoreActions()` (createProject, addFiles, removeFile, deleteProject, resetAll).
- `src/services/fileStore.ts` keeps uploaded files and their extracted text in this browser (IndexedDB `casespace-files`). Text comes out of .txt .md .csv .json (as is), .pdf (pdfjs-dist, page by page) and .docx (mammoth). Images are kept but marked "unsupported" for text. pdfjs and mammoth load only when such a file is uploaded.
- `src/services/context.ts` builds the context for every AI call from the user's own data: project summary, role line, who did what, teammates, decisions, file list and file text (files the user picked first, ~24k characters in total).
- `src/services/aiService.ts` exposes `chat`, `suggestReason`, `reviewCaseStudy` (with the earlier version's suggestions for a new version), `applySuggestion` (checked find and replace edits), `readLink` (Gemini URL context), `shortVersion` (format, tone and a word target), `writeCaption`, `rewrite`, `testConnection`. Screens call them through `useAi(projectId)` in `src/services/useAi.ts`, which adds the context.
  - NO SCRIPTED ANSWERS. Every answer comes from a live model reading the user's context. Prompts tell the model to use only that context, never invent research, numbers or quotes, and say what to upload when something is missing.
  - Live AI: Gemini through the Casespace AI Worker (see the top of this section), the Worker tries its MODEL variable first (optional), then FALLBACKS newest first (`gemini-3.8-flash`, `gemini-flash-latest`, …), moving on when a model is busy, out of requests or retired, and stopping on a bad key. Optional override: a Hugging Face token in AI settings uses `https://router.huggingface.co/v1/chat/completions` (default model `meta-llama/Llama-3.1-8B-Instruct`).
  - Never hard-code a key or token: GitHub Pages sites are public and anyone can read bundled code. Keys live only in the Worker's Cloudflare secrets, a personal token only in the user's localStorage.
  - Every call returns `{ ok: true, text, data }` or `{ ok: false, error, message }`. Errors: not-connected, unauthorized, model-unavailable, rate-limited, timeout, network, bad-response. Screens show `message` with a way to fix it (Open AI settings, Try again). Never fill the gap with a made up answer.
  - Every answer follows the text rules: plain sentences, no periods at the end of lines, " | " between short facts (`cleanText` enforces the line ends).
- Community templates and layouts are Casespace-made product config (`src/data/community.ts`). Case studies shared by other designers need a shared source (a backend); until then that tab says so.


## 7. Interaction rules

- Hover on cards: border grey-600, 150ms. Hover on nav items: grey-950 fill.
- Selected states use primary tint, never solid white.
- Back links "← Home", "← All projects", "← Publish" go to the obvious parent.
- Loading screens (Sorting) auto advance after 2.5 s. Review reading moves on when the real review finishes, its steps say what is happening.
- Empty states keep the same layout with one line of grey-400 text and one action.
- Keyboard: Enter submits composers, Esc closes modals and menus, focus ring 2px primary-400.
- Min width 1280. Below that the sidebar collapses to icons (72 wide). No mobile layout needed.
