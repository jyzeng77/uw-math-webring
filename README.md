# Waterloo Math Ring

A ring of personal websites by students and alumni of the University of Waterloo's Faculty of Mathematics. Our goal is to connect and expand, socially and visually, the network of students from North America's only dedicated math faculty.

Find us [here](https://uw-math-webring.jerryzeng.workers.dev).

## How to join

If you study or studied math at Waterloo and have your own website, we'd love to host you.

1. **Fill in our [join form](https://github.com/jyzeng77/uw-math-webring/issues/new?template=join.yml).** Your answers are public, so don't write private details.
2. **Wait for our approval.** We look at every request ourselves. If something needs fixing, we'll tell you on your request. Once you're in, we'll reply with your ID and your widget.
3. **Add the widget to your website.** It's our logo between two arrows, which lead to the previous and next person. Copy it from our reply. See below for more info.

## Your Widget

Your widget is how you allow visitors to your site go through the ring.

It looks like this, with your ID in place of `your-id`:

   ```html
   <link rel="stylesheet" href="https://uw-math-webring.jerryzeng.workers.dev/widget.css">
   <nav class="math-ring light" aria-label="Waterloo Math Ring">
     <a href="https://uw-math-webring.jerryzeng.workers.dev/prev/your-id" aria-label="Previous site">←</a>
     <a href="https://uw-math-webring.jerryzeng.workers.dev/">Waterloo Math Ring</a>
     <a href="https://uw-math-webring.jerryzeng.workers.dev/next/your-id" aria-label="Next site">→</a>
   </nav>
   ```

If your website is dark, change `light` to `dark`. For black and white instead of colour, add `mono` after it, like `math-ring dark mono`. Or leave out the first line and style the links however you like. They'll keep working as people join and leave, but our web address is temporary, so you may need to update them once when we move.

## Modify, Add, or Delete Information

Need to change your details or leave the ring? Fill in the [change form](https://github.com/jyzeng77/uw-math-webring/issues/new?template=change.yml), from the same GitHub account you joined with if you can. Your links stay the same, even if your website moves.

## Credits & Inspiration

Photo of the MC building, 1968: [University of Waterloo Archives](https://digital.library.uwaterloo.ca/uwdl-ba79d563-23bd-47d6-a4b1-871eb00f989f/math-building-exterior), Graphic Services fonds.

This project was inspired by the [CS webring](https://github.com/JusGu/uwatering).

## License

The code is under the [MIT License](LICENSE). That doesn't cover members' names and details. The fonts are under the [SIL Open Font License](https://openfontlicense.org), and the photo of the MC building is in the public domain.

## Contribute

Working on the site? Start with [docs/architecture.md](docs/architecture.md).

> *This is a student project, not affiliated with the University of Waterloo.*
