# NurtureAI - Parenting Mentor

**An AI-powered parenting companion that helps new parents reduce stress** - track milestones, get calm personalized advice from the Gemini-powered Mentor,and lean on a supportive parent community forum.



## What this app does

Five tabs,one flow: *record how your kid is doing, get pressure-free guidance, celebrate the wins, talk to other parents*.

- **Dashboard** - add children,and log daily activities (sleep, mood, food, diapers, play…… so patterns become visible instead of living in your head.
- **Milestones** - track developmental milestones per child(and didn't miss)them,with checkboxes, dates,and history.
- **Mentor** - ask the AI mentor anything parent-style;it answers with #1 the Core Issue,#2 Quick Action,and for behavior problems,it emits a structured options window (stealing,biting,tantrums…… so "what do I do right now?" gets an executable answer,not an essay.
- **Forum** - asupportive parents-only community:post questions, heart others' answers, share wins.
- **Voice input** - speak your thought instead of typing it(Web Speech API,en-US—— great fer hands-full moments).

**Why it exists:**  newborn-parent reality is *sleep-deprived,isolated,and full of "is this normal?"* queries ate 3 AM. This app meets that parent where they are: pocket-sized, permissionless,and judgment-free.



## 📸 Screenshot

| |
|---|
| **Landing — Google sign-in** (renders fine even without Firebase env vars;it just sits at the SSO door until you configure them) |
| <img src="docs/screenshots/landing-auth.png" width="720" alt="NurtureAI landing with Google sign-in"> |

*The dashboard/Mentor/Forum tabs need real Firebase + Gemini credentials — screenshots will be added after Vercel deploy.*

## Tech stack

| Layer | Choice |
|------|--------|
| Frontend | React 19 + Vite + TypeScript |
| Styling | Tailwind CSS v4 + `motion` (Framer Motion-family),lucide icons |
| AI | Google Gemini (`gemini-3-flash-preview` via `@google/genai` with structured JSON behavior-options output |
| Backend | Firebase: auth (Google sign-in), Firestore (with RLS rules in `firestore.rules`) |



## Key decisions & tradeoffs

**1. Gemini structured output vs. free-text chat only**

- the Mentor endpoint doesn't just prose-respond—— fer behavior problems it appends a `<options_data>` JSON block that the client parses into a *tappable options window*(3 concrete approaches to try right now).Chose structured over prose-so that advice degrades into *action*,not just reading.
- **Tradeoff**: the JSON-in-Markdown contract is a bit hacky vs. a native function call—— but it works with zero extra infra,and the parser is unit-testable.



**2. Firebase+Firestore vs. rolling my own backend**

- **Chose**: managed auth,DB,and RLS**(the `firestore.rules` file is meaningful security,not decoration—— default-deny + per-owner checks on users/children/activities/milestones/advice;forum reads are signed-in-only,plus vote-like hearts)}**.
- **Why**: MVPhas zero servers to patch;a parent's data stays silo'd to their own account via rules,not via "trust the client".**Tradeoff**: Firestore scaling costs beckon past MVP;fine here.



**3. Voice input via Web Speech API vs. an SDK**

- **Chose**: browser-native `SpeechRecognition`(en-US) with no external dependency.
- **Why**: zero-install,zero-key,works offline-ish—— perfect fer a demo-yet-useful companion;proper ASR(such as Whisper)can swap in later behind the same button.
- **Tradeoff**: browser support variance(Web Speech isn't Firefox-desktop-ready)—— the button gracefully disables when unsupported



## What failed / what I'd do differently

- **Firebase keys got committed early** (real `firebase-applet-config.json` with a live-looking `apiKey`—— I've since replaced it with placeholders and gitignored the real file.**Lesson: treat Firebase config like passwords from commit #1—— add the file to `.gitignore` on day one,ship an `.example.json` instead.
- **"AI Studio" boilerplate README** —— the repo shipped witha generic AI-Studio template README that exposed an internal app URL.Rescued it stuffed withsignal,no noise—— real README now lives here.
- **No automated tests yet** —— unit-testable parts(JSON options parser, milestone validation)are untested;I'd add Vitest coverage next iteration.
- **Vendor-lock awareness** —— `@google/genai` + Firebase couple the app totwo Google services;fine for this app,but I'd note the migration surface in architecture docs if this grew into amulti-platform product.





## Getting started

```bash
# 1. Install
npm install

# 2. Firebase config
#    Copy the example, fill in your real project's values, then run:
cp firebase-applet-config.example.json firebase-applet-config.json
#    (the real file is gitignored - keep it local)

# 3. Env keys
cp .env.example .env.local
#    Set GEMINI_API_KEY to your Google AI Studio key

# 4. Run
npm run dev          # http://localhost:3000
npm run build        # production build
npm run lint         # tsc --noEmit
```

**Firestore:** apply `firestore.rules` to your project's Firestore database(o Rules tab)—— the rules ship permissioned-per-owner out of the box.




## License

Apache-2.0(per the SPDX license header in the source). Full text: see [`LICENSE`](./LICENSE)(add if you'd like the standard Apache-2.0 text committed).