# Redesign plan: the room

The portfolio's homepage becomes Anthony's bedroom at night, drawn as lo-fi illustration. Anthony sits cross-legged on the rug, his purple pet naps beside him, and a cassette player is how you explore the site: pick a tape, the music starts, and that project opens.

Status (2026-12-17): built on branch `anth0n7/redesign-sidekick-component` and waiting for Anthony's review. The room is the homepage on this branch; the live site is unchanged until it is merged. Screenshots of every state are in `room/review/`.

## The picture is the design

![The room](room/reference.png)

`room/reference.png` is the approved look, and `room/reference-tall.png` is the same room redrawn for phones. Where this document and the pictures disagree, **the pictures win**. Build from it closely rather than reinventing pieces. Anthony prefers it to original art made from scratch, which came out looking like slop.

What it shows:
- **Time and light:** night, purple, a city skyline and full moon through the window, and a warm desk lamp on the left.
- **Anthony:** sitting cross-legged in the middle, chin on his hand, in a black hoodie, grey sweats and black-and-white high-top sneakers. Short curly hair and a light beard.
- **The sidekick:** a purple lop-eared bunny asleep on the rug to his right (see `sidekick/reference.png`).
- **The cassette player:** a boombox on a low table on the left, with stacks of tapes around it.
- **Tapes:** a bookshelf of tapes on the right, and a few loose tapes on the rug.
- **Decoration:** posters, plants, a bed and a small glowing pixel plus-sign light.

## Posters

- Keep the *blond* poster.
- *Acid Rap* replaces *Graduation* (Anthony, 2026-12-17). `layers.py` takes it from his sample picture `room/acid-rap-sample.png` and fits it over the old poster in both pictures, behind the lamp where they overlap. The reference pictures themselves are unchanged.

## Tech

- **Astro, React, TypeScript and Tailwind**, which the site already uses. The room is static HTML, and only the clickable parts load JavaScript.
- **Separate layers, never one giant image.** Background, furniture, Anthony, the sidekick, the player and the tapes are separate images with clear backgrounds, positioned in one shared coordinate space so they line up at every screen size. Use WebP/AVIF.
- **GSAP** for the cassette sequence and room movement. CSS for small idle loops.
- **The sidekick is cut into parts** (body, head, each ear, eyes open and closed) and animated with GSAP. Rive can replace it later if smoother motion is wanted.
- **Projects come from data** (`src/content/projects`). Each tape is generated from one entry. Nothing is hard-coded per tape.
- **Vercel** for hosting. No Three.js, no game engine, no backend.

### Making the layers

`art/room/layers.py` makes the layers straight from both reference pictures (wide and tall), each with its own hand-measured positions: the player, its speakers, the lamp and the shelf (for hover highlights), the bunny's awake face, Anthony's closed eyes and his faint hover glow (along his outline, traced by `art/room/outline.py`), and each object's outline, so clicks land on the object rather than its bounding box. Run it again after changing the reference.

**Nothing is cut out of the background.** Cutting a piece out leaves a hole that has to be filled with made-up picture, and that is what made the first bunny ear look like a cut-out. Instead:
- **The bunny** moves by gently bending the picture around it, with an SVG displacement filter. `layers.py` writes one "bend map" per movement: its head lifting (breathing, waking up) and each ear's tip sliding out along the ear. These movements only cover things, never uncover them, so nothing behind the bunny has to be invented.
- **Anthony** blinks: a small patch with his eyes closed shows for a moment every few seconds. Moving his whole body would need the bed, wall and floor behind him, which the picture doesn't have, so it stays still.

**The cassettes** come from Anthony's cassette design picture, `room/cassettes-reference.png`. `art/room/tapes.py` straightens each of its three cassettes, erases the printed name, and cuts out the reel hubs so they can spin. The page letters each tape's name onto its label, in Patrick Hand SC, sized to fit.

## How it works

1. **Browse.** Tapes sit on the shelf and beside the player. Clickable objects have hover and focus states (a glow and a taped note, like "Look around" over Anthony and "Poke it" over the bunny), so it's obvious what can be clicked without any invisible buttons. Touch screens can't hover, so there a small pulsing ring sits on Anthony and on the bunny until each has been tapped (remembered between visits). A taped "Projects" note points at the shelf; the note itself isn't clickable, because the shelf is.
2. **Select.** The visitor clicks a tape.
3. **Load and play.** The tape goes into the player, where it tilts and is clipped to the painted cassette window and tinted like its glowing glass. The player animates, and the music starts. That click is also the one browsers require before playing audio.
4. **Explore.** A project panel opens with a summary and links first, then the tech stack, screenshots, the GitHub link and the live demo. The tape's reels spin while it's open.
5. **Return.** Closing the panel ejects the tape, which goes back to its place.

"Read the full story" opens the case study over the room instead of leaving it, so the music keeps playing (Anthony, 2026-12-18). The address changes to the case study's, so reloading or sharing it opens the real page. Back, Escape or "Back to the room" return to the room with the tape still in. A "Stop music" button sits in the tape's panel and in the case study's top bar, next to the credit. Stopping leaves the tape in the player and rests the speakers; "Play music" carries on where it stopped, and also starts a tape that was opened from a link.

Each project has its own link that opens the room with that tape selected. The sound still waits for a click.

**The sidekick:** it breathes while asleep. When it's clicked, an ear twitches, then it lifts its head, opens its eyes and stretches, before slowly falling asleep again. It sometimes reacts while visitors browse. It should feel like a pet living in the room, not a button shaped like an animal.

**Anthony** looks around the room when clicked, in both pictures (wide 2026-12-18, tall 2026-12-18). It plays a video made with Hailuo's image-to-video tool, starting from the room picture so it's the same art (`docs/redesign/room/videos/`, built by `art/room/look.py`). Drawings of him made separately looked pasted on, and bending only moved his eyes. **The bunny** wakes up the same way, in both pictures: startled, a grumpy look round, then back to sleep, with its "!" popping as its eyes open. The two videos overlap (its raised ears go over Anthony's knee), so they take turns: poked while Anthony looks around, the bunny wakes by bending instead, and Anthony clicked during the bunny's video looks around once it's back asleep. Anthony blinks every few seconds. Clicking his name in the corner puts away any open tape, without reloading the page.

**Small surprises:** the lamp (or the moon button in the corner) switches the light off: the room dims and moonlight falls through the window. Lit windows in the skyline go dark now and then. While a tape plays, the deck glows and the speakers pump.

## Details

**The tapes.** There are three: Anthony, Ardua and NeetCode Tracker, with room for more. Each uses one of the three label designs from `room/cassettes-reference.png`, with its own name lettered on (the `label` field in a project's frontmatter):
- Anthony: the night skyline label ("Midnight Vibes" in the picture).
- Ardua: the sunset label ("Good Days").
- NeetCode Tracker: the clouds label ("Lofi Dreams").

These designs replaced the earlier sticker idea (headphones, briefcase, repeat arrow).

**Ardua replaced Job Search Copilot** as the main project (Anthony, 2026-12-17). Ardua is phase two of Job Search Copilot: its case study opens with that story and shows one Job Search Copilot screenshot for comparison. The old `/projects/job-search-copilot` page redirects to `/projects/ardua`. Facts come from the `updated-job-search-app` repository's README; its screenshots are current.

**Sound.** One lo-fi track per tape, chosen by Anthony from Uppbeat (2026-12-17): Anthony plays "Tokyo Spring (wooll Remix)" by Yawnathan, Ardua plays "Chill FM" by Dope Cat, and NeetCode Tracker plays "24 Hrs In Tokyo" by Yawnathan. The tracks are listed in `src/data/music.ts`, and the files are in `public/music/`. A project picks its track with `track` in its frontmatter. Uppbeat's free plan requires a credit, which Anthony wants kept discreet: one small, faint line at the end of the tape's panel, linking to the track on Uppbeat. Nothing plays automatically, and a mute control is always available.

**Always on screen, kept quiet.** Name and title, small GitHub and LinkedIn icons, and one small Resume link. The resume and email are also in the Anthony tape.

**Phones.** Tall screens (anything in portrait) show the tall picture, with every piece placed on it: the lamp, player, shelf, bunny, blink, Projects note and the cassette window. Positions for each picture are in `src/components/room/scene.ts`, and each screen downloads only its own picture. The tapes spread out on the rug instead of lining up under the note. A phone is a little narrower than the picture, so it can still pan sideways a bit: it starts on Anthony and pans to the shelf or player when they're used. Turning the phone swaps pictures and moves the tapes to match. The panel rises from the bottom. In the tall picture the bunny's right ear runs off the edge, so only its left ear flicks.

**Fallback and access.** Respect reduced-motion settings. Every object works from a keyboard and a screen reader, and the project text is real, readable HTML.

## Content

Start from a blank slate. Do not carry over the current copy.

- Read the app repositories for facts before writing. The old site text and the Job Search Copilot screenshots are out of date.
- Anthony will supply new screenshots for both apps later. Use clearly marked placeholders until then.

## How we build it

One stage at a time. Show it with screenshots, and **do not start the next stage until Anthony approves it**.

1. **Room foundation:** done.
2. **The tape sequence:** done, for every tape.
3. **The layers:** done, cut from the reference.
4. **The sidekick:** done. Anthony blinks; the rest of him stays still.
5. **Content, polish and sound:** done, except the items below. The room is the homepage on this branch.

Still open:
- The Uppbeat license code for each track (Uppbeat's download history), recorded in `src/data/music.ts`. Also check that each track's Uppbeat link opens the right page: the links were built from the download file names, because Uppbeat blocks automated checks.
- A new link-preview image (`public/og.png` still shows the old site).
- Merging to `main` to replace the live site.

## Already ruled out

- A 3D room and Blender models. These were tried and dropped on 2026-12-17. The work is in `art/sidekick/`.
- A restaurant or server theme
- A record player and crate (too common), fold-out tape inserts, and projects shown on a TV
- Pictures that are only a text description of the project
- A plain white panel floating over the scene in a different style
- A hinged panel
