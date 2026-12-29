# To do

Reasons and longer-term ideas are in [docs/decisions.md](docs/decisions.md).

## Before launch

- [ ] Review `knot-redesign` and merge it into `main`
- [ ] Choose a permanent domain, **before anyone installs their links**
- [ ] Set up Cloudflare, deploy, and check `/next` and `/prev` on the real domain
- [ ] Decide how to check that someone owns their site (suggestion in decisions)
- [ ] Decide what kinds of sites get turned away
- [ ] Replace the sample members with real ones
- [ ] Add a favicon and a link preview image
- [ ] Try the page with a screen reader and on an older phone

## At launch

- [ ] Look through the files and commit history for anything private, then make the repo public. Students can't open the join form until then.
- [ ] Test the join form. It only appears once it is on `main`.
- [ ] Link the form from the Join section of the site

Docs to write:

- [ ] `JOINING.md`, for members: who can join, how to add the links, how to change details or leave. Include a short privacy note: names, programs and years are public, and anyone can ask to be removed.
- [ ] `MAINTAINING.md`, for whoever runs this next: handling requests, dead or inappropriate sites, deploying, and who controls the domain and Cloudflare account. No passwords.
- [ ] `LICENSE`

## Someday

- [ ] Run the tests automatically on pull requests
- [ ] A scheduled check for dead sites
- [ ] Self-service sign-up, once handling requests by hand gets tedious
- [ ] Click counts
- [ ] Untangling loop, random walk, STIX for math, richer embeds
