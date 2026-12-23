# Third-party components

- **Three.js** — MIT. https://github.com/mrdoob/three.js/blob/dev/LICENSE
- **MediaPipe Tasks Vision** — Apache License 2.0. https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE
- **MediaPipe Pose Landmarker Lite** — Google MediaPipe model. Model and documentation: https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker
  - Source asset: https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task

The music, character geometry, routine, and interface in this prototype are generated in application code. The user-supplied I AM excerpt described below is a separate third-party media asset. The 3D character does not reproduce an artist likeness.

The song library references official uploads by IVE and BLACKPINK using YouTube links and optional embedded players. Those recordings and videos remain hosted by YouTube and their respective rightsholders; they are not included in the application files. The app does not download the recordings, extract their audio, or include their lyrics. Artist and song names identify the referenced uploads.

## User-supplied I AM excerpt

`public/media/ive-i-am.mp4` is the approximately 16-second IVE I AM dance excerpt supplied by the user as `i_am_IVE.mov`, remuxed into MP4 while retaining its audio. It is included for the requested in-game playback. Artist, recording, performance and choreography rights remain with their respective rightsholders; this material is not covered by the application code license. `public/routines/ive-i-am.json` contains locally prepared, reviewed body-pose scoring targets for this excerpt.
