---
title: Ardua
kind: Web app
order: 1
label: sunset
track: chill-fm
summary: Phase two of my Job Search Copilot. Ardua finds jobs on company career pages, checks each one against your résumé requirement by requirement, and tracks your applications from saved to offer.
highlights:
  - Four times a day it collects jobs from the boards of about 100 companies, plus Remotive, RemoteOK and USAJobs.
  - Every match quotes the job listing and your résumé, and code checks each quote really exists before it counts, so the AI can't invent evidence.
  - The public demo has hard limits on AI spending that hold even when many requests arrive at once.
tech: [React, TypeScript, Express, PostgreSQL, Drizzle ORM, Claude API, Better Auth, Vitest, Playwright, Vercel]
links:
  - { label: Try the live demo, href: "https://ardua.vercel.app" }
  - { label: GitHub, href: "https://github.com/anth0n7/updated-job-search-app" }
gallery:
  - src: ../../assets/projects/ardua-jobs.png
    alt: "The Jobs feed: job listings from Veeva, Stripe, Canonical, GitLab and others, each labeled Good or Stretch"
    caption: "The Jobs feed. Every listing is labeled by how well you match it: Strong, Good, Stretch or Unlikely."
  - src: ../../assets/projects/ardua-match.png
    alt: "A match checklist: each requirement marked Met, Partial or Unknown, with a quote from the listing and one from the résumé"
    caption: "Why a job got its label: each requirement, with the listing's words and your résumé's words side by side."
  - src: ../../assets/projects/ardua-applications.png
    alt: "Applications grouped by stage: Saved, Applied, Interviewing and Offer"
    caption: "Applications, grouped by stage, including jobs you found somewhere else."
  - src: ../../assets/projects/jsc-Matches.png
    alt: "Job Search Copilot's saved résumé matches, each a percentage score with a list of skills"
    caption: "Phase one, Job Search Copilot: a match was a similarity score and a list of skills. Ardua replaced the score with the checklist above."
---

## Phase two of Job Search Copilot

[Job Search Copilot](https://github.com/anth0n7/job-search-copilot) was my first job-search app. You pasted in one job posting, and it scored your résumé against it, suggested edits and drafted a cover letter. It worked, but it left the hardest part to you: finding the jobs. Its match score was also a single number from comparing embeddings, which couldn't tell you *why* a job fit.

Ardua is the second version: a new app, built around those two problems. It finds the jobs itself, and every match comes with its reasons. The items on Job Search Copilot's "what's next" list made it in too: automated tests and CI, uploading a résumé file instead of pasting text, and lower AI costs.

## What it does

- **Collects jobs on a schedule.** Four times a day it reads the Greenhouse, Lever and Ashby boards of about 100 companies, plus Remotive, RemoteOK and USAJobs.
- **Explains every match.** Each scored job gets a label (Strong, Good, Stretch or Unlikely) and the checklist behind it, quoting both the job listing and your résumé.
- **Reads your résumé.** Upload a PDF or Word file, or paste the text, and it fills in a profile for you to review.
- **Tracks applications.** Each has a stage, notes and a timeline. You can also add jobs you found elsewhere.
- **Searches and saves searches**, hides jobs and companies, and lets you add companies to watch.

The [live demo](https://ardua.vercel.app) needs no sign-up. You get a private copy with a fictional junior developer, real job listings and sample applications, deleted after 24 hours.

## Problems worth explaining

### Trusting an AI's answer

A model can invent evidence that sounds right. So the AI only fills in a checklist, and it must quote the job listing and the résumé for whatever it claims. Code then looks for each quote in the original text, ignoring formatting but not wording. A quote it can't find gets one retry. If it still can't be found, that requirement becomes "unknown" and never counts for or against you. The label comes from fixed rules in code, so the same checklist always gets the same label.

### Keeping AI spending under a hard limit

A public demo that calls a paid API needs limits that hold when requests arrive together. Before each call, the app reserves the most that call could cost, inside a transaction that holds a Postgres advisory lock. Parallel requests take turns at that check, so they can't all slip under the limit at once. The real cost replaces the reservation afterwards. If a call times out, the whole reservation counts as spent, because it may still be billed. There are separate limits for each user, for all demos together, and for the whole app.

### Knowing when a job is really gone

Job boards fail, and a broken board can look like an empty one. A listing closes only after it's missing from two successful fetches in a row, and a large board that suddenly lists nothing gets three days before its jobs close. The same job found in several places is kept as one, and stays open while any of them still lists it.

## How it's built

The web app is React and TypeScript with React Router, TanStack Query and Tailwind CSS. The API is Express 5 with Zod, and sign-in is Google through Better Auth. Data lives in PostgreSQL on Neon, through Drizzle ORM. Scheduled jobs run on GitHub Actions: one collects jobs and sends unscored ones to Claude in batches, and an hourly one checks the quotes and picks the labels.

The code is split into packages, and the browser app may only import the package of shared types. A lint rule enforces that, so database code can't end up in the browser.

API and job tests run against a real, throwaway Postgres database, with only outside services faked. Every pull request runs lint, type checks, unit, integration and end-to-end tests, and a scan for secrets.

## How I used AI

I built Ardua with Claude Code, which wrote much of the code. I decided what to build and how it should behave, working through GitHub issues and pull requests, with the rules the code is held to written down in the repository.

## What's next

Résumé tailoring: a copy of your résumé adapted to one job, where every change is shown next to the reason for it.
