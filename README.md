# Seoul Steps

A local browser dance game with a customizable 3D instructor, 8/16/32-second sessions, three difficulty levels, uploaded-music routines, camera scoring and take-turns competitions. One dancer is tracked at a time.

## Play on the Mac

Double-click **Start Seoul Steps.command**, or run these commands from this folder:

```sh
npm install
npm run dev -- --open
```

Open the localhost link printed in Terminal (normally http://127.0.0.1:5173). Leave Terminal running while you play; Control-C stops the server. Node.js 22.12+ or 24+ is required. The dependencies are already installed in this workspace.

1. In **Music & length**, choose Quick (8 seconds), Short (16 seconds) or Full (32 seconds). Select **Try practice** to learn the routine without a camera or a score.
2. Select **Enable camera** and allow access in the browser. The browser may also need camera permission in macOS System Settings → Privacy & Security → Camera.
3. Use good lighting and step back until your joints are visible. Easy needs shoulders, elbows and wrists; Medium and Hard need hips, knees and ankles too.
4. Once the camera is enabled, select **Start dancing**. Mirror the instructor as if looking in a mirror. A four-beat countdown gives you time to get ready. The Start button stays available even if tracking briefly loses a joint; the camera overlay helps you get back in view.

The dancer waits until you start and stops at the end of the routine. Use **End dance** to stop at any time, including the countdown. Difficulty is always selectable; changing it ends the current round and resets the dancer for a fresh start. The sound button mutes the original beat. Pause/resume with the button or Space when a control is not focused. Switching tabs pauses the game. Turn the camera off with its button; leaving the page also releases it.

## Real songs: dance along or sing along

The song library has links and optional official YouTube players for:

- **IVE — I AM**: https://www.youtube.com/watch?v=0ZzQjfQCkQs
- **BLACKPINK — Pink Venom**: https://www.youtube.com/watch?v=RFMi3v0TXP8
- **BLACKPINK — How You Like That**: https://www.youtube.com/watch?v=32si5cfrCNc

Choose **Watch dance** or **Sing along** for optional official YouTube playback. Select **Load YouTube player**, then use its play/pause and playback-speed controls. These official streams are unscored practice. Uploaders and YouTube control embedding; the Pink Venom upload reported “Video unavailable — watch on YouTube” in our embedded-player check. The app does not download the stream or bypass that restriction.

For **in-game playback and actual-video dance scoring**, choose **Play & score**:

1. Select a dance video file from your Mac (MP4 or WebM, depending on browser codec support).
2. Use the start-time input to choose a chorus or another short section. It uses the difficulty and 8/16/32-second length selected in the 3D game, shortened if the video ends earlier.
3. Press **Select dancer** and drag a box around one complete dancer, or use the whole frame for a solo video. Choose footage where that dancer stays in the box.
4. Press **Learn these moves**. The local pose model samples the clip at 10 Hz. If less than 60% of the reference is trackable, choose a clearer section or crop.
5. Press **Start scored dance** and allow the camera. The video and webcam appear together in the same game window. The guide is mirrored while playing; scores compare your camera pose with the learned poses, with the selected difficulty's timing allowance. The video scorer uses only source limbs with confidence at least 0.6. Easy needs at least two clear arm segments, Medium at least four segments including arms and legs, and Hard at least six. Missing reference limbs/moments are skipped; missing camera tracking counts as zero, and no score is displayed if less than half the eligible source segments are tracked. Your result includes tracking coverage.

This mode follows the actual uploaded video rather than the 3D avatar. It cannot infer or score the official choreography from a song name, YouTube link or audio file alone. The supplied I AM excerpt is bundled with its audio for direct in-game playback. The other artist streams are not bundled. Local-file selection provides the necessary playable source; there is no YouTube frame extraction. Closing the dialog stops playback and cancels analysis. The shared camera stays enabled and its preview returns to the 3D game. Use Turn camera off in either screen to stop it; leaving the page also releases it. Analysis and reference frames are kept only in memory.
YouTube is contacted only when you choose to load its player or open its official link. Internet access is required; availability, ads, captions and embedding are controlled by YouTube and the uploader. If a player is unavailable, use **Watch official video on YouTube**. This implementation uses the official player, not downloaded or bundled commercial recordings, lyric copies or extracted audio. Sing-along currently plays the original vocals; it does not remove them, request microphone access, record your voice or judge singing. Captions are offered by the player when supplied by the uploader, rather than generated lyrics.

Current Chrome is the recommended first try. Safari with WebGL enabled should also work, but camera and graphics behavior needs checking on your particular Mac. If the camera is busy, close FaceTime or other apps using it. If access was denied, update camera permissions in the browser address bar and retry. A white background is unnecessary.

## Uploaded audio and automatic routines

Use **Your music** in **Music & length** to select an MP3, M4A, WAV or another audio format your browser supports. Audio files must be at least 8 seconds long. The file stays in browser memory and is not uploaded or saved into the app. You can also attach files in chat for integration. The supplied 16-second I AM video is now bundled in the game with its audio and a prepared dance reference.

The game estimates tempo and beat phase from audio onsets, then uses energy and approximate spectral brightness to arrange original dance combinations. Easy has slower gestures, Medium has on-beat footwork, and Hard has half-beat accents. The generated joint timeline is shared with the camera scorer. **This is rhythm and energy analysis, not lyric transcription, full melody recognition or recovery of an artist's choreography.** Estimates may be half-time or otherwise inaccurate: adjust the visible BPM (60–180) when needed. Analysis uses up to the first eight minutes; large files over 100 MB skip analysis and allow manual tempo entry.

Use the start-time input to select an excerpt. Lengths that extend beyond the available audio are disabled. The dance follows the audio element's playback clock, and pause/resume uses the same excerpt. The native audio controls allow listening or singing along without a camera. They are hidden during a scored/practice dance so seeking cannot jump the score clock. Choose **Use original beat** to restore the synthesized soundtrack.

The original track now layers synthesized kick drums, claps/snares, hi-hats, sub-bass, chord voicings and a four-bar hook at 120 BPM. Its dry signal, small room reverb and compression are generated locally. No commercial recording, artist voice, paid music-generation API or audio sample pack is included.

## Avatars and take-turns competition

In **Your crew**, select Solo or 2–4 players and set each name. **Style avatar** opens a live 3D preview with two views:

- **Outfit · full body:** crop tops, T-shirts or zip jackets; straight/wide-leg pants or shorts; sneakers, boots or platform sneakers; and clothing/accent colors.
- **Face · zoom in:** skin, hair and eye colors; lipstick, blush and eyeshadow colors/strength; eye size/spacing, face width, nose size and smile width.

Six hairstyles (ponytail, short, bun, twin ponytails, long and bob), three bang styles, and optional headphones, a crown or glasses are available in either view. Each player's profile is saved in this browser on this device. **Reset look** restores defaults. These are stylized 3D adjustments; there is no face scan or photo upload. The preview has fixed layout bounds and redraws after resize, including on first open.

Choose the difficulty, dance length and music before starting a match:

- **One round · same level** gives each player one turn at the selected level.
- **Three rounds · Easy → Hard** gives everyone an Easy turn, then everyone a Medium turn, then everyone a Hard turn.

Press **Start match**, then **Start dancing** for the named player. After the result, select **Next: [player]**. The next player's avatar appears; they start their own turn when ready. Practice never records a competition result or advances a turn. Closing results leaves a **Next player** button in the crew panel. Replaying a pending turn replaces that turn's result. The final **Final scores** button completes the match and shows totals. Equal totals share the win; low camera coverage is marked. One-round totals have a maximum of 100; ladder totals have a maximum of 300.

Changing player count, format, difficulty, length, music or music timing resets the current competition. Editing an avatar stops the current dance so its appearance can be changed. Match scores are kept for the current page session; reloading clears the match. Profiles and personal bests remain. Competition currently uses the 3D routines (including generated music routines); the separate uploaded-video scorer is a solo mode.

## Included I AM clip

**I AM → Watch dance / Sing along** plays the user-supplied 16-second clip directly in the game. **I AM → Play & score** loads a prepared reference immediately, without YouTube or selecting a file again. The green box follows the dancer in the white long-sleeve top and black pants who starts at the front center. The reference was prepared locally and reviewed against sampled video frames. Group overlaps, turns and fast motion reduce reliable source coverage; the game displays that coverage and scores only clear limbs. A higher-resolution solo/clear-front view is preferable for future clips, but this excerpt works as a first partial-reference test.

The original MOV was remuxed into H.264/AAC MP4 without re-encoding. Its audio remains with the video. `scripts/prepare-ive.mjs` prepares reviewed body-only reference coordinates using a higher-accuracy local model; that optional full model is ignored by Git and is not needed to play. The included reference is already prepared. The live camera still uses the Lite model.

## GitHub Pages and iPad

This project is configured for **ulfschack/seoul-steps**, served from `/seoul-steps/`. `.github/workflows/pages.yml` runs tests, builds with `VITE_BASE_PATH=/seoul-steps/`, and deploys to GitHub Pages when `main` changes. Model, WebAssembly and video paths respect the deployment base. For a different repository name, update the workflow base path.

To preview the same build locally:

```sh
VITE_BASE_PATH=/seoul-steps/ npm run build
VITE_BASE_PATH=/seoul-steps/ npm run preview
```

Open the hosted HTTPS address in Safari on the iPad, allow camera access, and place the iPad so it can see the full dancer. Front-camera capture, inline H.264/AAC playback and touch controls are supported by the implementation. A Safari/WebKit iPad simulation is used for layout/playback checks; actual camera performance must still be checked on the physical iPad. Player profiles and scores remain local to each browser/device; this is turn-taking on one device, not a synchronized online multiplayer service.

GitHub Pages is a public website. Bundled clips and reference files are downloaded from the site; webcam frames and files selected through the local file pickers are not uploaded. The supplied I AM excerpt retains its respective third-party copyrights and is separate from application code.

## What stays local

All game code, 3D geometry, the MediaPipe model and WebAssembly runtime are served from this folder. Webcam frames are processed in the browser and are never uploaded, recorded or saved. Saved data consists of player names, avatar/setup preferences and personal-best percentages in this browser’s local storage. Bests are separated by difficulty, length and custom music; competition bests also include the player name. The 3D game makes no paid API calls and has no analytics or CDN fonts. MediaPipe’s optional usage-metrics endpoint is blocked by a fetch guard plus a same-origin connection policy; local model tests also verify no outbound requests on task cleanup. The optional official song players connect to YouTube after you choose to load them; they are subject to YouTube’s data handling and playback behavior. Camera footage is never sent to YouTube by this app.

## Scoring and prototype limits

The exact same joint positions animate the instructor and supply the scoring targets. The original/generated 3D routines compare the directions of upper and lower arms (plus legs in Medium/Hard) in the mirrored camera image. This is independent of your position and body size; it does not judge exact hand shapes, footwork depth, or technique.

| Level | Choreography | Scored body parts | Timing allowance | Angle tolerance |
| --- | --- | --- | --- | --- |
| Easy | Slow arm sweeps every two beats; small step-touches | Arms | ±450 ms | 75° |
| Medium | Arm combos every beat; V-steps, side grooves and knee pops | Arms and legs | ±280 ms | 55° |
| Hard | Half-beat arm accents, cross-steps and higher knees | Arms and legs | ±120 ms | 38° |

Each segment earns 100% for the target direction and falls linearly toward zero at its angle tolerance. The game checks five possible target times inside the timing allowance and takes the best match. Score samples run at 10 Hz. Missing or low-confidence joints count as zero in the routine average, and camera coverage reports the fraction of samples with reliable tracking. Personal bests are saved only with at least 60% coverage. A beat streak counts consecutive beats whose average reaches that difficulty’s threshold.

The default 32-second routine repeats the eight original four-beat combinations twice. The 16-second option uses one round, and the 8-second option uses four combinations. Uploaded music changes the sequence and tempo; those sessions retain the selected length in seconds. Each level has its own joint timeline shared by the animation and scoring. Continuous arm curves, weight shifts, torso lean and shoulder counter-motion connect the gestures. Feet lift during travel and plant at the ends of steps; two-bone inverse kinematics keeps the legs at consistent lengths during knee lifts and cross-steps. Move previews and instructions change with the selected level. The new choreography uses a new personal-best category so old pose-only scores are not compared with the new routines.

This is original choreography inspired by K-pop, rather than professional motion capture or a particular artist’s routine. One webcam cannot reliably resolve depth, spins, obscured limbs or two dancers. Try one player at a time and take turns comparing scores. Scores are playful estimates; forward/back steps are shown in 3D but depth is not scored by the 2D movement comparison.

## Development

```sh
npm test             # scoring, tempo analysis, generated routines and avatar validation
npm run test:browser # lengths, music files, avatars, tournament, permissions and layout
npm run build       # production files in dist/
```

For browser tests, install Chromium once with `npx playwright install chromium` if it is not already available. `npm run preview` serves the production build locally. Camera access requires localhost or HTTPS; double-clicking index.html will not work.

The application uses Three.js (MIT), MediaPipe Tasks Vision (Apache-2.0), and Google's Pose Landmarker Lite model distributed through the MediaPipe model service. See THIRD_PARTY_NOTICES.md for links. The model was downloaded into public/models; the matching runtime was copied from the installed @mediapipe/tasks-vision package into public/wasm. If upgrading that dependency, copy its wasm folder again so JS and runtime versions remain aligned.
