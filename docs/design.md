# Duskgate: design

## Why
An offline iPhone game that joins monster collecting to a small empire game, in a dark fantasy world of its own.
It must be easy to put down and pick back up at any moment.

## Goals
- Turn-based and playable one-handed in portrait. No timers, nothing reflex-based.
- Saves after every action and reopens exactly where it was left, including mid-fight.
- Works in airplane mode once added to the home screen. No ads, no accounts, no network calls.
- Every campaign has a different map, rivals and monsters.
- Looks dark, cinematic and real. No pixel art.

## Not goals
Multiplayer, App Store release, music. No names, characters or art from existing franchises.

## The game (as approved)
- **You** start as an E-rank hunter. You gain levels, stat points, a skill choice at each rank, and daily orders.
- **Map:** a guild on a hex map of regions. Each day: claim land, build, research, deal with three rival guilds that
  expand, make pacts or alliances, or attack.
- **Gates** ranked E to S open on regions. Ignored gates burst, wreck the region and raise Dread.
- **Raids:** entering a gate is a short run of turn-based fights with up to three shadows. Element matchups matter.
- **Shadows:** beat a boss, get three tries to raise its shadow (whatever stood in a story gate gets up at the first word). Shadows level, evolve twice, fight beside you or guard regions.
- **Finale:** the Last Gate opens on day 50. Ten days to beat the Dusk Sovereign. Dread makes it harder; land, allies, names and
  splinters of its crowns help. From day 1 the clock above the map opens a page that says who will be with you and what would help.

## The story
About being left behind, and about names. Seven chapters, told in short scenes: a picture, one line at a time, a tap for the next.
- **It never costs progress.** A scene can be left mid-line and skipped; whoever skips one is told in a line what it was. The title
  screen says where you were and how long you have, and the menu keeps the story so far. A gate of the story never bursts and
  waits for as long as it takes.
- **Five gates of the story,** each with a boss that fights by a trick of its own: braced, tolling on three, changing its element,
  counting, copying you. A try that fails leaves the boss hurt and the way in clear, so nobody is stuck. What stood in them takes up
  no place among your shadows. The one that copies you does whatever you did last, and a skill that hurts counts as a blow.
- **Seven decisions.** Each button says what it costs or pays now. Every one of them comes back later: in who stands with you at the
  Last Gate, in what people say, and in which of the endings are open to you. Three ways to end it, and one more if the days run out.
  Whoever is sent home by the Last Gate is known there the next time, and a finished campaign can be read back from its last screen.
- **The ending shows what it says.** Once the last crown is off there is no king in armour any more, only a small shadow on a chair.
  After that the chair is empty, or broken with the shadow on the step, or you are the one sitting on it.
- **Your shadow talks.** On most mornings without a scene it says one line, and mostly about something you did.
- **Staggering:** hits with the right element, or a guard against the heavy blow, wear down a big foe's balance until it loses its move.
- **Shadows with names** and a record of what they have done. A name holds: when something calls your shadows by night, the ones
  you named stay. Each is worth a little at the Last Gate.
- A campaign begun before there was a story joins in at once and still gets all of it, a scene or two a day.

## Added to keep it fun
- **Morning events:** 18 short stories with a choice. Each button says what it will cost or pay.
- **Gate twists:** some gates bend the rules, such as twin bosses, no returning mana, or double loot for a tougher boss.
- **Crowned gates:** from day 34 on, every third day, a beast two levels above you that wears a splinter of the Sovereign's crown. It
  holds once and fights the way one of the three crowns does. No shadow goes in without you. Each of up to five splinters takes 3%
  off the Sovereign, so the last weeks have a fight worth planning for.
- **Gates that keep up:** from the middle of a campaign on, new gates grow with a party that is ahead of its day. They teach no more
  than their day would have, so that the last fight stays the last.
- **Skills you passed over** can be learned later for gold, each dearer than the one before.
- **Cornered bosses:** a boss changes its fight when it is nearly beaten.
- **Stars, gear and essence:** something to save up for on every day of the campaign.
- **Sending shadows:** spare shadows can clear a gate without you, at odds shown before you commit.
- **The first shadow of a kind** pays a stat point, so trying new monsters is always worth it.

## My calls
- Element wheel, each beats the next: Flame > Thorn > Stone > Storm > Tide > Flame.
- What you beat lies where it fell. Light wells up under it when you call, and its shadow climbs out of the light.
- Everybody stands on the floor of the room they are in, on every phone: `js/feet.js` knows where each picture has its feet, and the
  backdrop is hung so that its floor begins where the stage's does. For a body the camera looks down a little further, and from one
  screen of a raid to the next it moves instead of cutting.
- Enemies show their next move, so guarding and swapping are real decisions.
- Losing a raid costs the day's raid and half the loot, never progress. Only the finale can end a campaign.
- The word on a gate (Easy, Even fight, Hard, Deadly) follows win rates measured over thousands of simulated raids.
- Save codes (copy and paste) move a campaign between devices.
- Sounds are short, made in code, off with one tap, and respect the silent switch.

## Balance, measured with simulated players
40 campaigns for each of six combinations of level and skill. Story and Standard: 98% for a careless player, who needs one or two
tries at the final boss, and always for a careful one. Nightfall: about two in three for a careless player, and always for a careful
one. A new day takes 75 to 100 taps and four or five more to read, something good happens every 6 or 7 taps, and the first evolution
comes between day 9 and 14. A crowned gate is won in about six tries of ten, and four in five of them are closed in the end. A boss of the story takes a careless player 1.5 tries on Standard and about two on
Nightfall, where the last of the five takes nearer three.

## Approaches considered
1. **Home-screen web app (picked):** installs from a link, works offline, no App Store or Mac needed.
2. Native app: needs a Mac, Xcode and a developer account; free installs expire after 7 days.
3. Single page opened from Files: iOS preview does not run or save it reliably.
