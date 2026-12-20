# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary: Vietnamese IELTS candidates.** They have a target band and an exam date, and judge the product by whether it gets them ready. When needs conflict, they win.

They are students and working adults who study 10 to 30 minutes a day, often on a phone. Their job each day: open the app, do the right next thing, and keep what they learned last week.

Near-beginners (A1-A2) also use the course. Those levels are pre-IELTS: foundations, not exam practice.

A separate admin role manages lessons, theory, vocabulary and questions.

## Product Purpose

eng-growth is a step-by-step IELTS Academic course from A1 to C2, explained in Vietnamese. It exists so that short daily study adds up instead of being forgotten. Success means learners come back daily, remember what they studied, and move up the levels towards their exam.

## Positioning

Three things are central, confirmed by the owner:

1. **What you learn stays learned.** Wrong answers are saved and come back, and vocabulary returns on a spaced schedule. The promise is "học chậm mà chắc".
2. **One clear plan per day.** The app decides today's session, so the learner never has to choose what to study.
3. **Study finds you while you browse.** The browser extension brings the next lesson or due reviews to the page the learner is already on.

## Operating Context

- **Web app:** daily plan, roadmap, grammar, vocabulary, reading, writing, review, progress, streak.
- **First visit:** guests see a landing page with a sample question, then register. Onboarding asks for an optional exam goal, suggests a starting level with a short quiz, and ends on the first day's real lessons.
- **Browser extension** (Chrome, Edge, Brave; MVP, loaded unpacked): prompts every 15 minutes by default, uses the site's login, opens the next lesson until the daily goal is met, then reviews. It stays quiet when nothing is left to do.

## Capabilities and Constraints

**Destination (committed):** the full A1 to C2 course in all four skills, including Listening and Speaking.

**Built today (checked 2026-12-15 against the repo, not the live database):**

| Area | State |
|------|-------|
| Vocabulary | Deep at A1 and A2 (25 topics each; 1,500 and 2,000 words). Thin from B1 up. |
| Grammar | A1 is deepest (20 of 40 lessons). Few lessons per level from A2 up. |
| Reading | A1 only: 10 units and an exit test. |
| Writing | Units at every level, A1 to C2. |
| Listening, Speaking | Curriculum documents only. Not in the app. |

**Known gap:** the primary user is an IELTS candidate, but the deepest content is pre-IELTS. Learners can save a target band and exam date, which are for tracking only and do not change the lessons. Design and copy must not imply exam readiness the content does not yet support.

**Constraints:**

- Anything not built must be shown honestly as not ready, or left out.
- Every learner number on screen comes from real data. Guests see what the course contains, never their own empty progress.
- IELTS Academic, not General Training. Full IELTS format starts at B1.
- No copyrighted audio or transcripts.
- UI and explanations are in Vietnamese; English is for the learning content.
- The site describes accounts as free. Future pricing is undecided.

**Terminology:** cấp độ (CEFR level), chủ đề (topic), bài (lesson), kế hoạch (daily plan), ôn tập (review), chuỗi (streak), câu sai (wrong answers).

## Brand Commitments

- **Name:** eng-growth, lowercase.
- **Motif:** a plant that grows with course progress, from seed to fruit.
- **Voice:** calm, encouraging, specific. It talks about the learner's real numbers ("3 từ đến hạn ôn"). No em dashes in UI copy.

Visual decisions live in `DESIGN.md`.

## Evidence on Hand

- Course content: `scripts/` (seed data) and `docs/curriculum/` (all levels, four skills).
- Study method and assessment rubrics: `docs/curriculum/02-study-method.md`, `docs/curriculum/01-assessment-framework.md`.
- Demo account: see `README.md`.

No testimonials, learner counts, score improvements, press or partnerships were found. Do not invent any.

## Product Principles

Derived from the confirmed answers above.

1. **Remembering beats covering.** Due reviews matter as much as new lessons.
2. **Decide for the learner.** Offer one obvious next step before offering a menu.
3. **Respect the exam.** Link work to IELTS skills where the link is real, and say when a level is still foundation.
4. **Be honest about what exists.** The full course is the destination, not a claim about today.
5. **Fit into a short day.** A 10-minute session on a phone, or a prompt while browsing, should feel complete.
