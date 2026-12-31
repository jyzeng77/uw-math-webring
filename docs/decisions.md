# Decisions

What has been decided and what is still open. Tasks are in [TODO.md](../TODO.md). To see how the site currently works and how to set things up, check out [architecture.md](./architecture.md).

Only record a reason here if the owner gave it. Suggestions that haven't been decided go in [ideas.md](ideas.md).

## Goals

- Connect the personal sites of Waterloo math students and alumni in one continuous ring.
- Adding or removing a member never means changing anyone else's links.
- Minimalist, playful but still academic, and not AI-looking.
- Visually inspired by the [CS Webring](https://cs.uwatering.com/), but not a copy of it.
- A simple first version that can grow.

## Decided

December 2026.

- The name is Waterloo Math Ring.
- The loop is shaped by graduation year, as long as it stays clean.
- Clicking someone in the list opens their site.
- One font for now: Jost. Euler and Old Standard were tried and disliked.
- More complex widgets are left out of the first version.
- Join requests come through a GitHub issue form. The README explains how, and the site links to it.
- Once a request is approved, GitHub adds the person automatically.
- A member's ID is their domain for now, an idea from the CS Webring.
- Three placeholder members have pages on this site, with ring links, that ask people in math to join. They leave the list by themselves once there are at least 5 real members.
- The join form asks for graduation term as well as year.
- The first design, a directory with three switchable styles, was replaced.

## Still open

- **Graduation terms.** Waterloo has three terms, and a student may graduate in any of them. The form and member file have the term, but the site only uses the year. Using terms would affect where people sit on the loop, search, and when someone counts as an alum.
- **Domain.** Everyone's links will point to it. The site is on a temporary `workers.dev` address for testing.
- **Checking that someone owns their site.**
- **Checking that someone is a Waterloo math student or alum.** Program and graduation year are self-reported.

## Possible later

- Self-service sign-up with a Waterloo email
- Member accounts and profile editing
- Website ownership checks
- Approval and moderation
- A database
- Analytics: clicks through the ring, by member and over time
- More directory search and filtering
- More complex widgets
