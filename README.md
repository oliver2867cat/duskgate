# Duskgate

A dark fantasy game for one player on an iPhone. You run a hunter guild on a map of regions, raid monster gates, raise the
bosses you beat as shadows, take what they carried for yourself and for them, and get ready for the Last Gate on day 50.
A story runs through it in short scenes, with choices that come back later and more than one ending.
No ads, no accounts, nothing to buy.

## Put it on an iPhone

Any iPhone with iOS 15.4 or later.

1. Open the game's link in Safari.
2. Tap Share, then Add to Home Screen.
3. Open it once from the new icon while you are online, and wait until the title screen says it works without a connection.
4. From then on it runs in airplane mode.

The game saves after every tap, so you can close it at any moment, even in the middle of a fight.
Your campaign lives on the phone. To move it or keep a spare, open the menu and copy the save code.
Safari and the home-screen icon each keep their own campaign, so start from the icon.

## Host it for free

The offline install needs the folder on an ordinary web page. GitHub Pages does this at no cost for a public repository:
open the repository's Settings, choose Pages, set the branch to `main` and save. The link appears there a minute or two later.

## How it is put together

Plain JavaScript with no libraries and no build step. Any web server can host the folder as it is.

- `js/data.js`, `rng.js`, `battle.js`, `raid.js`, `world.js`, `events.js`, `game.js`: the rules. They never touch the screen.
  `act(state, action)` changes one plain object and returns what happened, or an error that leaves the state alone.
  The random seed is part of that object, so saving is `JSON.stringify` and a reload carries on exactly.
- `js/script.js` is everything anybody says, `js/story.js` when they say it and what your answers change.
- `js/ui.js`, `raidui.js`, `sceneui.js`, `map.js`, `icons.js`, `atlas.js`, `feet.js`, `sound.js`, `main.js`: the screens, playback, sounds and saving.
- `sw.js`: keeps every file on the phone. `npm run pack` writes it, so run that after changing any file.
- `splash/`: what each iPhone shows while the game starts, drawn by `node tools/splash.mjs`.
- `art/`: the pictures are ray traced by this C++ code. `python3 art/make.py` draws them again. It needs g++, numpy and Pillow.

## Checks

| Command | What it does |
| --- | --- |
| `npm test` | The rules, including random play and save round trips |
| `npm run pace` | Simulated players finish whole campaigns: win rates, pacing, close calls |
| `npm run phone` | A first campaign by touch in Chromium, then again with no connection |
| `npm run webkit` | The same in WebKit, the engine behind Safari |
| `npm run comeback` | What you find when you come back: endings, damaged saves, codes, a phone that will not save, quick thumbs |
| `npm run shelf` | A download that breaks off, and an update |
| `npm run talk` | The scenes by touch: reading, deciding, giving names, leaving and coming back |
| `npm run twice` | Every button on every main screen tapped twice by accident: the second tap must do nothing |
| `npm run sizes` | Eight phone sizes: cut-off text, small text, small buttons, on every screen and every line of the story, and with the page zoomed in |
| `npm run monkey` | Thousands of random taps |

## Credits

Lettering: Grenze Gotisch and Chakra Petch, both under the SIL Open Font License (in `fonts/`).
