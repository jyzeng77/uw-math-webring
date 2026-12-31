# UWaterloo Math Faculty Webring

A ring of personal websites by University of Waterloo Faculty of Mathematics students and alumni. Our goal is to connect and expand the network of (socially and visually) all of the students, past or present, in North America's only dedicated math faculty. 

Find us [here](https://uw-math-webring.jerryzeng59.workers.dev).

This is a student project, not affiliated with the University of Waterloo.

## EVERYTHING BELOW HERE IS WIP README DOCUMENTATION LOL

## Add or remove a member

Edit `src/data/members.json`, run `npm test`, then push to `main`.

```json
{"id":"ada","name":"Ada Example","website":"https://ada.example","program":"Pure Math","graduationYear":2028,"sample":false,"active":true}
```

- `id` is permanent. Never change it or give it to someone else, because it's in the links on that person's site.
- `website` must use HTTPS.
- `graduationYear` can be the year they expect to finish.
- When someone leaves or their site is down, set `active` to `false`. **Don't delete them**, or the links still on their site will break.

To get someone's links, select them on the site and use "Copy the HTML" under Join. Do this on the real domain, since the links use whatever address the page is on.
