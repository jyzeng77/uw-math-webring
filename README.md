# Waterloo Math Ring

A ring of personal websites by students and alumni of the University of Waterloo's Faculty of Mathematics. Our goal is to connect and expand, socially and visually, the network of students from North America's only dedicated math faculty.

Find us [here](https://uw-math-webring.jerryzeng.workers.dev).

## How to join

If you study or studied math at Waterloo and have your own website, we'd love to host you.

1. **Fill in our [join form](https://github.com/jyzeng77/uw-math-webring/issues/new?template=join.yml).** Your answers are public, so don't write private details.
2. **Wait for our approval.** We look at every request ourselves. If something needs fixing, we'll tell you on your request. Once you're in, we'll reply with your widget.
3. **Add the widget to your website.** It's our logo between two arrows, which lead to the previous and next person. Copy it from our reply. See below for more info.

## Your Widget

Your widget is how you allow visitors to your site go through the ring.

It looks like this, with the website you joined with in place of `your-website.com`:

   ```html
   <style>
     #math-ring { display: flex; align-items: center; gap: 12px; font-size: 24px; }
     #math-ring a { color: inherit; text-decoration: none; border: 0; }
     #math-ring a:hover { opacity: 0.6; }
     #math-ring svg { display: block; }
   </style>
   <nav id="math-ring" aria-label="Waterloo Math Ring">
     <a href="https://uw-math-webring.jerryzeng.workers.dev/prev/your-website.com" aria-label="Previous site">←</a>
     <a href="https://uw-math-webring.jerryzeng.workers.dev/" aria-label="Waterloo Math Ring">
       <svg width="40" height="40" viewBox="0 0 64 64">
         <path fill="currentColor" d="M32 1a31 31 0 1 0 0 62 31 31 0 0 0 0-62m0 5a26 26 0 1 1 0 52 26 26 0 0 1 0-52"/>
         <path fill="#ea8397" d="M27 11h10l-2 9h-6zm2 11h6l6 25-9 8-9-8z"/>
       </svg>
     </a>
     <a href="https://uw-math-webring.jerryzeng.workers.dev/next/your-website.com" aria-label="Next site">→</a>
   </nav>
   ```

It takes on your website's text colour, so it works on light and dark sites. For a tie in the same colour, change `#ea8397` to `currentColor`. Or style it however you like, as long as the links stay the same. They'll keep working as people join and leave, but our web address is temporary, so you may need to update them once when we move.

## Modify, Add, or Delete Information

Need to change your details or leave the ring? Fill in the [change form](https://github.com/jyzeng77/uw-math-webring/issues/new?template=change.yml), from the same GitHub account you joined with if you can. Your links stay the same, even if your website moves.

## Miscellaneous

Photo of the MC building, 1968: [University of Waterloo Archives](https://digital.library.uwaterloo.ca/uwdl-ba79d563-23bd-47d6-a4b1-871eb00f989f/math-building-exterior), Graphic Services fonds.

Working on the site? Start with [docs/architecture.md](docs/architecture.md).

> *This is a student project, not affiliated with the University of Waterloo.*
