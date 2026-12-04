# CLAUDE.md — Reward Flight Search & Alert Manager (assessment prep)

Read this at the start of every session, then docs/PROGRESS.md. The full brief is docs/PROJECT_BRIEF.md (updated 2026-11-30; it replaces the earlier Next.js/NestJS/analytics plan).

## What this is
A practice full-stack app built to prepare Daniel for a 5-hour, AI-assisted technical assessment at Reward Flight Finder (stack known from another applicant's invitation: React, Node.js, Docker, PostgreSQL; his own date isn't confirmed, assume ≥ 2 weeks). It's a reward-flight search + alert manager on **fictional data**. The goal is Daniel's technical ownership (understand, trace, debug, modify, defend), not feature count.
- Not affiliated with Reward Flight Finder; never imitate it. Never present practice scenarios as real or leaked assessment content.
- No paid APIs or cloud resources. Separate from Daniel's portfolio repo (C:\Users\User\source\portfolio); don't touch it from here.

## Stack (practice choices; only React/Node/Docker/Postgres are confirmed)
React + Vite, Node.js + Express, PostgreSQL via `pg` with parameterized SQL, plain-SQL migrations, deterministic seed, Docker Compose (db, api, web), npm, ESLint, an automated test runner. Discuss any other library before adding it. No Next.js/NestJS/Prisma/AWS.

## Scope
Tier A first (search with filters/sort/pagination, loading/error/empty states, backend validation, alert CRUD with a clearly labelled demo user, tests, reproducible Docker setup). Tier B (auth, ownership, external-API simulation, alert matching, reporting) only after Tier A. Tier C improvements only with a stated problem and evidence.

## Teaching method (brief §8–10)
- Hierarchy for major systems: 1 sentence → 3 responsibilities → 9 → 27 details (don't pad) → files → functions → execution trace → decisions → testing → interview defence. Shorter for minor changes.
- Phase steps: objective → architecture → plan (new/modified files, deps, DB changes, flow, checks) → implement only this phase → verify → teach the actual code → retention test → git checkpoint.
- **CURRENT RULE (2026-12-04, overrides the quiz rule below until Daniel says otherwise):** Daniel is behind schedule and wants full focus on the project. End each reply with only **1–2 questions about the project itself** (what we just built, why it's built that way, how to run/debug it). No separate study quizzes, no retry-until-perfect gating, no spaced review of older concepts. Still grade his answers briefly at the start of the next reply. Unpassed older quiz topics (Quiz 3b: `down` vs `restart`, `ports:` publishing, safe error messages) are paused, not dropped.
- **Paused quiz rule (Daniel's rule, 2026-11-30):** 3–4 short questions on what that reply taught, skewed toward interview questions ("explain in your own words", "why", "what happens if"); include a small code-writing item once code is involved. Grade his answers at the start of the next reply. Any miss → re-explain differently, then fresh new questions on the same concepts until he scores perfect. The build keeps going regardless of quiz results; only the quiz topic is gated. Record results in docs/PROGRESS.md. One question per quiz revisits an older, already-passed concept (spaced review). Since 2026-12-02 each quiz is split: 1–2 **closed-book** questions (answer before opening the cheat sheet; recall/explain) and 1–2 **open-book** questions (cheat sheet allowed; applying it to a new situation, like in the real test). Cheat sheet: docs/CHEATSHEET.md is the source; regenerate docs/cheatsheet.html with `node scripts/cheatsheet-html.mjs docs/CHEATSHEET.md docs/cheatsheet.html`; Daniel also has a Google Doc copy (FlightRewards Lab — Cheat Sheet, id 1F7huwkLlonkpmBc-xY-y3aH9peGNhPtFGl7ilxyIZxE). Add only things actually built/used, and update all copies at milestones.
- Unity/C# comparisons when useful, and say where they break. Label where each thing comes from (JS language / React / Node / Express / Postgres / Docker / dependency / our code).
- Daniel is an experienced Unity/C# dev (~4 yrs), new to web. Not a programming beginner. Pacing: at most 1–2 new concepts per step.

## Rules
- Windows + PowerShell. Every command says where it runs (project root, backend/, frontend/, inside a container, psql session).
- Never claim something ran or passed unless it did. Separate written / executed / verified.
- Debug from evidence: reproduce → logs → trace → first failing point → smallest fix → re-verify → regressions.
- Never delete the Postgres volume (`docker compose down -v`) or reset data without Daniel's explicit OK. Explain destructive commands first.
- No secrets in committed files; `.env` is gitignored, `.env.example` is committed.
- Small, logical commits. Ordinary Markdown, no widgets.

## Docs (update at milestones, keep true to the code)
README.md, docs/ARCHITECTURE.md, docs/LEARNING_NOTES.md, docs/ASSESSMENT_PROTOCOLS.md, docs/INTERVIEW_PREP.md, docs/PROGRESS.md (phase, verified features, retention results, weaknesses, context for the next session).
