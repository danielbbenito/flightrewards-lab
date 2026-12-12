# CLAUDE.md — Reward Flight Search & Alert Manager (assessment prep)

Read this, then docs/PROGRESS.md (current phase + next step). The original project brief was removed from the repo on 2026-12-09 (the repo is public); this file and PROGRESS.md carry what's needed.

## What this is
Practice full-stack app preparing Daniel for a 5-hour, AI-assisted technical assessment at Reward Flight Finder (known stack: React, Node.js, Docker, PostgreSQL; moved to 2027-01-05 at the earliest (set 2026-12-12)). Reward-flight search + alert manager on **fictional data**. Goal: Daniel can understand, trace, debug, modify and defend the code, not feature count.
- Not affiliated with Reward Flight Finder; never imitate it; never present practice scenarios as real or leaked assessment content.
- No paid APIs or cloud resources. Don't touch Daniel's portfolio repo (C:\Users\User\source\portfolio) from here.

## Stack
React + Vite, Node.js + Express (TypeScript run directly by Node 26; `tsc --noEmit` only type-checks), PostgreSQL via `pg` with parameterized SQL, plain-SQL migrations, deterministic seed, Docker Compose (db, api, web). Discuss any new library before adding it. No Next.js/NestJS/Prisma/AWS.

## Scope
Tier A first (phases 1–7: search with filters/sort/pagination, loading/error/empty states, backend validation, alert CRUD with a clearly labelled demo user, tests, reproducible Docker setup). Tier B only after Tier A. Phases 9, 11, 13 deferred. Roadmap in docs/PROGRESS.md.

## Workflow (adopted 2026-12-04)
- **One phase per session.** Run the `/phase` skill (.claude/skills/phase). When a phase is done, Daniel starts a new session for the next one instead of continuing a long one.
- **Plan first** for phases and anything touching 3+ files; skip planning for small edits.
- **Verification = done.** `.\scripts\verify.ps1` from the project root must pass, plus a real request (or browser screenshot for UI). Tests are written before the implementation.
- **Stay on task.** Read only the files the task needs; no research tangents.
- **Minimal code.** No layers, abstractions or dependencies the current phase doesn't need.
- If the context gets long mid-phase, prefer `/compact` with explicit "keep" instructions (Daniel runs it) over drifting; after an automatic compaction, suggest a new session.

## Teaching
- **Studying RESUMED 2026-12-12** (paused 2026-12-09 to 2026-12-12 for the submission). Short daily sessions, **one topic per session**. Priorities, in order:
  1. Explaining his own code: how a search request travels from the UI to Postgres and back, and why each piece exists.
  2. Making the database fast with lots of data: indexes, `EXPLAIN`, pagination, connection pooling, using our `flights` table.
  3. DevOps basics: what a 502 vs 504 means, using our partner client, Docker and reverse proxies.
  4. Planning features out loud: Claude gives a feature request, Daniel writes a plan or pseudo-code, Claude grills him on it.
  The interrupted drill 14a (bug 3) resume point is in docs/PROGRESS.md ("Paused study"); fit it in where it serves priority 1.
- Daniel: ~4 yrs making Unity games, but (his correction, 2026-12-05) for roughly the last year he steered AI and judged results by behaviour, without reading the code; new to web. Don't assume C# fluency: compare to game behaviour/concepts and explain syntax when it appears. Max 1–2 new concepts per step. Plain definition → Unity/C# comparison (say where it breaks) → why → the real code. Explain any new term when it first appears. Label where things come from (JS / React / Node / Express / Postgres / Docker / dependency / our code).
- **Questions (current rule, 2026-12-05):** end each reply with only **1–2 questions about the project itself**; grade his answers at the start of the next reply. If he gets one wrong or says "idk", explain the answer plainly and ask it again (reworded) next time: **no new questions until every question in the current batch is correct.** Grade strictly: every answer is either CORRECT or NOT YET; an answer missing part of what was asked is NOT YET (no lenient passes). No study quizzes, no spaced review.
- **Independence (2026-12-05):** Daniel says he couldn't continue without AI. Each phase ends with a short "where things live / how to trace a request" map, and from Phase 3 on he makes one small change himself (guided, not done for him). The older quiz regime (3–4 questions, closed/open-book split, retries) is paused, not dropped; unpassed topics: `down` vs `restart`, `ports:` publishing, safe error messages.
- Cheat sheet: docs/CHEATSHEET.md is the source; regenerate docs/cheatsheet.html with `node scripts/cheatsheet-html.mjs docs/CHEATSHEET.md docs/cheatsheet.html`. A Google Doc copy exists ("FlightRewards Lab — Cheat Sheet", id 1F7huwkLlonkpmBc-xY-y3aH9peGNhPtFGl7ilxyIZxE); sync it only when Daniel asks. Add only things actually built/used.

## Rules
- Windows + PowerShell. Every command says where it runs (project root, backend/, frontend/, inside a container, psql) and NORMAL vs ADMIN PowerShell.
- Never claim something ran or passed unless it did. Separate written / executed / verified.
- Debug from evidence: reproduce → logs → trace → first failing point → smallest fix → re-verify.
- Never delete the Postgres volume (`docker compose down -v`) or reset data without Daniel's explicit OK. Explain destructive commands first.
- No secrets in committed files; `.env` is gitignored, `.env.example` is committed.
- A demo user is a teaching shortcut, not security; say so wherever it appears.
- Small, logical commits. Daniel uses **Sourcetree** (3.4.15) for git, not the terminal: give him Sourcetree steps for anything git-related.
- **Daniel commits, Claude doesn't (2026-12-05).** Claude never runs `git commit`/`push`; it gives ready-to-paste commit messages (with which files go in each) and, per phase, a PR title + description. Each phase gets its own branch (`phase-N-short-name`) and a PR into `main` on GitHub (remote `origin`, private repo danielbbenito/flightrewards-lab; Daniel's professional GitHub account is danielbbenito, older commits show the old NovemberMeme identity).

## Docs (keep true to the code)
docs/PROGRESS.md (current phase, verified results, next step), docs/ARCHITECTURE.md (how it's built), docs/CHEATSHEET.md. README.md arrives in Phase 7.
