# RPG Maker MZ Flight Physics

Flight Physics lets you add free-moving flight to your RPG Maker MZ game without writing JavaScript. You can build a spacecraft that drifts through space, a character who takes off and lands, or an aircraft that keeps moving forward.

Flight can start automatically on designated maps or be controlled through events. When flight is inactive, the player uses ordinary RPG Maker movement.

**Version:** 2.1.1 · **Engine:** RPG Maker MZ · **License:** Apache 2.0

## Installation

1. Download and extract this repository (on GitHub, select **Code → Download ZIP**).
2. Open your RPG Maker MZ project folder, the one containing `Game.rmmzproject`.
3. Copy `FlightPhysics.js` into `js/plugins/`. Keep the filename unchanged.
4. Open the project in RPG Maker MZ and go to **Tools → Plugin Manager**.
5. Double-click an empty row, select `FlightPhysics`, set Status to ON, and open its parameters.
6. Choose a Flight Preset. For a first test, try Arcade Spacecraft or Flying Character. Set Sprite Behavior to Rotate for a ship or Directional for a character.
7. Right-click a map in the map list, select **Edit**, and put `<flight>` in its Note field. A 60 × 60 tile map gives you room to test camera scrolling.
8. Set the player starting position on the map, save, and playtest.

No other plugins or runtime dependencies are required. See the compatibility notes below before combining this with other movement plugins.

## Flight modes and controls

| Mode | Controls | Best suited to |
|---|---|---|
| Momentum | Left/right turn; up thrusts; down brakes or reverses | Spacecraft and hovercraft |
| Directional | Move with the directional inputs; optional diagonal movement and momentum | Flying characters and superheroes |
| Continuous | Left/right steer; up accelerates; down slows toward minimum speed | Aircraft and dragons |

Controls are configurable using RPG Maker input action names. A preset changes movement settings, not sprite, camera, shadow or control settings. Choose Custom to tune movement values yourself.

## Flight presets

<details>
<summary>Show presets</summary>

| Preset | Notetag/API key |
|---|---|
| Custom (Plugin Manager only) | — |
| Ship Physics Legacy (1.x defaults) | `shipPhysicsLegacy` |
| Arcade Spacecraft | `arcadeSpacecraft` |
| Balanced Spacecraft | `balancedSpacecraft` |
| Newtonian Spacecraft (no drag) | `newtonianSpacecraft` |
| Heavy Spacecraft | `heavySpacecraft` |
| Flying Character | `flyingCharacter` |
| Superhero | `superhero` |
| Aircraft | `aircraft` |
| Dragon | `dragon` |


</details>

## Changing your flight sprite

To update your sprite, copy your PNG into your project's `img/characters/` folder, then open Flight Physics in the Plugin Manager.

1. Under Sprite, select your image using **Flight Character Sheet**.
2. Set **Flight Character Index** to the character you want to use (0–7 on a standard sheet, or 0 for a single-character sheet).
3. Enable **Swap Sprite On Take Off** if you want the plugin to switch graphics automatically when flying and restore the ground graphic when landing.
4. Set **Sprite Behavior** to Rotate, Directional or Fixed, depending on your artwork.

A standard character sheet contains eight characters arranged in four columns and two rows. Each character has three animation frames across and four facing rows: down, left, right and up. A filename beginning with `$` contains just one character (three columns by four rows). The `!` prefix removes the normal character drawing offset; it can be combined with `$`, for example `!$MyShip.png`.

For Rotate, make sure the up-facing artwork points upward, or adjust Sprite Angle Offset. Directional uses the normal four facing rows; Fixed keeps the existing facing. You can also keep your normal actor graphic by leaving automatic swapping off.

## Taking off and landing

To start on foot and fly later, add this to the map Note:

```text
<flightAllowed>
```

Press **F** (the default shortcut) to take off or land. Under **Controls** in Plugin Manager, you can disable the shortcut or choose another unused A–Z letter. Already mapped keys are rejected rather than overwritten. The shortcut is ignored during input locks, messages, forced movement routes and menus.

Alternatively, create an event and add **Plugin Command → Flight Physics → Take Off**. Use **Land** to return to walking, or **Toggle Flight** to switch between the two. On a map without either flight tag, use **Enable Or Disable Flight** to allow flight before calling Take Off.

Take Off and Land accept an optional Result Switch so your event can check whether the operation succeeded. Blocked Landing controls what happens when the tile below is impassable: Block refuses to land, Nearest searches for a suitable tile, and Force lands anyway (which can trap the player).

### If the flight toggle key does not work

Another plugin may already use the selected key. Flight Physics deliberately leaves existing RPG Maker input mappings alone. For example, if F is assigned to an inventory action, choose another unused letter such as G (if available).

1. During a desktop playtest, press **F8** to open the developer tools and select Console.
2. Look for a `[FlightPhysics] Flight toggle key ... is already mapped` warning.
3. To check which letters are mapped, enter:

   ```js
   console.table(Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ", key => ({
       Key: key,
       Action: Input.keyMapper[key.charCodeAt(0)] || "Available"
   })));
   ```

4. Choose an available letter in **Plugin Manager → FlightPhysics → Controls → Flight Toggle Key**, save your project, and restart the playtest.

The table checks RPG Maker's current key mappings, not every possible custom keyboard listener. If the shortcut still does not work, check whether flight is permitted and whether a message, event or other input restriction is active. During a playtest, `XO.FlightPhysics.isFlightAllowed()` reports permission and `XO.FlightPhysics.toggle()` can help isolate a shortcut issue from a flight activation issue. The latter changes flight state, so use it only when you intend to test takeoff or landing.

## Example setups

**Spacecraft:** choose Arcade Spacecraft, set Sprite Behavior to Rotate, and tag the map `<flight>`. For a starfield, also add `<space>` and install the separate Procedural Starfield plugin.

**Flying character:** choose Flying Character, set Sprite Behavior to Directional, and use `<flightAllowed>` and press your configured toggle key (F by default), or use Take Off and Land events.

**Aircraft:** choose Aircraft and use `<flight>` with Continuous movement. Adjust minimum speed to control whether the aircraft can stop.

## Altitude and obstacles

<details>
<summary>Show altitude and obstacle details</summary>

Altitude is optional and disabled by default. Enable Altitude to use it. It is measured in pixels and can lift the sprite visually, display a ground shadow, and control passage over configured obstacles. This is not 3D physics.

Choose Region or Terrain Tag as Obstacle Source, then add IDs and heights in Obstacle Heights. For example, an obstacle of height 24 can be crossed at altitude 32; an obstacle of height 48 cannot, assuming collision checking is enabled. Configure the map's regions or terrain tags accordingly.


</details>

## Map notetags

<details>
<summary>Show map notetags</summary>

Add these to a map's Note field as needed. You do not need to use every tag.

| Notetag | Purpose |
|---|---|
| `<flight>` | allow and start flight on this map |
| `<flightAllowed>` | Allow flight without automatically starting it |
| `<flightMode:momentum>` | momentum, directional or continuous |
| `<flightPreset:aircraft>` | any preset key (see the Preset parameter) |
| `<flightMaxSpeed:0.18>` | tiles per frame |
| `<flightMinSpeed:0.05>` | tiles per frame, continuous mode |
| `<flightAcceleration:0.004>` | tiles per frame per frame |
| `<flightDeceleration:0.05>` | fraction of velocity per frame |
| `<flightDrag:0>` | fraction of velocity per frame |
| `<flightTurnSpeed:4>` | degrees per frame |
| `<flightBrakeStrength:0.06>` | fraction of velocity per frame |
| `<flightAltitude:24>` | starting altitude in pixels |
| `<flightMaxAltitude:96>` | ceiling in pixels |
| `<flightCollision:true>` | collide with impassable tiles |
| `<flightCamera:4>` | camera lag |


</details>

## Configuration priority

<details>
<summary>Show configuration priority</summary>

Built-in defaults are the base. The selected preset supplies movement values (Custom uses the Plugin Manager values instead). Other Plugin Manager settings still apply. Map notetags override the base configuration, followed by save-scoped, map-scoped and temporary overrides, in that order.

Runtime settings can be Temporary (until leaving the map), Map (remembered for that map), or Save (applied across the game and stored in the save). Not all commands expose all scopes.


</details>

## Plugin Manager parameters

<details>
<summary>Show all parameter categories</summary>

### General

| Setting | Default | Description |
|---|---|---|
| Flight Map Notetag | `flight` | Map note that allows flight. Without the angle brackets. |
| Activate On Tagged Maps | `true` | Start flying as soon as a tagged map loads. Off means an event must call Take Off. |
| Legacy Space Notetag | `true` | Also treat <space> as a flight map, for projects upgrading from Ship Physics. |

### Flight Mode

| Setting | Default | Description |
|---|---|---|
| Flight Mode | `momentum` | How movement works. A preset other than Custom replaces this. |

### Flight Presets

| Setting | Default | Description |
|---|---|---|
| Flight Preset | `custom` | Ready-made movement numbers. Custom uses the Movement, Momentum and Steering parameters below. |

### Movement

| Setting | Default | Description |
|---|---|---|
| Max Speed | `0.15` | Top speed in tiles per frame. Walking is 0.0625. Only used when the preset is Custom. |
| Min Speed | `0` | Continuous mode only: the slowest you may go. 0 lets you stop. Only used when the preset is Custom. |
| Acceleration | `0.0035` | Speed gained per frame, in tiles. Only used when the preset is Custom. |
| Deceleration | `0.04` | Fraction of velocity shed per frame when slowing. Only used when the preset is Custom. |
| Allow Diagonal | `true` | Directional mode: eight-way movement instead of four-way. Diagonals are speed-normalised. |
| Instant Stop | `false` | Directional mode: stop dead when no direction is held, ignoring momentum and drag. |

### Momentum

| Setting | Default | Description |
|---|---|---|
| Use Momentum | `true` | Directional mode: accelerate and coast. Off means speed changes the instant you press a key. |
| Drag | `0.01` | Fraction of velocity lost per frame, 0 to 1. 0 is frictionless. Only used when the preset is Custom. |
| Brake Strength | `0.04` | Fraction of velocity killed per frame while braking. Only used when the preset is Custom. |
| Brake Key Action | `brake` | Momentum mode: what the brake key does. |
| Reverse Thrust Power | `0.0015` | Acceleration when reversing. Used only when Brake Key Action is Reverse Thrust. |

### Steering

| Setting | Default | Description |
|---|---|---|
| Turn Speed | `3` | Degrees of turn per frame, momentum and continuous modes. 3 is a full turn in about two seconds. |

### Altitude

| Setting | Default | Description |
|---|---|---|
| Enable Altitude | `false` | Turn on the altitude system. Off means no altitude, no shadow and no height-based obstacles. |
| Default Altitude | `48` | Altitude in pixels on taking off. RPG Maker's own airship uses 48. |
| Max Altitude | `96` | The ceiling, in pixels. |
| Altitude Speed | `1` | Pixels of climb or descent per frame. |
| Visual Elevation | `true` | Lift the sprite up the screen as altitude rises. Off keeps altitude purely mechanical. |
| Obstacle Source | `none` | Where obstacle heights come from. None disables height-based passability. |
| Obstacle Heights | `[]` | Height in pixels you must reach to fly over each region or terrain tag. |

### Collision

| Setting | Default | Description |
|---|---|---|
| Terrain Collision | `true` | Collide with impassable tiles. Off is completely open flight. |
| Bounce | `0.3` | Fraction of velocity reflected on impact. 0 is a dead stop, 1 is a perfect bounce. |
| Empty Tiles Are Open | `true` | Treat completely unpainted tiles as open. Needed for blank space maps, which RPG Maker reports as solid. |
| Blocked Landing | `block` | What happens when you try to land on a tile you cannot stand on. |
| Landing Search Radius | `4` | How many tiles outward to search when Blocked Landing is set to nearest. |

### Camera

| Setting | Default | Description |
|---|---|---|
| Camera Lag | `8` | Higher is looser and smoother. 1 locks the camera hard to the flyer. |

### Sprite

| Setting | Default | Description |
|---|---|---|
| Sprite Behavior | `rotate` | How the sprite is oriented in flight. See "Changing Your Flight Sprite" in the help. |
| Sprite Angle Offset | `0` | Degrees to rotate your artwork by, for art that does not point up. Enter -90 for art pointing right. |
| Swap Sprite On Take Off | `false` | Change to the flight sheet on taking off and back on landing. |
| Flight Character Sheet | — | Sheet from img/characters/ to use while flying. Leave empty to keep the walking sprite. |
| Flight Character Index | `0` | Which character on the sheet, 0 to 7. Use 0 for a single-character ($) sheet. |

### Shadows

| Setting | Default | Description |
|---|---|---|
| Flight Shadow | `false` | Draw a shadow on the ground beneath the flyer. Needs altitude to be enabled. |
| Shadow Image | `Shadow1` | Image from img/system/ to use for the shadow. |
| Shadow Opacity | `160` | Opacity at maximum altitude, 0 to 255. The shadow fades in as you climb. |
| Shadow Scale | `1` | Base size of the shadow. 1 is the image's own size. |
| Shrink With Altitude | `true` | Shrink the shadow as you climb, which reads as distance. |

### Controls

| Setting | Default | Description |
|---|---|---|
| Enable Flight Toggle Key | `true` | Allow keyboard takeoff and landing. |
| Flight Toggle Key | `F` | Unmapped A–Z keyboard letter. |
| Accelerate Key | `up` | Key that thrusts or accelerates. |
| Brake Key | `down` | Key that brakes, reverses or decelerates. |
| Ascend Key | `pageup` | Key that climbs, when altitude is enabled. |
| Descend Key | `pagedown` | Key that descends, when altitude is enabled. |

### Compatibility

| Setting | Default | Description |
|---|---|---|
| Hide Followers | `true` | Hide party followers while flying so they do not trail along behind. |
| Random Encounters | `false` | Count steps toward random encounters while flying. Off matches RPG Maker's airship. |
| Block In Vehicles | `true` | Refuse to take off while the player is in a boat, ship or airship. |
| Legacy API Shim | `true` | Keep Ship Physics 1.x script calls working. They warn once in the console. |

### Advanced

| Setting | Default | Description |
|---|---|---|
| Collision Step Size | `0.25` | Longest distance in tiles checked in one collision step. Smaller is safer at speed and costs more. |
| Rest Threshold | `0.0005` | Speeds below this count as stopped, so the flyer does not creep on floating point dust. |
| Debug Logging | `false` | Log validation problems and state changes to the console. Turn off for a release build. |


</details>

## Plugin Commands

<details>
<summary>Show plugin commands</summary>

Select Flight Physics in the event editor’s Plugin Command window.

| Command | Description |
|---|---|
| Take Off | Start flying. Does nothing if already flying or if flight is not allowed here. |
| Land | Stop flying. Obeys the Blocked Landing setting if the tile below is impassable. |
| Toggle Flight | Take off if landed, land if flying. |
| Enable Or Disable Flight | Allow or forbid flight on this map, regardless of its notetags. Lands the player when forbidding. |
| Change Flight Mode | Switch between momentum, directional and continuous flight. |
| Change Flight Preset | Apply a whole set of movement numbers at once. |
| Set Movement Values | Change one or more movement numbers. Leave a field empty to leave that value alone. |
| Set Heading | Point the flyer in a direction. 0 is up, and the angle runs clockwise. |
| Stop Movement | Kill all velocity at once. In continuous mode the flyer resumes at minimum speed. |
| Set Altitude | Fly to an altitude in pixels. Smooth unless Immediate is on. |
| Ascend Or Descend | Change altitude by an amount in pixels. Clamped to the ceiling and the ground. |
| Set Max Altitude | Change the ceiling, in pixels. |
| Set Flight Sprite | Choose the sheet used while flying. |
| Set Ground Sprite | Choose the sheet restored on landing. Empty restores the pre-flight graphic, if one was saved. |
| Set Sprite Behavior | Change how the sprite is oriented while flying. |
| Enable Or Disable Shadow | Turn the flight shadow on or off. |
| Enable Or Disable Collisions | Turn terrain collision on or off. |
| Reset Flight Settings | Drop runtime overrides and go back to the Plugin Manager settings. |


</details>

## JavaScript API

<details>
<summary>Show JavaScript API</summary>

The same underlying functionality is available through `XO.FlightPhysics`.

```js
XO.FlightPhysics.isFlying()           // flying right now?
XO.FlightPhysics.isFlightAllowed()    // may flight start on this map?
XO.FlightPhysics.takeOff()            // returns true on success
XO.FlightPhysics.land()               // returns true on success
XO.FlightPhysics.toggle()             // returns the new state
XO.FlightPhysics.getMode()            // "momentum" etc.
XO.FlightPhysics.setMode(mode)        // returns true if accepted
XO.FlightPhysics.applyPreset(key)     // returns true if accepted
XO.FlightPhysics.getConfig()          // a frozen snapshot, safe to keep
XO.FlightPhysics.setConfig(obj,scope) // scope: temporary, map or save
XO.FlightPhysics.resetConfig(scope)   // drop overrides in that scope
XO.FlightPhysics.getVelocity()        // {x, y} in tiles per frame
XO.FlightPhysics.getSpeed()           // tiles per frame
XO.FlightPhysics.getHeading()         // degrees, 0 is up, clockwise
XO.FlightPhysics.setHeading(deg)
XO.FlightPhysics.getAltitude()        // pixels
XO.FlightPhysics.setAltitude(px)
XO.FlightPhysics.stop()               // kill all velocity
XO.FlightPhysics.version              // "2.1.1"
```

`getConfig()` returns a frozen snapshot. Use `setConfig()` to change settings with validation. Supported scopes are `temporary`, `map` and `save`.


</details>

## Upgrading from Ship Physics 1.x

<details>
<summary>Show upgrade instructions</summary>

Back up your project and saves before upgrading. Remove the old Ship Physics entry from Plugin Manager and delete `ShipPhysics.js`. Install Flight Physics instead. Enable Legacy Space Notetag to retain existing `<space>` maps. Choose Ship Physics Legacy for the original 1.x movement values, or copy your tuned settings manually; old Plugin Manager parameters are not imported automatically. Review old event commands and replace them with the new commands.

The plugin includes migration logic for `_shipAngle`, `_shipVX` and `_shipVY` in older saves, and an optional Legacy API Shim. The new heading API uses degrees rather than radians. Test your migrated project before distributing it.


</details>

## Compatibility and limitations

Flight Physics replaces the standard player movement update while flying and uses the normal movement path when not flying or during forced movement routes. Other plugins that change player movement (including pixel movement and action battle systems) may conflict. No universal load-order compatibility is guaranteed.

- Flight applies to the player, not events or followers.
- Collision treats the player as a point rather than a full sprite hitbox.
- Altitude is a visual offset and obstacle passability rule, not a physical Z axis.
- Followers can be hidden but do not fly in formation.
- Built-in vehicles and flight are mutually exclusive by default.

## Companion plugin

[RPG Maker MZ Procedural Starfield](https://github.com/xplosivoctopus/rpg-maker-mz-procedural-starfield) is a separate, optional plugin. Use `<flight>` to enable flight and `<space>` to enable the starfield on the same map. If you want `<space>` maps to activate only the starfield, disable Legacy Space Notetag in Flight Physics. Neither plugin requires the other.

## Troubleshooting

<details>
<summary>Show troubleshooting</summary>

- **Plugin is missing:** check the filename and that it is directly in `js/plugins/`.
- **Flight does not start:** check the plugin status, map tag, activation setting, and whether flight is allowed.
- **Toggle key does nothing:** see [If the flight toggle key does not work](#if-the-flight-toggle-key-does-not-work).
- **Camera does not scroll:** try a map larger than the viewport and move away from the edges.
- **Sprite looks wrong:** check the sheet layout, character index, Sprite Behavior and orientation offset.
- **Cannot land:** inspect tile passability and the Blocked Landing setting.
- **Movement behaves unexpectedly:** check the selected preset and map/runtime overrides; temporarily disable other movement plugins to isolate conflicts.


</details>

## Changes in 2.1.1

- Corrected altitude-based obstacle checks and directional tile passage.
- Preserved other character sprites' rotation and anchor settings.
- Corrected forced-route movement reporting and shadow positioning when visual elevation is off.
- Hardened configuration parsing and invalidation when game or map data is replaced.
- Removed the undocumented test-only internals export and consolidated the editor help.

## License and credits

Developed by Xplosiv Octopus with AI assistance.

Flight Physics is open source under the [Apache License 2.0](LICENSE). You can use, modify and redistribute it in free or commercial games without royalties, subject to the license terms. Retain applicable copyright and attribution notices, include the license with redistributed copies, and mark modified files. See [NOTICE](NOTICE) for attribution.

An in-game credit is appreciated but is not specifically required when the license obligations are otherwise met. Suggested credit:

> RPG Maker MZ Flight Physics by Xplosiv Octopus — https://xplosivoctopus.com
