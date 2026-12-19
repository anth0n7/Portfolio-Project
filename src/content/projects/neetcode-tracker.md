---
title: NeetCode Tracker
kind: Desktop app
order: 2
label: clouds
track: 24-hrs-in-tokyo
summary: A Mac app that tells me which coding problems to review each day. It schedules reviews of the NeetCode 250 with the SM-2 spaced-repetition algorithm, and keeps everything in one SQLite file on my laptop.
highlights:
  - SM-2 adapted to three buttons (Easy, Struggled and Needed solution), with every scheduling rule written down in a spec and covered by tests.
  - The scheduler takes today's date as an input and never reads the clock or the database, so any day can be tested without faking time.
  - It's a real desktop app. Electron runs it locally, it backs up its own data, and it explains problems in plain language instead of crashing.
tech: [Next.js, TypeScript, SQLite, Drizzle ORM, Electron, Tailwind CSS, Vitest]
links:
  - { label: GitHub, href: "https://github.com/anth0n7/neetcode-tracker" }
gallery:
  - src: ../../assets/projects/neetcode-today.png
    alt: "The Today page: problems due for review, each with Needed solution, Struggled and Easy buttons"
    caption: "Today. The problems due for review, each logged with one of three buttons."
  - src: ../../assets/projects/neetcode-problems.png
    alt: "The Arrays & Hashing group opened up: each problem with its difficulty, status (Mastered or New) and next review date"
    caption: "All 250 problems, grouped by pattern, each with its status and next review date."
  - src: ../../assets/projects/neetcode-progress.png
    alt: "The Progress page: 31 of 250 solved, a chart of attempts over the last 7 days, and progress for each pattern"
    caption: "Progress: problems solved, attempts per day, and how far along each pattern is."
---

## Why I built it

Solving a problem once doesn't mean I'll remember the pattern a month later. While working through the NeetCode 250, I wanted something to tell me each morning which solved problems to look at again, instead of rereading everything or trusting my memory.

## What it does

After each attempt I log how it went: **Easy**, **Struggled** or **Needed solution**. The app works out when I should see that problem again, and shows:

- what's **due today**,
- all 250 problems grouped by **pattern**, so weak areas stand out,
- my **progress**, with a one-line key insight saved for each problem (the idea, not the code).

The goal I set was that logging an attempt takes under 10 seconds.

## How it's built

- **App:** Next.js and TypeScript, styled with Tailwind CSS.
- **Data:** SQLite through Drizzle ORM, in a single file on the Mac. There's no account, no sync and no server anywhere else.
- **Desktop:** Electron starts the built Next.js server on `127.0.0.1` and opens it in a window, so nothing is reachable from other devices.
- **Tests:** Vitest, run against throwaway SQLite files. One command runs lint, type-checking, the production build and the tests.

## Decisions I'd point out

### SM-2, adapted on purpose

SM-2 was designed for flashcards graded 0 to 5, so three buttons meant making choices. Easy counts as 5, Struggled as 3 (a pass, barely) and Needed solution as 1 (a fail). A fail brings the problem back tomorrow without lowering how fast its gaps grow, as in the original algorithm. Reviewing early can't game the schedule: a fail still counts, but an early pass changes nothing. Each choice is recorded in the spec next to the alternative I turned down.

### Exact rounding

The ease factor is stored as a whole number of hundredths. With decimals, a calculation that should give exactly 130.5 can come out as 130.49999 and round the wrong way.

### A scheduler that's easy to test

The scheduler is a pure module. It takes today's date as an argument and never reads the clock or the database, so tests can check any date without mocking time.

### Built to live on my laptop

Each time it starts, it backs up the database (once a day, keeping the newest seven, and always before an update changes the database's structure). If something goes wrong, it says what happened and how to fix it instead of showing a blank window.
