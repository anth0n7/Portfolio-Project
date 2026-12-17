# Redesign plan: the room

The portfolio becomes a cozy cartoon room at sunset. A toy version of Anthony hangs out on a beanbag, a sleepy creature naps on the rug, and a cassette player is how you explore the site: pick a tape, the music starts, and that project opens beside the player.

Status: design agreed on 2026-12-17. Nothing is built yet. The live site is unchanged.

The sketches show **layout, flow and color only**. Every model in them is a placeholder.

## Goals

- Impress recruiters and feel creative, equally. Neither is traded for the other.
- Feel like a small world with a character who is alive, not a web page with decoration.
- Look like it could only be Anthony's. It must not read as AI-generated or as a template.

## Look

- **Guides:** the bright, glossy, toy-like feel of Kanye West's *Graduation* era, with a bit of Gorillaz attitude. Borrow the energy, never the characters or artwork. Keep the sidekick clear of anything bear-like.
- **Color:** warm sunset, calmer than full saturation. The level in the sketches is fine for now and gets refined during the build.
- **Lettering:** rounded and friendly. The sketches use Fredoka as a stand-in.

## How it works

1. **The room.** The character nods along, looks toward the cursor, and glances at the player as a hint to click it.

   ![The room](sketches/roomWide.jpg)

2. **Pick a tape.** Clicking the player moves in close. There are three tapes: Anthony, Job Search Copilot and NeetCode Tracker. There is room to add more.

   ![Picking a tape](sketches/pick.jpg)

3. **It plays.** The tape loads, the music starts, and a panel floats in beside the player. The room stays visible and alive around it.

   ![The project panel](sketches/panel.jpg)

Phones get the whole experience, including the room, framed for a tall screen.

| Room | Tapes | Panel |
|---|---|---|
| ![Room on a phone](sketches/roomPhone.jpg) | ![Tapes on a phone](sketches/pickPhone.jpg) | ![Panel on a phone](sketches/panelPhone.jpg) |

## Details

**Anthony (the character).** Chunky vinyl-toy style with simple features. Low cut with a taper, light skin, hazel eyes, over-ear headphones. Hoodie, loose sweatpants and chunky sneakers, in colors that fit the room. Laid back and chill.

**The sidekick.** A made-up purple creature with floppy ears. It is sleepy, it lies on the floor (not on the player), and it must not look goofy. It needs a proper design pass.

**The tapes.** Each has its own color, a hand-lettered name and one sticker that makes sense for what it is. There is no separate cover art. Proposed stickers, not yet approved:

- Anthony: headphones, like the character's.
- Job Search Copilot: a briefcase.
- NeetCode Tracker: a repeat arrow, because the app brings problems back for review. It is also a button on a tape player.

**Sound.** Starts when a tape goes in, which is also the click browsers require before playing audio. No "Press play" button. A mute control is always available. Music is free-to-use hip hop and electronic instrumentals by real producers, one per tape, chosen by Anthony. Check and record each track's license.

**Always on screen, kept quiet.** Name and title, small GitHub and LinkedIn icons, and one small Resume link. The resume and email are also in the Anthony tape.

**The panel.** It floats to the side in the same toy style. A short summary and links come first, with details further down. Each project has its own link that opens the room with that tape selected. The sound still waits for a click.

**Small surprises.** The basketball bounces, the lamp switches the room to night, and poking the sidekick wakes it up annoyed for a moment.

**Fallback.** Devices that can't run the 3D get a still picture of the room with the same links and readable project text. Respect reduced-motion settings. Everything must work from a keyboard and a screen reader.

## Content

Start from a blank slate. Do not carry over the current copy.

- Read the two app repositories for facts before writing. The current site text and Job Search Copilot screenshots are out of date.
- Anthony will supply new screenshots for both apps later. Use clearly marked placeholders until then.

## How we build it

One piece at a time. Show it, and **do not start the next until Anthony approves it**. Show pictures, because descriptions in words have not worked for deciding on looks.

1. The sidekick, made in Blender
2. Anthony's character, made in Blender
3. The cassette player and tapes
4. The room
5. The panel, its content and the phone version
6. Sound, small surprises, fallback, then replacing the live site

Blender is on Anthony's MacBook, so the models are made there. Export them as compressed `.glb` files, and keep the page quick to load.

## Already ruled out

- A restaurant or server theme
- A record player and crate (too common), fold-out tape inserts, and projects shown on a TV
- Album covers
- Anime-style characters, photorealism, and a photo of Anthony's face
- Pictures that are only a text description of the project
- A plain white panel floating over the scene in a different style
- A hinged panel

## Viewing the sketches

From the repo root run `npx http-server .` and open `/docs/redesign/sketches/view.html`. It needs an internet connection.
