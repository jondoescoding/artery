# Ward: the film made with Baku and Bloodshot

| Step | File | Tool |
|---|---|---|
| 1. People | `people.py` | MPFB in `bpy` 5.3.0. MakeHuman bodies, skins, mask and gloves (CC0) |
| 2. Operating theatre | `hospital.js`, `room.js`, `pose.js`, `kit.js` | Baku. The blanket is a cloth simulation, kept by `freeze.js` |
| 3. Injection and camera | `grip.js`, `animate.js` | Baku. 252 frames at 30 fps. `grip.js` sets where the clinician stands and how the hands hold |
| 4. Inside the artery | `vessel.js` | Baku. 300 frames |
| 5. The race | `race.js` | Baku. 126 frames. Flow speeds have the measured ratio, 13.25 |
| 6. The X-ray | `xray.js` | Baku. 150 frames, from the same patient |
| 7. Frames | `render.sh` | Baku, Cycles on the CPU. It continues after a stop |
| 8. Type | `type.py` | Pillow. Noto Serif Condensed and JetBrains Mono (OFL). It also writes the letter table for the edit |
| 9. Sound | `score.py` | NumPy. Bloodshot adds the impacts and risers |
| 10. Edit | `cut.blood`, `conform.sh`, `finish.sh` | Bloodshot `5815c13` |

The room light is the `surgery` HDRI, and the floor is `large_grey_tiles`, both from Poly Haven (CC0).

Baku is 0.7.5. The paths in the scripts point to `/projects/artery/scratch`, which Git ignores.

Text rule: a scene with text lasts 3 seconds or more, and for most of that time the text does not move.
