# Decisions

What has been decided and what is still open. Tasks are in [TODO.md](../TODO.md). To see how the site currently works and how to set things up, check out [architecture.md](./architecture.md).

Only record a reason here if the owner gave it. Suggestions that haven't been decided go in [ideas.md](ideas.md).

## Goals

- Connect the personal sites of Waterloo math students and alumni in one continuous ring.
- Adding or removing a member never means changing anyone else's links.
- Warm, human, intentional and a bit nostalgic. Playful but still academic, and not AI-looking.
- Functional and not distastefully cluttered.
- Visually inspired by the [CS Webring](https://cs.uwatering.com/), but not a copy of it.
- A simple first version that can grow.

## Decided

December 2026.

- The name is Waterloo Math Ring.
- The ring is a circle for each person, with everyone's name around the outside. It stays one size, in one place, and easy to take in at a glance.
- The ring is a picture, in order of graduation year. People who share a year are in the order they joined.
- Previous and next go by the order people joined, and are only on members' websites, not on ours.
- The list is in the order people joined, and visitors can sort it by graduation year instead, or reverse either order. Both show graduation years. It has no column headers, and shows full names. On desktop, names have a column to themselves, and long addresses are cut off to keep a good distance between the names and the years. On phones, addresses go under the names.
- The part of the ring under the mouse is magnified, like the macOS Dock, with the picked name slightly larger so it sticks out a little. This looks the same on phones and desktop. Long and short names that aren't picked are evened out a little. It's centred on the mouse, has no delay, and only reacts when the mouse is near the ring.
- On a touchscreen, the magnified part moves around the ring with the finger, without having to tap first. A ring that spun like a dial under a fixed spot was tried and dropped.
- The middle of the ring shows only the domain of someone's website, cut off if it's long, with the whole address on hover, or when holding the link on a touchscreen.
- The ring hints that people can interact with it, on both phones and desktop.
- Fonts load before the page shows, so the text never visibly changes font.
- Clicking someone in the list opens their site.
- A pink tie printed with LaTeX hangs at a slant from the top of the page beside the title, in a plain spot where nothing covers it.
- A goose in a pink tie walks along the top of the search box.
- On wider screens, a faded, worn photo of the MC building in 1968 fills the space under the ring. The ring was made a bit smaller at the same time.
- The font is CMU Concrete, on warm colours. Euler, Old Standard and Jost were tried and dropped.
- The logo is a tie in a plain ring: simple, not tacky, and representative of Waterloo math. Chain logos were tried and dropped.
- The default widget for members' websites is simple: the logo between two arrows, with no text and no box around it. The code members paste is short, like the CS Webring's, and simple enough that they can do what they want with it. Any styling is inside it, never in a separate CSS file, and the arrows aren't underlined. Versions with a stylesheet, and with the logo drawn in the code, were tried and dropped.
- More complex widgets are left out of the first version.
- Join requests come through a GitHub issue form. The README explains how, and the site links to it.
- Once a request is approved, GitHub adds the person automatically.
- Members change their details or leave the ring through a form too, and that is automated as well.
- A member's ID is the full address of their website, such as `uwaterloo.ca/~ada`, so people who share a domain each have their own. It replaced using only the domain, an idea from the CS Webring. Where members see it, it's called their website, because the two are the same.
- Three placeholder members have pages on this site, with ring links, that ask people in math to join. They leave the list by themselves once there are at least 5 real members.
- The join form asks for graduation term as well as year.
- Replaced designs: a directory with three switchable styles, then a pink loop shaped by graduation year. A ring drawn as a pink tie was tried in a mockup and dropped: too unserious, and not ring-like.

## Still open

- **Graduation terms.** Waterloo has three terms, and a student may graduate in any of them. The form and member file have the term, but the site only uses the year. Using terms would affect where people sit on the ring, sorting and search.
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
