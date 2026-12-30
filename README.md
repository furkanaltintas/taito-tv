# Taito

A portfolio website that lives inside a working television. You tune between channels, load projects as tapes, turn the antenna, wind the tape, and knock on the set when the picture slips. The last tape is a game. A remote lies on the desk, and your phone can be one too.

[![Scenes from the tour video: the antenna, loading a tape, the game and the remote on the desk](docs/media/tour.webp)](docs/media/tour.mp4)

**[▶ Watch the full video](docs/media/tour.mp4)** (MP4, 40 seconds, silent)

## Screens

| Home | Work |
|---|---|
| ![Home channel: the Taito logo filling an orange screen](docs/media/home.webp) | ![Work channel: the shelf of project tapes](docs/media/work.webp) |
| **Loading a tape** | **Project** |
| ![The Monolith tape turning in front of the television](docs/media/tape.webp) | ![The Monolith project playing on the screen](docs/media/project.webp) |
| **About** | **Lab** |
| ![About channel: a bone-coloured screen](docs/media/about.webp) | ![Lab channel: an oscilloscope and an eight-key keyboard](docs/media/lab.webp) |
| **Contact** | **Channel 88** |
| ![Contact channel: the project form](docs/media/contact.webp) | ![Channel 88: an orange dot setting over a sea of lines](docs/media/channel-88.webp) |
| **404** | |
| ![Page not found: nothing on this frequency](docs/media/404.webp) | |

## Play with the television

These scenes come from the tour video. Click any of them to open the full video.

| Antenna and the hidden channel | Loading a tape |
|---|---|
| [![Turning the antenna brings snow, then channel 88](docs/media/clip-antenna.webp)](docs/media/tour.mp4) | [![The Monolith tape rises in front of the television and goes into the deck](docs/media/clip-tape.webp)](docs/media/tour.mp4) |
| **Winding** | **The game tape** |
| [![VHS lines while the tape winds forward and back](docs/media/clip-wind.webp)](docs/media/tour.mp4) | [![The game Dot: two paddles and an orange ball](docs/media/clip-game.webp)](docs/media/tour.mp4) |
| **Knocking** | **The remote** |
| [![The picture slips and a knock on the cabinet fixes it](docs/media/clip-knock.webp)](docs/media/tour.mp4) | [![The remote is picked up, carried around and used to change channels](docs/media/clip-remote.webp)](docs/media/tour.mp4) |

- **Antenna:** Drag it and the picture fades into snow or clears up. At one angle to the right, channel 88 appears. It is on no list.
- **Winding:** With a tape loaded, hold the wind keys. On a phone, hold the previous and next keys instead.
- **Knocking:** The picture slips now and then, and a knock on the cabinet fixes it. Left alone, it recovers by itself. Three quick knocks on a healthy set make the picture slip too.
- **The game tape:** The last tape on the shelf is Dot, a paddle game against the television. The first to five wins.
- **The remote:** It lies on the corner of the desk. Click it to pick it up, then drag it by its body. It swings as you carry it and goes back to its place when you drop it low. The lamp on the television blinks at every press.
- **Your phone as the remote:** The phone key on the remote opens a QR code on the screen. The phone that scans it controls the channels, tapes, sound and light.
- **Sound:** When it is on, the television hums and crackles softly. It goes quiet when you turn it off or switch to another tab.

## On a phone

| Home | Work | Project | Game | Remote |
|---|---|---|---|---|
| ![Home channel on a phone](docs/media/mobile-home.webp) | ![The tape shelf on a phone](docs/media/mobile-work.webp) | ![An open project on a phone](docs/media/mobile-project.webp) | ![The game Dot on a phone](docs/media/mobile-game.webp) | ![The remote on a phone](docs/media/mobile-remote.webp) |

## Highlights

- **One idea:** The dot that stays on the screen when a tube television is switched off. The logo, the channel marker, the opening and the 404 page all grow out of it.
- **Tapes:** Opening a project brings its tape up from below, inside the room. It shows its label and goes into the deck. Ejecting it sends it back down. Any press skips the scene.
- **Room light:** The picture is what lights the room. The wall, desk and cabinet take on its colour and brightness, and go dark when the set is off.
- **A realistic television:** Three.js renders the cabinet, knobs and room with physically based materials. The page stays live: the text on the screen and every control are regular HTML.
- **Real addresses:** Every channel and project has its own link. The back button and shared links work.
- **Accessibility:** The site can be used with a keyboard. Visitors who prefer reduced motion do not get the animated scenes.

## How the television is drawn

| Part | How |
|---|---|
| Cabinet | Slightly rough matte plastic, bevels that catch the light, and a frame and panel in brushed aluminium with `metalness 0.8` |
| Details | Turned metal knobs, sprung keys, a ventilation grille, screws and a metal logo |
| Glass | GLSL. Reflections from two surfaces, Fresnel, `0.08` roughness and a smoked depth when the set is off |
| Tube | Bowed edges, scanlines, phosphor stripes, darker corners and a slight RGB shift |
| Light | A small copy of the picture becomes a light map and falls on the wall and desk through `RectAreaLight`. Bright scenes spill over with a soft bloom |

The 3D scene is drawn only when something changes. If WebGL is off, there is no graphics card, or the computer cannot keep up, the site uses photographs of the same television instead. They were taken in layers: in the dark, in the light of the screen, and with the lamp on. The site fits them to the window and lights them with the colour of the live picture. On phones the cabinet is drawn in a simpler style.

`node tools/print-set.mjs` takes the photographs again. Run it after changing the 3D model. The instructions are at the top of the file.

## Keyboard

| Key | What it does |
|---|---|
| `1` - `5` | Go to a channel |
| `←` `→` | Previous and next channel |
| `P` | Turn the television on or off |
| `M` | Turn the sound on or off |
| `L` | Turn the room lamp on or off |
| `R` `F` | Hold to wind back or forward |
| `T` | Knock on the television |
| `C` | Pick up the remote or put it back |
| `0` | Test card |
| `Esc` | Eject the tape or close a panel |
| `?` | Help |

On the Lab channel, `A S D F G H J K` play notes.

## Getting started

```bash
npm install
npm start            # development, http://localhost:4200
npm run build && npm run serve:ssr:app   # production, http://localhost:4000
npm test -- --watch=false
npm run lint
```

No keys or accounts are needed to run the site. Before going live, set these environment variables on the server:

| Variable | What it is for |
|---|---|
| `APP_URL` | The full address of the site, such as `https://example.com`. If it is wrong, pages are not rendered on the server. |
| `NG_ALLOWED_HOSTS` | Additional domain names, separated by commas. |
| `CONTACT_WEBHOOK_URL` | Where the contact form sends its messages as a JSON POST, such as Zapier, Make, n8n or your own endpoint. If it is empty, the form suggests email instead. |
| `PORT` | The port of the server. The default is 4000. |

### Trying the phone remote

The remote runs on the site's own Express server and needs no other account or service:

```bash
npm run build
npm run serve:ssr:app
```

Open `http://localhost:4000` on your computer, pick up the remote, press the phone key on it and scan the code with your phone. The QR code finds the network address of your computer by itself, so the phone only has to be on the same network. If the phone cannot open the page, check that your firewall allows Node.js on private networks.

Without the server, for example when only the static files are hosted, a phone cannot connect, but the remote on the screen still works. Connections are kept in the server's memory, so in production the site should run as a **single server process**. With several copies or on serverless hosting, the phone may not find the television.

## Where things are

- `src/app/data/projects.ts`: the projects. Adding one also creates its address, its tape and its sitemap entry.
- `src/app/data/copy.ts`: the text on the site.
- `src/app/data/contact.ts`: the contact address and the rules of the form.
- `src/styles/tokens.css`: colours, typefaces and screen backgrounds.
- `src/app/components/channel-*`: one folder for each channel.
- `src/app/components/tape-scene`: the scene in which a tape goes into the deck and comes out in front of the television.
- `src/app/components/set-stage`: the 3D television and room. Materials are in `materials.ts`, lights in `room-model.ts` and `world.ts`.
- `src/app/components/set-print`: the photographed television for browsers without WebGL.
- `src/app/components/crt-glass`: the GLSL code of the glass.
- `src/app/components/antenna`, `dot-game`, `hand-remote`, `crt-remote`, `remote-pad`: the antenna, the game, the remote on the desk, the QR code screen and the remote on the phone.
- `src/app/services`: `reception` (antenna), `tape-wind` (winding), `set-fault` (knocking), `remote-link` (remote), `picture-light` (light of the screen), `stage` (whether 3D can be used).
- `src/remote-relay.ts`: the connection between the phone and the television.
- `docs/media`: the images and video on this page.

## Built with

Angular 21, server-side rendering, Express, Tailwind CSS 4, Three.js, GLSL, Web Audio, Web Animations and CSS 3D.
