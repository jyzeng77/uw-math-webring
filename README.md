# Waterloo Math Ring

A ring of personal websites by students and alumni of the University of Waterloo's Faculty of Mathematics. Our goal is to connect and expand, socially and visually, the network of students from North America's only dedicated math faculty.

> *This is a student project, not affiliated with the University of Waterloo.*

Find us [here](https://uw-math-webring.jerryzeng.workers.dev).

## How to join

If you study or studied math at Waterloo and have your own website, we'd love to host you.

1. **Fill in our [join form](https://github.com/jyzeng77/uw-math-webring/issues/new?template=join.yml).** Your answers are public, so don't write private details.
2. **Wait for our approval.** We look at every request ourselves. If something needs fixing, we'll tell you on your request. Once you're in, we'll reply with your widget.
3. **Add the widget to your website.** It's our logo between two arrows, which lead to the previous and next person. Copy it from our reply. See below for more info.

## Your Widget

Your widget is how visitors of your site access other ring members' sites.

It looks like this:

   ```html
   <div style="display: flex; align-items: center; gap: 8px">
     <a href="https://uw-math-webring.jerryzeng.workers.dev/prev/your-site-here" style="text-decoration: none">←</a>
     <a href="https://uw-math-webring.jerryzeng.workers.dev">
       <img src="https://uw-math-webring.jerryzeng.workers.dev/logo-light.svg" alt="Waterloo Math Ring" width="32" style="display: block">
     </a>
     <a href="https://uw-math-webring.jerryzeng.workers.dev/next/your-site-here" style="text-decoration: none">→</a>
   </div>
   ```

Replace `your-site-here` with the personal website link you joined with (this is your ID). In our reply, that's already done for you.

### Logo Variants

There are four versions of the logo. To switch, change `logo-light` in the code to:

- [`logo-light`](https://uw-math-webring.jerryzeng.workers.dev/logo-light.svg), in colour for light websites
- [`logo-dark`](https://uw-math-webring.jerryzeng.workers.dev/logo-dark.svg), in colour for dark websites
- [`logo-black`](https://uw-math-webring.jerryzeng.workers.dev/logo-black.svg)
- [`logo-white`](https://uw-math-webring.jerryzeng.workers.dev/logo-white.svg)

These are the original SVG files. Feel free to style them however you like. 

## Modify, Add, or Delete Information

Need to change your details or leave the ring? Fill in the [change form](https://github.com/jyzeng77/uw-math-webring/issues/new?template=change.yml), from the same GitHub account you joined with if you can. Your links stay the same, even if your website moves.

## Credits & Inspiration

Photo of the MC building, 1968: [University of Waterloo Archives](https://digital.library.uwaterloo.ca/uwdl-ba79d563-23bd-47d6-a4b1-871eb00f989f/math-building-exterior), Graphic Services fonds.

This project was inspired by the [CS webring](https://github.com/JusGu/uwatering).

## License

The code is under the [MIT License](LICENSE). That doesn't cover members' names and details. Fonts are under the [SIL Open Font License](https://openfontlicense.org). The photo of the MC building is in the public domain.

## Contribute

Working on the site? Start with [docs/architecture.md](docs/architecture.md).
