//=============================================================================
// FlightPhysics.js
//=============================================================================
/*
 * RPG Maker MZ Flight Physics
 * Updated for 2.1.1: validation, collision and compatibility fixes.
 * Copyright 2026 Xplosiv Octopus
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * SPDX-License-Identifier: Apache-2.0
 * See the LICENSE and NOTICE files distributed with this work.
 *
 * https://xplosivoctopus.com
 */

/** @namespace XO */
var XO = XO || {};

/*:
 * @target MZ
 * @plugindesc v2.1.1 Flight Physics - momentum, directional and continuous flight for spacecraft, flying characters, aircraft and creatures.
 * @author Xplosiv Octopus
 * @url https://xplosivoctopus.com
 *
 * @help FlightPhysics.js
 *
 * Adds momentum, directional and continuous flight to RPG Maker MZ.
 *
 * Setup:
 *   1. Copy this file into js/plugins/ and enable it in Plugin Manager.
 *      Keep the filename unchanged.
 *   2. Choose a Flight Preset and Sprite Behavior.
 *   3. Add <flight> to a map's Note field to start flying automatically,
 *      or <flightAllowed> to permit manual takeoff. Press F (configurable)
 *      or use the Take Off and Land plugin commands.
 *
 * Momentum: left/right turn, up thrusts, down brakes or reverses.
 * Directional: move with the direction inputs.
 * Continuous: left/right steer, up accelerates, down decelerates.
 *
 * Optional map notes:
 *   <flightPreset:aircraft>   <flightMode:momentum>
 *   <flightMaxSpeed:0.18>      <flightMinSpeed:0.05>
 *   <flightAcceleration:0.004> <flightDeceleration:0.05>
 *   <flightDrag:0>            <flightTurnSpeed:4>
 *   <flightBrakeStrength:0.06> <flightReverseThrust:0.0015>
 *   <flightAltitude:24>       <flightMaxAltitude:96>
 *   <flightCollision:true>    <flightCamera:4>
 *   <flightSprite:directional>
 *
 * Settings precedence (highest last): defaults, selected preset and
 * Plugin Manager settings, map notes, save overrides, map overrides,
 * temporary overrides. Temporary overrides end when leaving a map.
 *
 * Flight applies to the player only. Tile collisions use a point, not
 * the sprite hitbox; altitude is a visual offset and passability rule.
 * Other movement plugins may conflict.
 *
 * Procedural Starfield is optional. Use <space> for stars. Legacy Space
 * Notetag also enables flight on space maps unless turned off.
 *
 * See README.md for parameters, script calls (XO.FlightPhysics),
 * migration from Ship Physics, and troubleshooting.
 *
 * Apache License 2.0. See LICENSE and NOTICE.
 *
 * @param generalHeading
 * @text ---- General ----
 * @default
 *
 * @param flightMapTag
 * @text Flight Map Notetag
 * @parent generalHeading
 * @desc Map note that allows flight. Without the angle brackets.
 * @type string
 * @default flight
 *
 * @param autoActivate
 * @text Activate On Tagged Maps
 * @parent generalHeading
 * @desc Start flying as soon as a tagged map loads. Off means an event must call Take Off.
 * @type boolean
 * @on Start Flying
 * @off Wait For Event
 * @default true
 *
 * @param legacySpaceTag
 * @text Legacy Space Notetag
 * @parent generalHeading
 * @desc Also treat <space> as a flight map, for projects upgrading from Ship Physics.
 * @type boolean
 * @on Accept <space>
 * @off Ignore
 * @default true
 *
 * @param modeHeading
 * @text ---- Flight Mode ----
 * @default
 *
 * @param flightMode
 * @text Flight Mode
 * @parent modeHeading
 * @desc How movement works. A preset other than Custom replaces this.
 * @type select
 * @option Momentum (spacecraft, hovercraft)
 * @value momentum
 * @option Directional (flying characters, superheroes)
 * @value directional
 * @option Continuous (aircraft, dragons)
 * @value continuous
 * @default momentum
 *
 * @param presetHeading
 * @text ---- Flight Presets ----
 * @default
 *
 * @param flightPreset
 * @text Flight Preset
 * @parent presetHeading
 * @desc Ready-made movement numbers. Custom uses the Movement, Momentum and Steering parameters below.
 * @type select
 * @option Custom (use the parameters below)
 * @value custom
 * @option Ship Physics Legacy (1.x defaults)
 * @value shipPhysicsLegacy
 * @option Arcade Spacecraft
 * @value arcadeSpacecraft
 * @option Balanced Spacecraft
 * @value balancedSpacecraft
 * @option Newtonian Spacecraft (no drag)
 * @value newtonianSpacecraft
 * @option Heavy Spacecraft
 * @value heavySpacecraft
 * @option Flying Character
 * @value flyingCharacter
 * @option Superhero
 * @value superhero
 * @option Aircraft
 * @value aircraft
 * @option Dragon
 * @value dragon
 * @default custom
 *
 * @param movementHeading
 * @text ---- Movement ----
 * @default
 *
 * @param maxSpeed
 * @text Max Speed
 * @parent movementHeading
 * @desc Top speed in tiles per frame. Walking is 0.0625. Only used when the preset is Custom.
 * @type number
 * @decimals 4
 * @min 0.001
 * @max 2
 * @default 0.15
 *
 * @param minSpeed
 * @text Min Speed
 * @parent movementHeading
 * @desc Continuous mode only: the slowest you may go. 0 lets you stop. Only used when the preset is Custom.
 * @type number
 * @decimals 4
 * @min 0
 * @max 2
 * @default 0
 *
 * @param acceleration
 * @text Acceleration
 * @parent movementHeading
 * @desc Speed gained per frame, in tiles. Only used when the preset is Custom.
 * @type number
 * @decimals 5
 * @min 0.00001
 * @max 1
 * @default 0.0035
 *
 * @param deceleration
 * @text Deceleration
 * @parent movementHeading
 * @desc Fraction of velocity shed per frame when slowing. Only used when the preset is Custom.
 * @type number
 * @decimals 5
 * @min 0
 * @max 1
 * @default 0.04
 *
 * @param allowDiagonal
 * @text Allow Diagonal
 * @parent movementHeading
 * @desc Directional mode: eight-way movement instead of four-way. Diagonals are speed-normalised.
 * @type boolean
 * @on Eight-Way
 * @off Four-Way
 * @default true
 *
 * @param instantStop
 * @text Instant Stop
 * @parent movementHeading
 * @desc Directional mode: stop dead when no direction is held, ignoring momentum and drag.
 * @type boolean
 * @on Stop Dead
 * @off Coast
 * @default false
 *
 * @param momentumHeading
 * @text ---- Momentum ----
 * @default
 *
 * @param useMomentum
 * @text Use Momentum
 * @parent momentumHeading
 * @desc Directional mode: accelerate and coast. Off means speed changes the instant you press a key.
 * @type boolean
 * @on Momentum
 * @off Immediate
 * @default true
 *
 * @param drag
 * @text Drag
 * @parent momentumHeading
 * @desc Fraction of velocity lost per frame, 0 to 1. 0 is frictionless. Only used when the preset is Custom.
 * @type number
 * @decimals 4
 * @min 0
 * @max 1
 * @default 0.01
 *
 * @param brakeStrength
 * @text Brake Strength
 * @parent momentumHeading
 * @desc Fraction of velocity killed per frame while braking. Only used when the preset is Custom.
 * @type number
 * @decimals 4
 * @min 0
 * @max 1
 * @default 0.04
 *
 * @param downAction
 * @text Brake Key Action
 * @parent momentumHeading
 * @desc Momentum mode: what the brake key does.
 * @type select
 * @option Brake
 * @value brake
 * @option Reverse Thrust
 * @value reverse
 * @option Nothing
 * @value none
 * @default brake
 *
 * @param reverseThrust
 * @text Reverse Thrust Power
 * @parent momentumHeading
 * @desc Acceleration when reversing. Used only when Brake Key Action is Reverse Thrust.
 * @type number
 * @decimals 5
 * @min 0
 * @max 1
 * @default 0.0015
 *
 * @param steeringHeading
 * @text ---- Steering ----
 * @default
 *
 * @param turnSpeed
 * @text Turn Speed
 * @parent steeringHeading
 * @desc Degrees of turn per frame, momentum and continuous modes. 3 is a full turn in about two seconds.
 * @type number
 * @decimals 2
 * @min 0.1
 * @max 45
 * @default 3
 *
 * @param altitudeHeading
 * @text ---- Altitude ----
 * @default
 *
 * @param altitudeEnabled
 * @text Enable Altitude
 * @parent altitudeHeading
 * @desc Turn on the altitude system. Off means no altitude, no shadow and no height-based obstacles.
 * @type boolean
 * @on Enabled
 * @off Disabled
 * @default false
 *
 * @param defaultAltitude
 * @text Default Altitude
 * @parent altitudeHeading
 * @desc Altitude in pixels on taking off. RPG Maker's own airship uses 48.
 * @type number
 * @min 0
 * @max 512
 * @default 48
 *
 * @param maxAltitude
 * @text Max Altitude
 * @parent altitudeHeading
 * @desc The ceiling, in pixels.
 * @type number
 * @min 0
 * @max 512
 * @default 96
 *
 * @param altitudeSpeed
 * @text Altitude Speed
 * @parent altitudeHeading
 * @desc Pixels of climb or descent per frame.
 * @type number
 * @decimals 2
 * @min 0.1
 * @max 32
 * @default 1
 *
 * @param visualElevation
 * @text Visual Elevation
 * @parent altitudeHeading
 * @desc Lift the sprite up the screen as altitude rises. Off keeps altitude purely mechanical.
 * @type boolean
 * @on Lift Sprite
 * @off No Offset
 * @default true
 *
 * @param obstacleSource
 * @text Obstacle Source
 * @parent altitudeHeading
 * @desc Where obstacle heights come from. None disables height-based passability.
 * @type select
 * @option None
 * @value none
 * @option Region ID
 * @value region
 * @option Terrain Tag
 * @value terrain
 * @default none
 *
 * @param obstacleHeights
 * @text Obstacle Heights
 * @parent altitudeHeading
 * @desc Height in pixels you must reach to fly over each region or terrain tag.
 * @type struct<ObstacleHeight>[]
 * @default []
 *
 * @param collisionHeading
 * @text ---- Collision ----
 * @default
 *
 * @param collisionEnabled
 * @text Terrain Collision
 * @parent collisionHeading
 * @desc Collide with impassable tiles. Off is completely open flight.
 * @type boolean
 * @on Enabled
 * @off Disabled
 * @default true
 *
 * @param bounce
 * @text Bounce
 * @parent collisionHeading
 * @desc Fraction of velocity reflected on impact. 0 is a dead stop, 1 is a perfect bounce.
 * @type number
 * @decimals 2
 * @min 0
 * @max 1
 * @default 0.3
 *
 * @param emptyTilesPassable
 * @text Empty Tiles Are Open
 * @parent collisionHeading
 * @desc Treat completely unpainted tiles as open. Needed for blank space maps, which RPG Maker reports as solid.
 * @type boolean
 * @on Open
 * @off Solid
 * @default true
 *
 * @param blockedLanding
 * @text Blocked Landing
 * @parent collisionHeading
 * @desc What happens when you try to land on a tile you cannot stand on.
 * @type select
 * @option Refuse to land
 * @value block
 * @option Land on the nearest valid tile
 * @value nearest
 * @option Land anyway
 * @value force
 * @default block
 *
 * @param landingSearchRadius
 * @text Landing Search Radius
 * @parent collisionHeading
 * @desc How many tiles outward to search when Blocked Landing is set to nearest.
 * @type number
 * @min 1
 * @max 20
 * @default 4
 *
 * @param cameraHeading
 * @text ---- Camera ----
 * @default
 *
 * @param cameraLag
 * @text Camera Lag
 * @parent cameraHeading
 * @desc Higher is looser and smoother. 1 locks the camera hard to the flyer.
 * @type number
 * @decimals 1
 * @min 1
 * @max 60
 * @default 8
 *
 * @param spriteHeading
 * @text ---- Sprite ----
 * @default
 *
 * @param spriteBehavior
 * @text Sprite Behavior
 * @parent spriteHeading
 * @desc How the sprite is oriented in flight. See "Changing Your Flight Sprite" in the help.
 * @type select
 * @option Rotate to heading
 * @value rotate
 * @option Directional animation
 * @value directional
 * @option Fixed orientation
 * @value fixed
 * @default rotate
 *
 * @param spriteAngleOffset
 * @text Sprite Angle Offset
 * @parent spriteHeading
 * @desc Degrees to rotate your artwork by, for art that does not point up. Enter -90 for art pointing right.
 * @type number
 * @decimals 1
 * @min -360
 * @max 360
 * @default 0
 *
 * @param autoSwapGraphic
 * @text Swap Sprite On Take Off
 * @parent spriteHeading
 * @desc Change to the flight sheet on taking off and back on landing.
 * @type boolean
 * @on Swap
 * @off Keep Walking Sprite
 * @default false
 *
 * @param flightCharacterName
 * @text Flight Character Sheet
 * @parent spriteHeading
 * @desc Sheet from img/characters/ to use while flying. Leave empty to keep the walking sprite.
 * @type file
 * @dir img/characters
 * @default
 *
 * @param flightCharacterIndex
 * @text Flight Character Index
 * @parent spriteHeading
 * @desc Which character on the sheet, 0 to 7. Use 0 for a single-character ($) sheet.
 * @type number
 * @min 0
 * @max 7
 * @default 0
 *
 * @param shadowHeading
 * @text ---- Shadows ----
 * @default
 *
 * @param shadowEnabled
 * @text Flight Shadow
 * @parent shadowHeading
 * @desc Draw a shadow on the ground beneath the flyer. Needs altitude to be enabled.
 * @type boolean
 * @on Enabled
 * @off Disabled
 * @default false
 *
 * @param shadowImage
 * @text Shadow Image
 * @parent shadowHeading
 * @desc Image from img/system/ to use for the shadow.
 * @type file
 * @dir img/system
 * @default Shadow1
 *
 * @param shadowOpacity
 * @text Shadow Opacity
 * @parent shadowHeading
 * @desc Opacity at maximum altitude, 0 to 255. The shadow fades in as you climb.
 * @type number
 * @min 0
 * @max 255
 * @default 160
 *
 * @param shadowScale
 * @text Shadow Scale
 * @parent shadowHeading
 * @desc Base size of the shadow. 1 is the image's own size.
 * @type number
 * @decimals 2
 * @min 0.1
 * @max 4
 * @default 1
 *
 * @param shadowScaleWithAltitude
 * @text Shrink With Altitude
 * @parent shadowHeading
 * @desc Shrink the shadow as you climb, which reads as distance.
 * @type boolean
 * @on Shrink
 * @off Fixed Size
 * @default true
 *
 * @param controlsHeading
 * @text ---- Controls ----
 * @default
 *
 * @param enableFlightToggleKey
 * @text Enable Flight Toggle Key
 * @parent controlsHeading
 * @desc Allow the player to take off and land with a keyboard shortcut.
 * @type boolean
 * @default true
 *
 * @param flightToggleKey
 * @text Flight Toggle Key
 * @parent controlsHeading
 * @desc Single letter A-Z. Already mapped RPG Maker keys are not used.
 * @type string
 * @default F
 *
 * @param keyAccelerate
 * @text Accelerate Key
 * @parent controlsHeading
 * @desc Key that thrusts or accelerates.
 * @type select
 * @option Up
 * @value up
 * @option Down
 * @value down
 * @option OK (Z / Enter / Space)
 * @value ok
 * @option Shift
 * @value shift
 * @option Page Up (Q)
 * @value pageup
 * @option Page Down (W)
 * @value pagedown
 * @default up
 *
 * @param keyBrake
 * @text Brake Key
 * @parent controlsHeading
 * @desc Key that brakes, reverses or decelerates.
 * @type select
 * @option Down
 * @value down
 * @option Up
 * @value up
 * @option OK (Z / Enter / Space)
 * @value ok
 * @option Shift
 * @value shift
 * @option Page Up (Q)
 * @value pageup
 * @option Page Down (W)
 * @value pagedown
 * @default down
 *
 * @param keyAscend
 * @text Ascend Key
 * @parent controlsHeading
 * @desc Key that climbs, when altitude is enabled.
 * @type select
 * @option Page Up (Q)
 * @value pageup
 * @option Page Down (W)
 * @value pagedown
 * @option Shift
 * @value shift
 * @option OK (Z / Enter / Space)
 * @value ok
 * @default pageup
 *
 * @param keyDescend
 * @text Descend Key
 * @parent controlsHeading
 * @desc Key that descends, when altitude is enabled.
 * @type select
 * @option Page Down (W)
 * @value pagedown
 * @option Page Up (Q)
 * @value pageup
 * @option Shift
 * @value shift
 * @option OK (Z / Enter / Space)
 * @value ok
 * @default pagedown
 *
 * @param compatibilityHeading
 * @text ---- Compatibility ----
 * @default
 *
 * @param hideFollowers
 * @text Hide Followers
 * @parent compatibilityHeading
 * @desc Hide party followers while flying so they do not trail along behind.
 * @type boolean
 * @on Hide
 * @off Show
 * @default true
 *
 * @param allowEncounters
 * @text Random Encounters
 * @parent compatibilityHeading
 * @desc Count steps toward random encounters while flying. Off matches RPG Maker's airship.
 * @type boolean
 * @on Allowed
 * @off Suppressed
 * @default false
 *
 * @param blockInVehicle
 * @text Block In Vehicles
 * @parent compatibilityHeading
 * @desc Refuse to take off while the player is in a boat, ship or airship.
 * @type boolean
 * @on Block
 * @off Allow
 * @default true
 *
 * @param legacyApi
 * @text Legacy API Shim
 * @parent compatibilityHeading
 * @desc Keep Ship Physics 1.x script calls working. They warn once in the console.
 * @type boolean
 * @on Enabled
 * @off Disabled
 * @default true
 *
 * @param advancedHeading
 * @text ---- Advanced ----
 * @default
 *
 * @param maxSubstepDistance
 * @text Collision Step Size
 * @parent advancedHeading
 * @desc Longest distance in tiles checked in one collision step. Smaller is safer at speed and costs more.
 * @type number
 * @decimals 3
 * @min 0.05
 * @max 1
 * @default 0.25
 *
 * @param restThreshold
 * @text Rest Threshold
 * @parent advancedHeading
 * @desc Speeds below this count as stopped, so the flyer does not creep on floating point dust.
 * @type number
 * @decimals 5
 * @min 0
 * @max 0.01
 * @default 0.0005
 *
 * @param debugLogging
 * @text Debug Logging
 * @parent advancedHeading
 * @desc Log validation problems and state changes to the console. Turn off for a release build.
 * @type boolean
 * @on Enabled
 * @off Disabled
 * @default false
 *
 * @command takeOff
 * @text Take Off
 * @desc Start flying. Does nothing if already flying or if flight is not allowed here.
 *
 * @arg resultSwitch
 * @text Result Switch
 * @desc Optional switch set to ON if take off succeeded, OFF if it did not.
 * @type switch
 * @default 0
 *
 * @command land
 * @text Land
 * @desc Stop flying. Obeys the Blocked Landing setting if the tile below is impassable.
 *
 * @arg resultSwitch
 * @text Result Switch
 * @desc Optional switch set to ON if landing succeeded, OFF if it did not.
 * @type switch
 * @default 0
 *
 * @command toggleFlight
 * @text Toggle Flight
 * @desc Take off if landed, land if flying.
 *
 * @arg resultSwitch
 * @text Result Switch
 * @desc Optional switch set to ON if now flying, OFF if now landed.
 * @type switch
 * @default 0
 *
 * @command setFlightAllowed
 * @text Enable Or Disable Flight
 * @desc Allow or forbid flight on this map, regardless of its notetags. Lands the player when forbidding.
 *
 * @arg allowed
 * @text Allowed
 * @type boolean
 * @on Allow
 * @off Forbid
 * @default true
 *
 * @command setMode
 * @text Change Flight Mode
 * @desc Switch between momentum, directional and continuous flight.
 *
 * @arg mode
 * @text Mode
 * @type select
 * @option Momentum
 * @value momentum
 * @option Directional
 * @value directional
 * @option Continuous
 * @value continuous
 * @default momentum
 *
 * @arg scope
 * @text Scope
 * @desc How long the change lasts.
 * @type select
 * @option Temporary (until you leave the map)
 * @value temporary
 * @option This map (remembered in the save)
 * @value map
 * @option Everywhere (stored in the save)
 * @value save
 * @default temporary
 *
 * @command applyPreset
 * @text Change Flight Preset
 * @desc Apply a whole set of movement numbers at once.
 *
 * @arg preset
 * @text Preset
 * @type select
 * @option Ship Physics Legacy
 * @value shipPhysicsLegacy
 * @option Arcade Spacecraft
 * @value arcadeSpacecraft
 * @option Balanced Spacecraft
 * @value balancedSpacecraft
 * @option Newtonian Spacecraft
 * @value newtonianSpacecraft
 * @option Heavy Spacecraft
 * @value heavySpacecraft
 * @option Flying Character
 * @value flyingCharacter
 * @option Superhero
 * @value superhero
 * @option Aircraft
 * @value aircraft
 * @option Dragon
 * @value dragon
 * @default arcadeSpacecraft
 *
 * @arg scope
 * @text Scope
 * @type select
 * @option Temporary (until you leave the map)
 * @value temporary
 * @option This map (remembered in the save)
 * @value map
 * @option Everywhere (stored in the save)
 * @value save
 * @default temporary
 *
 * @command setMovement
 * @text Set Movement Values
 * @desc Change one or more movement numbers. Leave a field empty to leave that value alone.
 *
 * @arg maxSpeed
 * @text Max Speed
 * @desc Tiles per frame. Empty leaves it unchanged.
 * @type string
 * @default
 *
 * @arg minSpeed
 * @text Min Speed
 * @desc Tiles per frame, continuous mode. Empty leaves it unchanged.
 * @type string
 * @default
 *
 * @arg acceleration
 * @text Acceleration
 * @desc Tiles per frame per frame. Empty leaves it unchanged.
 * @type string
 * @default
 *
 * @arg deceleration
 * @text Deceleration
 * @desc Fraction of velocity per frame. Empty leaves it unchanged.
 * @type string
 * @default
 *
 * @arg turnSpeed
 * @text Turn Speed
 * @desc Degrees per frame. Empty leaves it unchanged.
 * @type string
 * @default
 *
 * @arg drag
 * @text Drag
 * @desc Fraction of velocity per frame. Empty leaves it unchanged.
 * @type string
 * @default
 *
 * @arg brakeStrength
 * @text Brake Strength
 * @desc Fraction of velocity per frame. Empty leaves it unchanged.
 * @type string
 * @default
 *
 * @arg scope
 * @text Scope
 * @type select
 * @option Temporary (until you leave the map)
 * @value temporary
 * @option This map (remembered in the save)
 * @value map
 * @option Everywhere (stored in the save)
 * @value save
 * @default temporary
 *
 * @command setHeading
 * @text Set Heading
 * @desc Point the flyer in a direction. 0 is up, and the angle runs clockwise.
 *
 * @arg degrees
 * @text Degrees
 * @type number
 * @decimals 1
 * @min -360
 * @max 360
 * @default 0
 *
 * @command stopMovement
 * @text Stop Movement
 * @desc Kill all velocity at once. In continuous mode the flyer resumes at minimum speed.
 *
 * @command setAltitude
 * @text Set Altitude
 * @desc Fly to an altitude in pixels. Smooth unless Immediate is on.
 *
 * @arg altitude
 * @text Altitude
 * @type number
 * @min 0
 * @max 512
 * @default 48
 *
 * @arg immediate
 * @text Immediate
 * @desc Snap straight there instead of climbing or descending.
 * @type boolean
 * @on Snap
 * @off Smooth
 * @default false
 *
 * @command changeAltitude
 * @text Ascend Or Descend
 * @desc Change altitude by an amount in pixels. Clamped to the ceiling and the ground.
 *
 * @arg delta
 * @text Change
 * @desc Positive climbs, negative descends.
 * @type number
 * @min -512
 * @max 512
 * @default 24
 *
 * @command setMaxAltitude
 * @text Set Max Altitude
 * @desc Change the ceiling, in pixels.
 *
 * @arg maxAltitude
 * @text Max Altitude
 * @type number
 * @min 0
 * @max 512
 * @default 96
 *
 * @arg scope
 * @text Scope
 * @type select
 * @option Temporary (until you leave the map)
 * @value temporary
 * @option This map (remembered in the save)
 * @value map
 * @option Everywhere (stored in the save)
 * @value save
 * @default temporary
 *
 * @command setFlightSprite
 * @text Set Flight Sprite
 * @desc Choose the sheet used while flying.
 *
 * @arg characterName
 * @text Character Sheet
 * @type file
 * @dir img/characters
 * @default
 *
 * @arg characterIndex
 * @text Character Index
 * @type number
 * @min 0
 * @max 7
 * @default 0
 *
 * @arg scope
 * @text Scope
 * @type select
 * @option Temporary (until you leave the map)
 * @value temporary
 * @option This map (remembered in the save)
 * @value map
 * @option Everywhere (stored in the save)
 * @value save
 * @default save
 *
 * @command setGroundSprite
 * @text Set Ground Sprite
 * @desc Choose the sheet restored on landing. Empty restores the pre-flight graphic.
 *
 * @arg characterName
 * @text Character Sheet
 * @type file
 * @dir img/characters
 * @default
 *
 * @arg characterIndex
 * @text Character Index
 * @type number
 * @min 0
 * @max 7
 * @default 0
 *
 * @arg scope
 * @text Scope
 * @type select
 * @option Temporary (until you leave the map)
 * @value temporary
 * @option This map (remembered in the save)
 * @value map
 * @option Everywhere (stored in the save)
 * @value save
 * @default save
 *
 * @command setSpriteBehavior
 * @text Set Sprite Behavior
 * @desc Change how the sprite is oriented while flying.
 *
 * @arg behavior
 * @text Behavior
 * @type select
 * @option Rotate to heading
 * @value rotate
 * @option Directional animation
 * @value directional
 * @option Fixed orientation
 * @value fixed
 * @default rotate
 *
 * @arg scope
 * @text Scope
 * @type select
 * @option Temporary (until you leave the map)
 * @value temporary
 * @option This map (remembered in the save)
 * @value map
 * @option Everywhere (stored in the save)
 * @value save
 * @default temporary
 *
 * @command setShadow
 * @text Enable Or Disable Shadow
 * @desc Turn the flight shadow on or off.
 *
 * @arg enabled
 * @text Enabled
 * @type boolean
 * @on Enabled
 * @off Disabled
 * @default true
 *
 * @arg scope
 * @text Scope
 * @type select
 * @option Temporary (until you leave the map)
 * @value temporary
 * @option This map (remembered in the save)
 * @value map
 * @option Everywhere (stored in the save)
 * @value save
 * @default temporary
 *
 * @command setCollision
 * @text Enable Or Disable Collisions
 * @desc Turn terrain collision on or off.
 *
 * @arg enabled
 * @text Enabled
 * @type boolean
 * @on Enabled
 * @off Disabled
 * @default true
 *
 * @arg scope
 * @text Scope
 * @type select
 * @option Temporary (until you leave the map)
 * @value temporary
 * @option This map (remembered in the save)
 * @value map
 * @option Everywhere (stored in the save)
 * @value save
 * @default temporary
 *
 * @command resetConfig
 * @text Reset Flight Settings
 * @desc Drop runtime overrides and go back to the Plugin Manager settings.
 *
 * @arg scope
 * @text Scope
 * @desc Which overrides to drop.
 * @type select
 * @option Temporary only
 * @value temporary
 * @option This map only
 * @value map
 * @option Save-wide only
 * @value save
 * @option All of them
 * @value all
 * @default all
 */

/*~struct~ObstacleHeight:
 * @param id
 * @text Region Or Terrain ID
 * @desc Region ID (1-255) or terrain tag (1-7), depending on Obstacle Source.
 * @type number
 * @min 1
 * @max 255
 * @default 1
 *
 * @param height
 * @text Height
 * @desc Altitude in pixels you must reach to pass over it.
 * @type number
 * @min 0
 * @max 512
 * @default 48
 */

(() => {
    "use strict";

    //=========================================================================
    // CONSTANTS AND DEFAULT CONFIGURATION
    //=========================================================================

    const PLUGIN_NAME = "FlightPhysics";
    const PLUGIN_VERSION = "2.1.1";

    /** Flight modes. A mode decides how movement works. */
    const Mode = Object.freeze({
        MOMENTUM: "momentum",
        DIRECTIONAL: "directional",
        CONTINUOUS: "continuous"
    });

    /** How the sprite is oriented while flying. */
    const SpriteBehavior = Object.freeze({
        ROTATE: "rotate",
        DIRECTIONAL: "directional",
        FIXED: "fixed"
    });

    /** What the brake key does in momentum mode. */
    const BrakeAction = Object.freeze({
        BRAKE: "brake",
        REVERSE: "reverse",
        NONE: "none"
    });

    /** Where altitude-aware obstacle heights are read from. */
    const ObstacleSource = Object.freeze({
        NONE: "none",
        REGION: "region",
        TERRAIN: "terrain"
    });

    /** What to do when the tile under a landing flyer is impassable. */
    const BlockedLanding = Object.freeze({
        BLOCK: "block",
        NEAREST: "nearest",
        FORCE: "force"
    });

    /** How long a runtime override lasts. */
    const Scope = Object.freeze({
        TEMPORARY: "temporary",
        MAP: "map",
        SAVE: "save",
        ALL: "all"
    });

    // Engine facts, named so the arithmetic below reads as intent rather than
    // as unexplained numbers.

    /** RPG Maker direction codes. */
    const Direction = Object.freeze({ DOWN: 2, LEFT: 4, RIGHT: 6, UP: 8 });

    /** The engine's own airship ceiling, used as our altitude reference. */
    const AIRSHIP_ALTITUDE_PIXELS = 48;

    /** Matches the z the engine gives its airship shadow, above the tilemap. */
    const SHADOW_Z = 6;

    /** Fully opaque, in the engine's 0-255 opacity scale. */
    const OPACITY_MAX = 255;

    /** Hard ceiling on collision substeps per frame, to bound worst-case cost. */
    const MAX_SUBSTEPS = 32;

    /** Conversion factor for headings. */
    const DEGREES_HALF_TURN = 180;

    const RADIANS_PER_DEGREE = Math.PI / DEGREES_HALF_TURN;
    const DEGREES_PER_RADIAN = DEGREES_HALF_TURN / Math.PI;

    /** 1/sqrt(2): the factor that stops diagonals being faster than cardinals. */
    const DIAGONAL_NORMALISER = Math.SQRT1_2;

    /**
     * Every configurable field, in one table. Parsing, validation, notetags,
     * Plugin Commands and the public API all read their rules from here, so a
     * limit is defined once and cannot drift between entry points.
     *
     * @typedef  {Object} FieldSpec
     * @property {"number"|"boolean"|"string"|"enum"} type
     * @property {*}        fallback  Value used when nothing valid is supplied.
     * @property {number}  [min]      Inclusive lower bound for numbers.
     * @property {number}  [max]      Inclusive upper bound for numbers.
     * @property {string[]}[values]   Permitted values for enums.
     * @property {boolean} [movement] True if a preset may set this field.
     */
    const FIELD_SPECS = Object.freeze({
        // --- movement: presets own these ---
        mode: {
            type: "enum",
            values: Object.values(Mode),
            fallback: Mode.MOMENTUM,
            movement: true
        },
        maxSpeed: { type: "number", min: 0.001, max: 2, fallback: 0.15, movement: true },
        minSpeed: { type: "number", min: 0, max: 2, fallback: 0, movement: true },
        acceleration: { type: "number", min: 0.00001, max: 1, fallback: 0.0035, movement: true },
        deceleration: { type: "number", min: 0, max: 1, fallback: 0.04, movement: true },
        drag: { type: "number", min: 0, max: 1, fallback: 0.01, movement: true },
        brakeStrength: { type: "number", min: 0, max: 1, fallback: 0.04, movement: true },
        reverseThrust: { type: "number", min: 0, max: 1, fallback: 0.0015, movement: true },
        turnSpeed: { type: "number", min: 0.1, max: 45, fallback: 3, movement: true },
        downAction: {
            type: "enum",
            values: Object.values(BrakeAction),
            fallback: BrakeAction.BRAKE,
            movement: true
        },
        useMomentum: { type: "boolean", fallback: true, movement: true },
        instantStop: { type: "boolean", fallback: false, movement: true },
        allowDiagonal: { type: "boolean", fallback: true, movement: true },

        // --- everything below always comes from the Plugin Manager ---
        flightMapTag: { type: "string", fallback: "flight" },
        autoActivate: { type: "boolean", fallback: true },
        legacySpaceTag: { type: "boolean", fallback: true },

        // Set by notetags and by the Enable Or Disable Flight command rather
        // than by a Plugin Manager parameter, but validated and scoped exactly
        // like every other field so there is only one override mechanism.
        flightAllowed: { type: "boolean", fallback: false },
        autoStart: { type: "boolean", fallback: false },

        altitudeEnabled: { type: "boolean", fallback: false },
        defaultAltitude: { type: "number", min: 0, max: 512, fallback: AIRSHIP_ALTITUDE_PIXELS },
        maxAltitude: { type: "number", min: 0, max: 512, fallback: 96 },
        altitudeSpeed: { type: "number", min: 0.1, max: 32, fallback: 1 },
        visualElevation: { type: "boolean", fallback: true },
        obstacleSource: {
            type: "enum",
            values: Object.values(ObstacleSource),
            fallback: ObstacleSource.NONE
        },

        collisionEnabled: { type: "boolean", fallback: true },
        bounce: { type: "number", min: 0, max: 1, fallback: 0.3 },
        emptyTilesPassable: { type: "boolean", fallback: true },
        blockedLanding: {
            type: "enum",
            values: Object.values(BlockedLanding),
            fallback: BlockedLanding.BLOCK
        },
        landingSearchRadius: { type: "number", min: 1, max: 20, fallback: 4 },

        cameraLag: { type: "number", min: 1, max: 60, fallback: 8 },

        spriteBehavior: {
            type: "enum",
            values: Object.values(SpriteBehavior),
            fallback: SpriteBehavior.ROTATE
        },
        spriteAngleOffset: { type: "number", min: -360, max: 360, fallback: 0 },
        autoSwapGraphic: { type: "boolean", fallback: false },
        flightCharacterName: { type: "string", fallback: "" },
        flightCharacterIndex: { type: "number", min: 0, max: 7, fallback: 0 },
        groundCharacterName: { type: "string", fallback: "" },
        groundCharacterIndex: { type: "number", min: 0, max: 7, fallback: 0 },

        shadowEnabled: { type: "boolean", fallback: false },
        shadowImage: { type: "string", fallback: "Shadow1" },
        shadowOpacity: { type: "number", min: 0, max: OPACITY_MAX, fallback: 160 },
        shadowScale: { type: "number", min: 0.1, max: 4, fallback: 1 },
        shadowScaleWithAltitude: { type: "boolean", fallback: true },

        enableFlightToggleKey: { type: "boolean", fallback: true },
        flightToggleKey: { type: "enum", values: Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ"), fallback: "F" },
        keyAccelerate: { type: "string", fallback: "up" },
        keyBrake: { type: "string", fallback: "down" },
        keyAscend: { type: "string", fallback: "pageup" },
        keyDescend: { type: "string", fallback: "pagedown" },

        hideFollowers: { type: "boolean", fallback: true },
        allowEncounters: { type: "boolean", fallback: false },
        blockInVehicle: { type: "boolean", fallback: true },
        legacyApi: { type: "boolean", fallback: true },

        maxSubstepDistance: { type: "number", min: 0.05, max: 1, fallback: 0.25 },
        restThreshold: { type: "number", min: 0, max: 0.01, fallback: 0.0005 },
        debugLogging: { type: "boolean", fallback: false }
    });

    const FIELD_NAMES = Object.keys(FIELD_SPECS);
    const MOVEMENT_FIELDS = FIELD_NAMES.filter(name => FIELD_SPECS[name].movement === true);
    const NON_MOVEMENT_FIELDS = FIELD_NAMES.filter(name => FIELD_SPECS[name].movement !== true);

    //=========================================================================
    // FLIGHT MODES AND PRESETS
    //=========================================================================

    /**
     * Presets carry movement values only. Camera, sprite, shadow, control and
     * compatibility settings are deliberately excluded, so picking a preset
     * can never change how a game looks or which keys it uses.
     *
     * These are hand-chosen starting points that fly stably within the
     * validated ranges. They are not claimed to be physically realistic or
     * balanced for any particular game; tune them to taste.
     */
    const PRESETS = Object.freeze({
        // The exact Ship Physics 1.x numbers, kept so upgrading projects can
        // reproduce their old feel in one click.
        shipPhysicsLegacy: {
            mode: Mode.MOMENTUM,
            maxSpeed: 0.15,
            acceleration: 0.0035,
            deceleration: 0.04,
            drag: 0.01,
            brakeStrength: 0.04,
            reverseThrust: 0.0015,
            turnSpeed: 3,
            downAction: BrakeAction.BRAKE
        },
        arcadeSpacecraft: {
            mode: Mode.MOMENTUM,
            maxSpeed: 0.18,
            acceleration: 0.006,
            deceleration: 0.08,
            drag: 0.03,
            brakeStrength: 0.08,
            turnSpeed: 4.5,
            downAction: BrakeAction.BRAKE
        },
        balancedSpacecraft: {
            mode: Mode.MOMENTUM,
            maxSpeed: 0.15,
            acceleration: 0.0035,
            deceleration: 0.05,
            drag: 0.012,
            brakeStrength: 0.05,
            turnSpeed: 3.5,
            downAction: BrakeAction.BRAKE
        },
        // Drag of exactly zero: nothing ever slows you down, so stopping means
        // turning around and burning. Reverse thrust replaces the brake,
        // because a brake would be the one thing undoing the whole point.
        newtonianSpacecraft: {
            mode: Mode.MOMENTUM,
            maxSpeed: 0.2,
            acceleration: 0.0025,
            deceleration: 0,
            drag: 0,
            brakeStrength: 0,
            reverseThrust: 0.0025,
            turnSpeed: 2.5,
            downAction: BrakeAction.REVERSE
        },
        heavySpacecraft: {
            mode: Mode.MOMENTUM,
            maxSpeed: 0.1,
            acceleration: 0.0015,
            deceleration: 0.02,
            drag: 0.006,
            brakeStrength: 0.02,
            turnSpeed: 1.5,
            downAction: BrakeAction.BRAKE
        },
        flyingCharacter: {
            mode: Mode.DIRECTIONAL,
            maxSpeed: 0.14,
            acceleration: 0.012,
            deceleration: 0.18,
            drag: 0.05,
            useMomentum: true,
            instantStop: false,
            allowDiagonal: true
        },
        superhero: {
            mode: Mode.DIRECTIONAL,
            maxSpeed: 0.22,
            acceleration: 0.008,
            deceleration: 0.1,
            drag: 0.03,
            useMomentum: true,
            instantStop: false,
            allowDiagonal: true
        },
        aircraft: {
            mode: Mode.CONTINUOUS,
            minSpeed: 0.05,
            maxSpeed: 0.18,
            acceleration: 0.003,
            deceleration: 0.004,
            drag: 0,
            turnSpeed: 2.5
        },
        dragon: {
            mode: Mode.CONTINUOUS,
            minSpeed: 0.03,
            maxSpeed: 0.13,
            acceleration: 0.0025,
            deceleration: 0.0035,
            drag: 0,
            turnSpeed: 3.5
        }
    });

    const PRESET_KEYS = Object.keys(PRESETS);

    //=========================================================================
    // CONFIGURATION PARSING AND VALIDATION
    //=========================================================================

    const rawParams = PluginManager.parameters(PLUGIN_NAME);

    let debugLogging = rawParams.debugLogging === "true";

    /**
     * Reports a configuration problem without ever throwing. A bad value in
     * the Plugin Manager or a map note should degrade to the default, not stop
     * the game.
     *
     * @param {string} message
     */
    const warn = message => {
        if (debugLogging) {
            console.warn(`[${PLUGIN_NAME}] ${message}`);
        }
    };

    const info = message => {
        if (debugLogging) {
            console.log(`[${PLUGIN_NAME}] ${message}`);
        }
    };

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

    /**
     * Coerces and validates one field against its spec.
     *
     * Accepts the raw strings the Plugin Manager and notetags both hand over,
     * as well as real numbers and booleans from the API.
     *
     * @param  {string} field
     * @param  {*}      value
     * @param  {string} source  Named in the warning, so a bad value is findable.
     * @return {{ok: boolean, value: *}}
     */
    const validateField = (field, value, source) => {
        if (!Object.prototype.hasOwnProperty.call(FIELD_SPECS, field)) {
            warn(`unknown setting "${field}" from ${source}, ignored`);
            return { ok: false, value: undefined };
        }
        const spec = FIELD_SPECS[field];
        if (value === undefined || value === null ||
            (value === "" && spec.type !== "string")) {
            return { ok: false, value: undefined };
        }

        if (spec.type === "number") {
            const parsed = typeof value === "number" ? value : Number(value);
            if (!Number.isFinite(parsed)) {
                warn(`"${field}" from ${source} is not a number ("${value}"), ignored`);
                return { ok: false, value: undefined };
            }
            const bounded = clamp(parsed, spec.min, spec.max);
            if (bounded !== parsed) {
                warn(
                    `"${field}" from ${source} was ${parsed}, clamped to ${bounded} ` +
                    `(allowed ${spec.min} to ${spec.max})`
                );
            }
            return { ok: true, value: bounded };
        }

        if (spec.type === "boolean") {
            if (typeof value === "boolean") {
                return { ok: true, value };
            }
            const text = String(value).toLowerCase();
            if (text === "true" || text === "on" || text === "1") {
                return { ok: true, value: true };
            }
            if (text === "false" || text === "off" || text === "0") {
                return { ok: true, value: false };
            }
            warn(`"${field}" from ${source} is not a boolean ("${value}"), ignored`);
            return { ok: false, value: undefined };
        }

        if (spec.type === "enum") {
            const text = field === "flightToggleKey"
                ? String(value).trim().toUpperCase()
                : String(value).trim();
            if (spec.values.includes(text)) {
                return { ok: true, value: text };
            }
            warn(
                `"${field}" from ${source} must be one of ${spec.values.join(", ")} ` +
                `but was "${value}", ignored`
            );
            return { ok: false, value: undefined };
        }

        return { ok: true, value: String(value) };
    };

    /**
     * Applies a partial set of field values onto a target config, validating
     * every one. Invalid entries are skipped and warned about.
     *
     * @param {Object} target
     * @param {Object} patch
     * @param {string} source
     * @param {string[]} [allowedFields] Restricts which fields may be applied.
     */
    const applyPatch = (target, patch, source, allowedFields) => {
        if (!patch || typeof patch !== "object") {
            return;
        }
        for (const field of Object.keys(patch)) {
            if (allowedFields !== undefined && !allowedFields.includes(field)) {
                continue;
            }
            const result = validateField(field, patch[field], source);
            if (result.ok) {
                target[field] = result.value;
            }
        }
    };

    /** Every field at its built-in default. */
    const buildDefaults = () => {
        const config = {};
        for (const field of FIELD_NAMES) {
            config[field] = FIELD_SPECS[field].fallback;
        }
        config.obstacleHeights = {};
        return config;
    };

    /**
     * Parses the Obstacle Heights struct array into a plain id-to-height map,
     * which is what the per-frame passability check wants.
     *
     * @param  {string} raw
     * @return {Object<number, number>}
     */
    const parseObstacleHeights = raw => {
        const heights = {};
        if (!raw) {
            return heights;
        }
        let entries;
        try {
            entries = JSON.parse(raw);
        } catch (error) {
            warn(`Obstacle Heights is not valid JSON, ignored (${error.message})`);
            return heights;
        }
        if (!Array.isArray(entries)) {
            warn("Obstacle Heights is not a list, ignored");
            return heights;
        }
        for (const entry of entries) {
            let parsed;
            try {
                parsed = typeof entry === "string" ? JSON.parse(entry) : entry;
            } catch (error) {
                warn(`an Obstacle Heights entry is malformed, ignored (${error.message})`);
                continue;
            }
            if (!parsed || typeof parsed !== "object" ||
                parsed.id == null || parsed.id === "" ||
                parsed.height == null || parsed.height === "") {
                warn("an Obstacle Heights entry is missing an id or height, ignored");
                continue;
            }
            const id = Number(parsed.id);
            const height = Number(parsed.height);
            if (!Number.isInteger(id) || id < 1 || id > 255 || !Number.isFinite(height)) {
                warn(`an Obstacle Heights entry has a non-numeric id or height, ignored`);
                continue;
            }
            heights[Math.round(id)] = clamp(height, 0, 512);
        }
        return heights;
    };

    /**
     * Plugin Manager parameter names that differ from their field name.
     *
     * The parameter is called flightMode because that is what reads well in a
     * list of a developer's plugins, while the field is called mode because
     * that is what reads well beside the other movement values. Translating
     * here keeps both, and keeps every other entry point on one set of names.
     */
    const PARAM_ALIASES = Object.freeze({
        flightMode: "mode"
    });

    /**
     * Parameters that exist in the Plugin Manager but are not config fields:
     * the category separators, and the two that are parsed on their own.
     */
    const isNonFieldParam = name =>
        name.endsWith("Heading") ||
        name === "flightPreset" ||
        name === "obstacleHeights";

    /**
     * The Plugin Manager values, validated once at load.
     *
     * Validated key by key rather than in one patch so that a complaint names
     * the parameter as the developer sees it in the Plugin Manager, not the
     * internal field it maps to.
     */
    const PARAM_CONFIG = (() => {
        const resolved = {};
        for (const key of Object.keys(rawParams)) {
            if (isNonFieldParam(key)) {
                continue;
            }
            const field = PARAM_ALIASES[key] === undefined ? key : PARAM_ALIASES[key];
            const result = validateField(
                field,
                rawParams[key],
                `the "${key}" plugin parameter`
            );
            if (result.ok) {
                resolved[field] = result.value;
            }
        }
        return resolved;
    })();

    const PARAM_OBSTACLE_HEIGHTS = parseObstacleHeights(rawParams.obstacleHeights);
    const PARAM_PRESET_KEY = (() => {
        const key = String(rawParams.flightPreset || "custom").trim();
        if (key === "custom" || PRESET_KEYS.includes(key)) {
            return key;
        }
        warn(`unknown preset "${key}" in the Plugin Manager, using Custom`);
        return "custom";
    })();

    debugLogging = PARAM_CONFIG.debugLogging === true;

    //=========================================================================
    // FLIGHT STATE AND SAVE MANAGEMENT
    //=========================================================================

    /** Overrides that last only until the player leaves the map. */
    let temporaryOverrides = {};

    /** Notetag values for the map currently loaded. */
    let mapOverrides = {};

    let cachedConfig = null;
    let configSystem = null;
    let configMapData = null;

    const invalidateConfig = () => {
        cachedConfig = null;
    };

    /**
     * Persistent override storage lives on $gameSystem so it travels with the
     * save file without needing its own save hooks.
     *
     * @return {{save: Object, maps: Object}}
     */
    const persistentStore = () => {
        if (!$gameSystem) {
            return { save: {}, maps: {} };
        }
        if (!$gameSystem._xoFlightPhysics) {
            $gameSystem._xoFlightPhysics = { save: {}, maps: {} };
        }
        const store = $gameSystem._xoFlightPhysics;
        if (!store.save) store.save = {};
        if (!store.maps) store.maps = {};
        return store;
    };

    const currentMapId = () => ($gameMap ? $gameMap.mapId() : 0);

    /**
     * Resolves the active configuration.
     *
     * Precedence, lowest to highest:
     *   defaults -> Plugin Manager preset -> Plugin Manager parameters
     *            -> map notetags -> save-scoped -> map-scoped -> temporary
     *
     * Broader scopes are applied first so that a narrower, more immediate
     * override always wins: a temporary command fired now beats a save-wide
     * value set an hour ago, which is what a developer expects.
     *
     * Presets chosen at runtime are not a separate layer. Applying one expands
     * it into ordinary overrides in the requested scope, so there is exactly
     * one precedence rule to understand rather than two interacting ones.
     *
     * The result is cached because this runs on paths that are called every
     * frame, and rebuilding it would allocate a fresh object 60 times a second.
     *
     * @return {Object} the live config; treat as read-only
     */
    const config = () => {
        if (configSystem !== $gameSystem) {
            configSystem = $gameSystem;
            temporaryOverrides = {};
            configMapData = null;
            invalidateConfig();
        }
        if (configMapData !== $dataMap) {
            configMapData = $dataMap;
            parseMapNotetags();
        }
        if (cachedConfig !== null) {
            return cachedConfig;
        }

        const resolved = buildDefaults();
        const store = persistentStore();

        if (PARAM_PRESET_KEY !== "custom") {
            applyPatch(
                resolved,
                PRESETS[PARAM_PRESET_KEY],
                `preset "${PARAM_PRESET_KEY}"`,
                MOVEMENT_FIELDS
            );
        }

        // Plugin Manager movement numbers are the Custom preset's values, so
        // they only apply when no preset has been chosen. Everything else is
        // always honoured, which keeps presets from touching looks or controls.
        applyPatch(resolved, PARAM_CONFIG, "the Plugin Manager", NON_MOVEMENT_FIELDS);
        if (PARAM_PRESET_KEY === "custom") {
            applyPatch(resolved, PARAM_CONFIG, "the Plugin Manager", MOVEMENT_FIELDS);
        }

        resolved.obstacleHeights = PARAM_OBSTACLE_HEIGHTS;

        applyPatch(resolved, mapOverrides, "a map notetag");
        applyPatch(resolved, store.save, "a save-wide override");
        applyPatch(resolved, store.maps[currentMapId()], "a map override");
        applyPatch(resolved, temporaryOverrides, "a temporary override");

        // A minimum above the maximum would make continuous flight impossible
        // to satisfy, so the minimum yields.
        if (resolved.minSpeed > resolved.maxSpeed) {
            warn(
                `minSpeed ${resolved.minSpeed} exceeds maxSpeed ${resolved.maxSpeed}, ` +
                `lowering minSpeed to match`
            );
            resolved.minSpeed = resolved.maxSpeed;
        }
        if (resolved.defaultAltitude > resolved.maxAltitude) {
            resolved.defaultAltitude = resolved.maxAltitude;
        }

        debugLogging = resolved.debugLogging === true;
        cachedConfig = resolved;
        return resolved;
    };

    /**
     * Stores an override in one of the three scopes and invalidates the cache.
     *
     * @param  {Object} patch
     * @param  {string} scope
     * @return {boolean} true if anything was accepted
     */
    const setOverrides = (patch, scope) => {
        config();
        const target = {};
        applyPatch(target, patch, `a ${scope} override`);
        const fields = Object.keys(target);
        if (fields.length === 0) {
            return false;
        }
        if (scope === Scope.SAVE) {
            Object.assign(persistentStore().save, target);
        } else if (scope === Scope.MAP) {
            const store = persistentStore();
            const mapId = currentMapId();
            if (!store.maps[mapId]) {
                store.maps[mapId] = {};
            }
            Object.assign(store.maps[mapId], target);
        } else {
            Object.assign(temporaryOverrides, target);
        }
        invalidateConfig();
        return true;
    };

    /**
     * Drops overrides in one scope, or in all of them.
     *
     * @param {string} scope
     */
    const clearOverrides = scope => {
        config();
        const store = persistentStore();
        const mapId = currentMapId();
        if (scope === Scope.TEMPORARY || scope === Scope.ALL) {
            temporaryOverrides = {};
        }
        if (scope === Scope.MAP || scope === Scope.ALL) {
            delete store.maps[mapId];
        }
        if (scope === Scope.SAVE || scope === Scope.ALL) {
            store.save = {};
        }
        invalidateConfig();
    };

    /**
     * The live flight state. Kept in a single object on Game_Player so that it
     * serialises with the save file automatically and can be recognised whole.
     *
     * @typedef  {Object} FlightState
     * @property {boolean} active
     * @property {number}  heading         Radians. 0 is up, increasing clockwise.
     * @property {number}  vx              Tiles per frame.
     * @property {number}  vy              Tiles per frame.
     * @property {number}  altitude        Pixels.
     * @property {number}  targetAltitude  Pixels.
     * @property {?string} groundName      Graphic to restore on landing.
     * @property {number}  groundIndex
     */
    const newFlightState = () => ({
        active: false,
        heading: 0,
        vx: 0,
        vy: 0,
        altitude: 0,
        targetAltitude: 0,
        groundName: null,
        groundIndex: 0
    });

    /**
     * Returns the player's flight state, creating it on first use.
     *
     * Created lazily as well as in initMembers so that a save made before this
     * plugin was installed loads cleanly, and so that a Ship Physics 1.x save
     * can be migrated the moment anything asks for the state.
     *
     * @this   {Game_Player}
     * @return {FlightState}
     */
    Game_Player.prototype.flightState = function() {
        if (!this._flight) {
            this._flight = newFlightState();
            this.migrateLegacyFlightState();
        }
        return this._flight;
    };

    /**
     * Reads Ship Physics 1.x save data into the new state, once.
     *
     * @this {Game_Player}
     */
    Game_Player.prototype.migrateLegacyFlightState = function() {
        if (this._shipAngle === undefined) {
            return;
        }
        const state = this._flight;
        state.heading = Number(this._shipAngle) || 0;
        state.vx = Number(this._shipVX) || 0;
        state.vy = Number(this._shipVY) || 0;
        info("migrated Ship Physics 1.x flight state from an older save");
        delete this._shipAngle;
        delete this._shipVX;
        delete this._shipVY;
    };

    const _Game_Player_initMembers = Game_Player.prototype.initMembers;
    Game_Player.prototype.initMembers = function() {
        _Game_Player_initMembers.call(this);
        this._flight = newFlightState();
    };

    //=========================================================================
    // INPUT HANDLING
    //=========================================================================

    /**
     * Reads the configured keys. Every method is a plain query with no state,
     * so a mode can ask only for the inputs it cares about.
     */
    const FlightInput = {
        /** @return {number} -1 to turn left, 1 to turn right, 0 for neither. */
        turn() {
            const left = Input.isPressed("left") ? 1 : 0;
            const right = Input.isPressed("right") ? 1 : 0;
            return right - left;
        },

        /** @return {boolean} */
        accelerating() {
            return Input.isPressed(config().keyAccelerate);
        },

        /** @return {boolean} */
        braking() {
            return Input.isPressed(config().keyBrake);
        },

        /** @return {number} -1 descending, 1 ascending, 0 for neither. */
        altitudeChange() {
            const settings = config();
            const up = Input.isPressed(settings.keyAscend) ? 1 : 0;
            const down = Input.isPressed(settings.keyDescend) ? 1 : 0;
            return up - down;
        },

        /**
         * Directional input as a unit-ish vector. Diagonals are normalised so
         * that flying north-east is not faster than flying north.
         *
         * Writes into a caller-supplied object rather than returning a new one,
         * because this runs every frame and the allocation would be pure waste.
         *
         * @param {{x: number, y: number}} out
         */
        readDirection(out) {
            const allowDiagonal = config().allowDiagonal;
            let x = 0;
            let y = 0;
            if (allowDiagonal) {
                if (Input.isPressed("left")) x -= 1;
                if (Input.isPressed("right")) x += 1;
                if (Input.isPressed("up")) y -= 1;
                if (Input.isPressed("down")) y += 1;
                if (x !== 0 && y !== 0) {
                    x *= DIAGONAL_NORMALISER;
                    y *= DIAGONAL_NORMALISER;
                }
            } else {
                // dir4 resolves opposing presses the same way walking does,
                // so four-way flight feels like the rest of the game.
                switch (Input.dir4) {
                    case Direction.LEFT: x = -1; break;
                    case Direction.RIGHT: x = 1; break;
                    case Direction.UP: y = -1; break;
                    case Direction.DOWN: y = 1; break;
                    default: break;
                }
            }
            out.x = x;
            out.y = y;
        }
    };

    //=========================================================================
    // FLIGHT MOVEMENT STRATEGIES
    //=========================================================================

    // Reused across frames so the per-frame path allocates nothing.
    const directionScratch = { x: 0, y: 0 };

    const speedOf = state => Math.sqrt(state.vx * state.vx + state.vy * state.vy);

    /**
     * Sheds a fraction of the current velocity. A factor of 0 is frictionless
     * and 1 is an instant stop.
     *
     * @param {FlightState} state
     * @param {number}      factor
     */
    const shedVelocity = (state, factor) => {
        const retained = Math.max(0, 1 - factor);
        state.vx *= retained;
        state.vy *= retained;
    };

    /**
     * Adds speed along a heading. Angle 0 points up the screen, and screen Y
     * grows downward, which is why the Y term is negated.
     *
     * @param {FlightState} state
     * @param {number}      heading Radians.
     * @param {number}      power   Tiles per frame per frame.
     */
    const accelerateAlong = (state, heading, power) => {
        state.vx += Math.sin(heading) * power;
        state.vy += -Math.cos(heading) * power;
    };

    /**
     * Enforces the speed limits and snaps near-zero velocities to a true stop,
     * so a flyer does not creep along forever on floating point dust.
     *
     * @param {FlightState} state
     * @param {Object}      cfg
     */
    const constrainSpeed = (state, cfg) => {
        const speed = speedOf(state);
        if (speed > cfg.maxSpeed) {
            const scale = cfg.maxSpeed / speed;
            state.vx *= scale;
            state.vy *= scale;
            return;
        }
        if (speed < cfg.restThreshold) {
            state.vx = 0;
            state.vy = 0;
        }
    };

    /** Keeps a heading in [0, 2*PI) so saved and reported values stay tidy. */
    const normaliseHeading = heading => {
        const full = Math.PI * 2;
        return ((heading % full) + full) % full;
    };

    /**
     * Momentum flight: rotate to aim, thrust to accelerate, coast on release.
     *
     * @param {FlightState} state
     * @param {Object}      cfg
     */
    const updateMomentumFlight = (state, cfg) => {
        const turn = FlightInput.turn();
        if (turn !== 0) {
            state.heading = normaliseHeading(
                state.heading + turn * cfg.turnSpeed * RADIANS_PER_DEGREE
            );
        }
        if (FlightInput.accelerating()) {
            accelerateAlong(state, state.heading, cfg.acceleration);
        }
        if (FlightInput.braking()) {
            if (cfg.downAction === BrakeAction.REVERSE) {
                accelerateAlong(state, state.heading, -cfg.reverseThrust);
            } else if (cfg.downAction === BrakeAction.BRAKE) {
                shedVelocity(state, cfg.brakeStrength);
            }
        }
        shedVelocity(state, cfg.drag);
        constrainSpeed(state, cfg);
    };

    /**
     * Directional flight: press a way and go that way, with no turning first.
     *
     * @param {FlightState} state
     * @param {Object}      cfg
     */
    const updateDirectionalFlight = (state, cfg) => {
        FlightInput.readDirection(directionScratch);
        const hasInput = directionScratch.x !== 0 || directionScratch.y !== 0;

        if (cfg.useMomentum) {
            if (hasInput) {
                state.vx += directionScratch.x * cfg.acceleration;
                state.vy += directionScratch.y * cfg.acceleration;
                shedVelocity(state, cfg.drag);
            } else if (cfg.instantStop) {
                state.vx = 0;
                state.vy = 0;
            } else {
                shedVelocity(state, cfg.deceleration);
            }
        } else {
            // No momentum: velocity is a direct function of what is held, so
            // the character starts and stops on the exact frame of the press.
            state.vx = directionScratch.x * cfg.maxSpeed;
            state.vy = directionScratch.y * cfg.maxSpeed;
        }

        constrainSpeed(state, cfg);

        // Heading follows the direction of travel so that the sprite, the API
        // and anything reading getHeading() all agree with what is on screen.
        if (speedOf(state) > cfg.restThreshold) {
            state.heading = normaliseHeading(Math.atan2(state.vx, -state.vy));
        }
    };

    /**
     * Continuous flight: always moving forward, steering with left and right.
     *
     * Velocity is rebuilt from the heading every frame rather than accumulated,
     * because "always travelling the way you are pointing" is the defining
     * behaviour and accumulating would let drift creep in sideways.
     *
     * @param {FlightState} state
     * @param {Object}      cfg
     */
    const updateContinuousFlight = (state, cfg) => {
        const turn = FlightInput.turn();
        if (turn !== 0) {
            state.heading = normaliseHeading(
                state.heading + turn * cfg.turnSpeed * RADIANS_PER_DEGREE
            );
        }

        let speed = speedOf(state);
        if (FlightInput.accelerating()) {
            speed += cfg.acceleration;
        } else if (FlightInput.braking()) {
            speed -= cfg.deceleration;
        }
        speed = clamp(speed, cfg.minSpeed, cfg.maxSpeed);
        if (speed < cfg.restThreshold) {
            speed = 0;
        }

        state.vx = Math.sin(state.heading) * speed;
        state.vy = -Math.cos(state.heading) * speed;
    };

    /** Mode name to update function. */
    const STRATEGIES = Object.freeze({
        [Mode.MOMENTUM]: updateMomentumFlight,
        [Mode.DIRECTIONAL]: updateDirectionalFlight,
        [Mode.CONTINUOUS]: updateContinuousFlight
    });

    //=========================================================================
    // COLLISION DETECTION
    //=========================================================================

    /**
     * The tile a fractional coordinate sits in.
     *
     * Rounding comes first and wrapping second, and the order matters. A flyer
     * at x 59.95 on a 60-wide looping map rounds to tile 60, which does not
     * exist; wrapping after the rounding turns that into tile 0. Wrapping
     * first would leave 59.95, which rounds to 60 all the same, so every tile
     * lookup at the seam would fail and the flyer could not cross it.
     *
     * @param  {number} x fractional tile coordinate
     * @return {number} a valid tile index
     */
    const tileXOf = x => $gameMap.roundX(Math.round(x));

    /** @see tileXOf */
    const tileYOf = y => $gameMap.roundY(Math.round(y));

    /**
     * True if nothing at all is painted on a tile.
     *
     * RPG Maker reports an unpainted tile as impassable, which would make a
     * blank space map completely solid. Checked layer by layer rather than via
     * layeredTiles() because that allocates an array, and this runs per frame.
     *
     * @param  {number} x
     * @param  {number} y
     * @return {boolean}
     */
    const isTileUnpainted = (x, y) => {
        for (let layer = 0; layer < 4; layer++) {
            if ($gameMap.tileId(x, y, layer) !== 0) {
                return false;
            }
        }
        return true;
    };

    /**
     * The altitude needed to clear whatever is on a tile, or 0 if nothing is
     * configured for it.
     *
     * @param  {number} x
     * @param  {number} y
     * @param  {Object} cfg
     * @return {number} pixels
     */
    const obstacleHeightAt = (x, y, cfg) => {
        if (cfg.obstacleSource === ObstacleSource.REGION) {
            const height = cfg.obstacleHeights[$gameMap.regionId(x, y)];
            return height === undefined ? 0 : height;
        }
        if (cfg.obstacleSource === ObstacleSource.TERRAIN) {
            const height = cfg.obstacleHeights[$gameMap.terrainTag(x, y)];
            return height === undefined ? 0 : height;
        }
        return 0;
    };

    // Test each directional passage flag separately.
    const hasOpenDirection = (x, y) =>
        $gameMap.isPassable(x, y, Direction.DOWN) ||
        $gameMap.isPassable(x, y, Direction.LEFT) ||
        $gameMap.isPassable(x, y, Direction.RIGHT) ||
        $gameMap.isPassable(x, y, Direction.UP);

    const isTileFlyable = (x, y, altitude, cfg) => {
        if (!$gameMap.isValid(x, y)) {
            return false;
        }
        if (cfg.altitudeEnabled && cfg.obstacleSource !== ObstacleSource.NONE) {
            const required = obstacleHeightAt(x, y, cfg);
            if (required > 0) {
                return altitude >= required;
            }
        }
        if (cfg.emptyTilesPassable && isTileUnpainted(x, y)) {
            return true;
        }
        // Directional passage has little meaning for something that can face
        // any way at all, so any open direction counts as open.
        return hasOpenDirection(x, y);
    };

    /**
     * Whether the flyer may move into the tile containing a fractional point.
     *
     * @this   {Game_Player}
     * @param  {number} x fractional tile coordinate
     * @param  {number} y fractional tile coordinate
     * @return {boolean}
     */
    Game_Player.prototype.canFlyInto = function(x, y) {
        if (this.isThrough() || this.isDebugThrough()) {
            return true;
        }
        const tileX = tileXOf(x);
        const tileY = tileYOf(y);
        // Staying in the tile already occupied is always allowed, so a flyer
        // that somehow ends up inside solid terrain can still move within it
        // and reach an open neighbour rather than being frozen in place.
        if (tileX === this._x && tileY === this._y) {
            return true;
        }
        return isTileFlyable(tileX, tileY, this.flightState().altitude, config());
    };

    /**
     * Advances one collision substep, resolving each axis separately so that
     * clipping a wall on one axis still lets the flyer slide along the other.
     *
     * @param {Game_Player} player
     * @param {FlightState} state
     * @param {Object}      cfg
     * @param {number}      dx
     * @param {number}      dy
     */
    const stepFlyer = (player, state, cfg, dx, dy) => {
        let nextX = player._realX + dx;
        let nextY = player._realY + dy;

        if ($gameMap.isLoopHorizontal()) {
            nextX = $gameMap.roundX(nextX);
        } else {
            const bounded = clamp(nextX, 0, $gameMap.width() - 1);
            if (bounded !== nextX) {
                state.vx *= -cfg.bounce;
            }
            nextX = bounded;
        }
        if ($gameMap.isLoopVertical()) {
            nextY = $gameMap.roundY(nextY);
        } else {
            const bounded = clamp(nextY, 0, $gameMap.height() - 1);
            if (bounded !== nextY) {
                state.vy *= -cfg.bounce;
            }
            nextY = bounded;
        }

        if (cfg.collisionEnabled) {
            if (!player.canFlyInto(nextX, player._realY)) {
                nextX = player._realX;
                state.vx *= -cfg.bounce;
            }
            if (!player.canFlyInto(nextX, nextY)) {
                nextY = player._realY;
                state.vy *= -cfg.bounce;
            }
        }

        player._realX = nextX;
        player._realY = nextY;
    };

    /**
     * Moves the flyer by its current velocity, in steps short enough that it
     * can never skip over a solid tile.
     *
     * Without this, a flyer configured above one tile per frame would pass
     * straight through walls. Velocity is re-read each step, so a bounce part
     * way through the frame is respected by the remaining steps.
     *
     * @param {Game_Player} player
     * @param {FlightState} state
     * @param {Object}      cfg
     */
    const moveFlyer = (player, state, cfg) => {
        const distance = speedOf(state);
        if (distance <= 0) {
            return;
        }
        const wanted = Math.ceil(distance / cfg.maxSubstepDistance);
        const steps = clamp(wanted, 1, MAX_SUBSTEPS);
        for (let step = 0; step < steps; step++) {
            stepFlyer(player, state, cfg, state.vx / steps, state.vy / steps);
        }
    };

    //=========================================================================
    // ALTITUDE AND OBSTACLE HANDLING
    //=========================================================================

    /**
     * Moves altitude toward its target, or directly under player control.
     *
     * Altitude is deliberately independent of horizontal speed: climbing costs
     * nothing and does not slow the flyer down. This is a height number with a
     * shadow and a passability rule, not a third axis of physics.
     *
     * @param {FlightState} state
     * @param {Object}      cfg
     * @param {boolean}     acceptInput
     */
    const updateAltitude = (state, cfg, acceptInput) => {
        if (!cfg.altitudeEnabled) {
            state.altitude = 0;
            state.targetAltitude = 0;
            return;
        }

        const ceiling = cfg.maxAltitude;
        const change = acceptInput ? FlightInput.altitudeChange() : 0;

        if (change !== 0) {
            state.altitude = clamp(
                state.altitude + change * cfg.altitudeSpeed,
                0,
                ceiling
            );
            // Holding a key takes manual control, so the glide target follows
            // the flyer instead of dragging it back where it was told to go.
            state.targetAltitude = state.altitude;
            return;
        }

        state.targetAltitude = clamp(state.targetAltitude, 0, ceiling);
        const gap = state.targetAltitude - state.altitude;
        if (gap === 0) {
            return;
        }
        if (Math.abs(gap) <= cfg.altitudeSpeed) {
            state.altitude = state.targetAltitude;
        } else {
            state.altitude += Math.sign(gap) * cfg.altitudeSpeed;
        }
    };

    //=========================================================================
    // CAMERA BEHAVIOR
    //=========================================================================

    /**
     * Eases the camera toward the flyer.
     *
     * @this  {Game_Player}
     * @param {Object} cfg
     */
    Game_Player.prototype.updateFlightScroll = function(cfg) {
        const targetX = this._realX - this.centerX();
        const targetY = this._realY - this.centerY();
        if (cfg.cameraLag <= 1) {
            $gameMap.setDisplayPos(targetX, targetY);
            return;
        }
        const currentX = $gameMap.displayX();
        const currentY = $gameMap.displayY();
        // deltaX/deltaY take the shorter way round on a looping map, so the
        // camera does not sweep the whole width when crossing the seam.
        const stepX = $gameMap.deltaX(targetX, currentX) / cfg.cameraLag;
        const stepY = $gameMap.deltaY(targetY, currentY) / cfg.cameraLag;
        $gameMap.setDisplayPos(currentX + stepX, currentY + stepY);
    };

    //=========================================================================
    // SPRITE AND SHADOW RENDERING
    //=========================================================================

    /** Converts an RPG Maker direction code into a heading in radians. */
    const directionToHeading = direction => {
        switch (direction) {
            case Direction.UP: return 0;
            case Direction.RIGHT: return Math.PI / 2;
            case Direction.DOWN: return Math.PI;
            case Direction.LEFT: return (Math.PI * 3) / 2;
            default: return 0;
        }
    };

    /** Converts a heading in radians into the nearest RPG Maker direction. */
    const headingToDirection = heading => {
        const degrees = normaliseHeading(heading) * DEGREES_PER_RADIAN;
        if (degrees >= 45 && degrees < 135) return Direction.RIGHT;
        if (degrees >= 135 && degrees < 225) return Direction.DOWN;
        if (degrees >= 225 && degrees < 315) return Direction.LEFT;
        return Direction.UP;
    };

    /**
     * Points the character sprite according to the configured behaviour.
     *
     * @this  {Game_Player}
     * @param {FlightState} state
     * @param {Object}      cfg
     */
    Game_Player.prototype.updateFlightFacing = function(state, cfg) {
        if (cfg.spriteBehavior === SpriteBehavior.ROTATE) {
            // The sprite is rotated by hand, so pin the character to its
            // up-facing frame and hold a single animation pattern.
            this._direction = Direction.UP;
            this._pattern = 1;
            return;
        }
        if (cfg.spriteBehavior === SpriteBehavior.DIRECTIONAL) {
            if (speedOf(state) > cfg.restThreshold) {
                this._direction = headingToDirection(state.heading);
            }
        }
        // FIXED leaves the direction exactly as it was.
    };

    /**
     * Lifts the player up the screen by its visual altitude.
     *
     * This mirrors how the engine's own airship elevates itself, which keeps
     * sprite sorting and anything else reading screenY() consistent.
     *
     * @this   {Game_Player}
     * @return {number}
     */
    const _Game_Player_screenY = Game_Player.prototype.screenY;
    Game_Player.prototype.screenY = function() {
        const base = _Game_Player_screenY.call(this);
        const state = this._flight;
        if (!state || !state.active || state.altitude === 0) {
            return base;
        }
        return config().visualElevation ? base - state.altitude : base;
    };

    const _Sprite_Character_updatePosition = Sprite_Character.prototype.updatePosition;
    Sprite_Character.prototype.updatePosition = function() {
        if (this._xoFlightTransform) {
            this.anchor.y = this._xoFlightAnchorY;
            this.rotation = this._xoFlightRotation;
            this._xoFlightTransform = false;
        }
        _Sprite_Character_updatePosition.call(this);

        const isFlyingPlayer =
            this._character === $gamePlayer &&
            $gamePlayer._flight &&
            $gamePlayer._flight.active;

        if (isFlyingPlayer && config().spriteBehavior === SpriteBehavior.ROTATE) {
            // Character sprites anchor at bottom centre, which would make the
            // flyer pivot around its feet. Re-anchor to the middle and lift it
            // by half its height so it stays visually where it was.
            this._xoFlightAnchorY = this.anchor.y;
            this._xoFlightRotation = this.rotation;
            this._xoFlightTransform = true;
            this.anchor.y = 0.5;
            this.y -= this.patternHeight() / 2;
            this.rotation =
                $gamePlayer._flight.heading +
                config().spriteAngleOffset * RADIANS_PER_DEGREE;
        }
    };

    Spriteset_Map.prototype.createFlightShadow = function() {
        this._xoFlightShadow = new Sprite();
        this._xoFlightShadow.anchor.x = 0.5;
        this._xoFlightShadow.anchor.y = 1;
        this._xoFlightShadow.z = SHADOW_Z;
        this._xoFlightShadow.visible = false;
        this._xoFlightShadowName = "";
        this._tilemap.addChild(this._xoFlightShadow);
    };

    Spriteset_Map.prototype.updateFlightShadow = function() {
        const shadow = this._xoFlightShadow;
        if (!shadow) {
            return;
        }
        const state = $gamePlayer ? $gamePlayer._flight : null;
        const cfg = config();
        const showing =
            !!state &&
            state.active &&
            cfg.shadowEnabled &&
            cfg.altitudeEnabled &&
            cfg.maxAltitude > 0 &&
            state.altitude > 0;

        shadow.visible = showing;
        if (!showing) {
            return;
        }

        if (this._xoFlightShadowName !== cfg.shadowImage) {
            this._xoFlightShadowName = cfg.shadowImage;
            shadow.bitmap = ImageManager.loadSystem(cfg.shadowImage);
        }

        const altitudeRatio = clamp(state.altitude / cfg.maxAltitude, 0, 1);
        shadow.x = $gamePlayer.screenX();
        // Undo visual elevation, if applied, to draw the shadow at ground level.
        shadow.y = $gamePlayer.screenY() + (cfg.visualElevation ? state.altitude : 0);
        shadow.opacity = Math.round(cfg.shadowOpacity * altitudeRatio);
        const shrink = cfg.shadowScaleWithAltitude ? 1 - altitudeRatio * 0.5 : 1;
        shadow.scale.x = cfg.shadowScale * shrink;
        shadow.scale.y = cfg.shadowScale * shrink;
    };

    const _Spriteset_Map_createLowerLayer = Spriteset_Map.prototype.createLowerLayer;
    Spriteset_Map.prototype.createLowerLayer = function() {
        _Spriteset_Map_createLowerLayer.call(this);
        this.createFlightShadow();
    };

    const _Spriteset_Map_update = Spriteset_Map.prototype.update;
    Spriteset_Map.prototype.update = function() {
        _Spriteset_Map_update.call(this);
        this.updateFlightShadow();
    };

    //=========================================================================
    // FLIGHT ACTIVATION AND TRANSITIONS
    //=========================================================================

    /** Map notetag name to config field. Value tags keep the flight prefix
     *  regardless of what the activation tag is renamed to, so that renaming
     *  one tag does not silently rename a dozen others. */
    const NOTETAG_FIELDS = Object.freeze({
        flightMode: "mode",
        flightMaxSpeed: "maxSpeed",
        flightMinSpeed: "minSpeed",
        flightAcceleration: "acceleration",
        flightDeceleration: "deceleration",
        flightDrag: "drag",
        flightTurnSpeed: "turnSpeed",
        flightBrakeStrength: "brakeStrength",
        flightReverseThrust: "reverseThrust",
        flightMaxAltitude: "maxAltitude",
        flightCollision: "collisionEnabled",
        flightCamera: "cameraLag",
        flightSprite: "spriteBehavior"
    });

    const flightTagName = () =>
        PARAM_CONFIG.flightMapTag || FIELD_SPECS.flightMapTag.fallback;

    /**
     * Reads this map's notes into the map override layer.
     *
     * Called from Game_Map.setup, which runs after the map data has loaded and
     * before the player is placed, so the result is ready for the first frame.
     */
    const parseMapNotetags = () => {
        mapOverrides = {};
        invalidateConfig();

        if (!$dataMap || !$dataMap.meta) {
            return;
        }
        const meta = $dataMap.meta;
        const tag = flightTagName();
        const legacyTagAllowed = PARAM_CONFIG.legacySpaceTag !== false;

        // <flight> allows flight and starts it. <flightAllowed> only allows it.
        if (meta[tag] || (legacyTagAllowed && meta.space)) {
            mapOverrides.flightAllowed = true;
            mapOverrides.autoStart = true;
        }
        if (meta.flightAllowed) {
            mapOverrides.flightAllowed = true;
            mapOverrides.autoStart = false;
        }

        if (typeof meta.flightPreset === "string") {
            const key = meta.flightPreset.trim();
            if (PRESET_KEYS.includes(key)) {
                applyPatch(
                    mapOverrides,
                    PRESETS[key],
                    `the <flightPreset:${key}> notetag`,
                    MOVEMENT_FIELDS
                );
            } else {
                warn(`unknown preset "${key}" in a map notetag, ignored`);
            }
        }

        for (const tagName of Object.keys(NOTETAG_FIELDS)) {
            if (meta[tagName] !== undefined && meta[tagName] !== true) {
                const field = NOTETAG_FIELDS[tagName];
                const result = validateField(
                    field,
                    meta[tagName],
                    `the <${tagName}> notetag`
                );
                if (result.ok) {
                    mapOverrides[field] = result.value;
                }
            }
        }

        if (meta.flightAltitude !== undefined && meta.flightAltitude !== true) {
            const result = validateField(
                "defaultAltitude",
                meta.flightAltitude,
                "the <flightAltitude> notetag"
            );
            if (result.ok) {
                mapOverrides.defaultAltitude = result.value;
                mapOverrides.altitudeEnabled = true;
            }
        }

        invalidateConfig();
    };

    const isFlightAllowed = () => config().flightAllowed === true;

    /** True if a tile can be stood on once flight ends. */
    const canStandAt = (x, y) => {
        if (!$gameMap.isValid(x, y)) {
            return false;
        }
        if (!hasOpenDirection(x, y)) {
            return false;
        }
        return !$gameMap
            .eventsXyNt(x, y)
            .some(event => event.isNormalPriority());
    };

    /**
     * Finds where a landing should put the player, honouring the Blocked
     * Landing policy.
     *
     * @param  {Object} cfg
     * @return {?{x: number, y: number}} null means refuse to land
     */
    const findLandingTile = cfg => {
        const originX = tileXOf($gamePlayer._realX);
        const originY = tileYOf($gamePlayer._realY);

        if (canStandAt(originX, originY)) {
            return { x: originX, y: originY };
        }
        if (cfg.blockedLanding === BlockedLanding.FORCE) {
            return { x: originX, y: originY };
        }
        if (cfg.blockedLanding === BlockedLanding.BLOCK) {
            return null;
        }

        // Nearest: expanding rings, so the first hit is the closest tile.
        for (let radius = 1; radius <= cfg.landingSearchRadius; radius++) {
            for (let offsetY = -radius; offsetY <= radius; offsetY++) {
                for (let offsetX = -radius; offsetX <= radius; offsetX++) {
                    const onRing =
                        Math.abs(offsetX) === radius || Math.abs(offsetY) === radius;
                    if (!onRing) {
                        continue;
                    }
                    const x = $gameMap.roundX(originX + offsetX);
                    const y = $gameMap.roundY(originY + offsetY);
                    if (canStandAt(x, y)) {
                        return { x, y };
                    }
                }
            }
        }
        return null;
    };

    /** Remembers the walking graphic so landing can put it back. */
    const rememberGroundGraphic = state => {
        if (state.groundName === null) {
            state.groundName = $gamePlayer.characterName();
            state.groundIndex = $gamePlayer.characterIndex();
        }
    };

    const applyFlightGraphic = (cfg, state) => {
        if (!cfg.autoSwapGraphic || !cfg.flightCharacterName) {
            return;
        }
        rememberGroundGraphic(state);
        $gamePlayer.setImage(cfg.flightCharacterName, cfg.flightCharacterIndex);
    };

    /**
     * Puts the ground graphic back.
     *
     * The configured ground sprite wins if one was set, otherwise the graphic
     * the player had before taking off.
     *
     * If nothing was remembered, no swap ever happened, so the graphic is left
     * exactly as it is. Calling refresh() here instead would pull the party
     * leader's sprite back and quietly undo a Change Graphic that an event had
     * applied during the flight. Actor data is never written to either way.
     */
    const restoreGroundGraphic = (cfg, state) => {
        if (cfg.groundCharacterName) {
            $gamePlayer.setImage(cfg.groundCharacterName, cfg.groundCharacterIndex);
        } else if (state.groundName !== null) {
            $gamePlayer.setImage(state.groundName, state.groundIndex);
        }
        state.groundName = null;
        state.groundIndex = 0;
    };

    /**
     * Starts flight.
     *
     * @return {boolean} true if flight actually started
     */
    const takeOff = () => {
        if (!$gamePlayer) {
            return false;
        }
        const state = $gamePlayer.flightState();
        if (state.active) {
            return false;
        }
        if (!isFlightAllowed()) {
            info("take off refused: flight is not allowed on this map");
            return false;
        }
        const cfg = config();
        if (cfg.blockInVehicle && $gamePlayer.isInVehicle()) {
            info("take off refused: the player is in a vehicle");
            return false;
        }

        state.active = true;
        state.vx = 0;
        state.vy = 0;
        state.heading = directionToHeading($gamePlayer.direction());
        state.altitude = 0;
        state.targetAltitude = cfg.altitudeEnabled ? cfg.defaultAltitude : 0;
        applyFlightGraphic(cfg, state);
        info(`took off in ${cfg.mode} mode`);
        return true;
    };

    /**
     * Ends flight, placing the player on a tile they can stand on.
     *
     * @return {boolean} true if the landing happened
     */
    const land = () => {
        if (!$gamePlayer) {
            return false;
        }
        const state = $gamePlayer.flightState();
        if (!state.active) {
            return false;
        }
        const cfg = config();
        const tile = findLandingTile(cfg);
        if (tile === null) {
            info("landing refused: nowhere to stand");
            return false;
        }

        state.active = false;
        state.vx = 0;
        state.vy = 0;
        state.altitude = 0;
        state.targetAltitude = 0;

        // Grid movement compares _realX against _x to decide whether the
        // player is mid-step. Leaving a fractional position behind would read
        // as "moving" forever and lock the player up, so snap both together.
        $gamePlayer.setPosition(tile.x, tile.y);
        $gamePlayer.straighten();
        restoreGroundGraphic(cfg, state);
        $gamePlayer.refreshBushDepth();
        $gamePlayer._followers.synchronize(tile.x, tile.y, $gamePlayer.direction());
        info("landed");
        return true;
    };

    const toggleFlight = () => {
        const state = $gamePlayer.flightState();
        if (state.active) {
            land();
        } else {
            takeOff();
        }
        return state.active;
    };

    /**
     * Reconciles flight permission after a transfer or permission command.
     */
    const reconcileFlightState = () => {
        if (!$gamePlayer) {
            return;
        }
        const state = $gamePlayer.flightState();
        const cfg = config();

        if (state.active && !isFlightAllowed()) {
            info("flight is not allowed here, landing the player");
            // Forced, because refusing would leave flight active on a map that
            // does not support it, which is the invalid state to avoid.
            const tile = findLandingTile(cfg) || {
                x: $gamePlayer.x,
                y: $gamePlayer.y
            };
            state.active = false;
            state.vx = 0;
            state.vy = 0;
            state.altitude = 0;
            state.targetAltitude = 0;
            $gamePlayer.setPosition(tile.x, tile.y);
            $gamePlayer.straighten();
            restoreGroundGraphic(cfg, state);
            return;
        }

        if (!state.active && isFlightAllowed() && cfg.autoStart && cfg.autoActivate) {
            takeOff();
        }
    };

    const _Game_Map_setup = Game_Map.prototype.setup;
    Game_Map.prototype.setup = function(mapId) {
        _Game_Map_setup.call(this, mapId);
        // Temporary overrides are scoped to one visit to one map.
        temporaryOverrides = {};
        configSystem = $gameSystem;
        configMapData = $dataMap;
        parseMapNotetags();
    };

    const _Game_Player_performTransfer = Game_Player.prototype.performTransfer;
    Game_Player.prototype.performTransfer = function() {
        const wasTransferring = this.isTransferring();
        _Game_Player_performTransfer.call(this);
        if (!wasTransferring) {
            return;
        }
        // Arriving somewhere new should not carry momentum in from the last map.
        const state = this.flightState();
        state.vx = 0;
        state.vy = 0;
        invalidateConfig();
        reconcileFlightState();
    };

    //=========================================================================
    // RPG MAKER MZ INTEGRATION
    //=========================================================================

    const isFlying = () =>
        !!($gamePlayer && $gamePlayer._flight && $gamePlayer._flight.active);

    /**
     * Reports real motion rather than comparing _realX against _x.
     *
     * Under free movement those two almost never match, so the stock check
     * would report "moving" forever and confuse everything that gates on it.
     */
    const _Game_Player_isMoving = Game_Player.prototype.isMoving;
    Game_Player.prototype.isMoving = function() {
        if (this._flight && this._flight.active && !this.isMoveRouteForcing()) {
            return speedOf(this._flight) > config().restThreshold;
        }
        return _Game_Player_isMoving.call(this);
    };

    /**
     * Keeps the integer tile position in step with the floating point one, so
     * events, region IDs and terrain tags all still see a sane location.
     *
     * @this  {Game_Player}
     * @param {Object} cfg
     */
    Game_Player.prototype.updateFlightTile = function(cfg) {
        const tileX = tileXOf(this._realX);
        const tileY = tileYOf(this._realY);
        const entered = tileX !== this._x || tileY !== this._y;
        this._x = tileX;
        this._y = tileY;
        if (!entered) {
            return;
        }
        this.refreshBushDepth();
        if ($gameMap.isEventRunning()) {
            return;
        }
        $gameParty.onPlayerWalk();
        this.checkEventTriggerHere([1, 2]);
        if ($gameMap.setupStartingEvent()) {
            return;
        }
        if (cfg.allowEncounters) {
            this.updateEncounterCount();
        }
    };

    /**
     * The flight update loop, used in place of the stock movement path.
     *
     * @this  {Game_Player}
     * @param {boolean} sceneActive
     */
    Game_Player.prototype.updateFlight = function(sceneActive) {
        const state = this.flightState();
        const cfg = config();

        // Touch-to-move has no meaning under flight control.
        $gameTemp.clearDestination();

        const acceptInput = sceneActive && this.canMove();
        if (acceptInput) {
            STRATEGIES[cfg.mode](state, cfg);
        } else if (cfg.mode === Mode.MOMENTUM || cfg.mode === Mode.DIRECTIONAL) {
            // Input is locked, by a message or an event. Keep drifting under
            // drag alone rather than stopping dead, which would read as a jolt.
            shedVelocity(state, cfg.drag);
            constrainSpeed(state, cfg);
        }

        updateAltitude(state, cfg, acceptInput);
        moveFlyer(this, state, cfg);
        this.updateFlightTile(cfg);
        this.updateFlightFacing(state, cfg);
        this.updateFlightScroll(cfg);
        this.updateAnimation();
        this._followers.update();

        if (sceneActive && !$gameMap.isEventRunning()) {
            this.triggerAction();
        }
    };

    // The shortcut is independent of Input.keyMapper: never replace an
    // existing engine or third-party mapping. Queue one press for the next
    // player update, and discard it if input becomes locked in the meantime.
    let pendingToggle = null;
    const warnedToggleKeys = new Set();

    const canUseToggleKey = player => {
        const scene = SceneManager._scene;
        return !!(player && $gameMap && scene instanceof Scene_Map &&
            scene.isActive() && !SceneManager.isSceneChanging() &&
            !$gameMap.isEventRunning() && !$gameMessage.isBusy() &&
            !player.isTransferring() && !player.isMoveRouteForcing() &&
            !player.isJumping() && player.canMove());
    };

    const toggleKeyAvailable = (key, keyCode) => {
        if (Input.keyMapper[key.charCodeAt(0)] || Input.keyMapper[keyCode]) {
            if (!warnedToggleKeys.has(key)) {
                warnedToggleKeys.add(key);
                console.warn(`[${PLUGIN_NAME}] Flight toggle key ${key} is already mapped; choose another letter.`);
            }
            return false;
        }
        return true;
    };

    const onFlightToggleKeyDown = event => {
        if (event.repeat || event.isComposing || event.ctrlKey || event.altKey ||
            event.metaKey || event.shiftKey || event.defaultPrevented) return;
        const target = event.target;
        if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
        if (!canUseToggleKey($gamePlayer)) return;
        const cfg = config();
        const key = String(event.key || "").toUpperCase();
        if (!cfg.enableFlightToggleKey || key !== cfg.flightToggleKey ||
            !toggleKeyAvailable(key, event.keyCode)) return;
        pendingToggle = { player: $gamePlayer, scene: SceneManager._scene, mapId: currentMapId(), key, keyCode: event.keyCode };
    };

    const consumeFlightToggle = (player, sceneActive) => {
        const press = pendingToggle;
        pendingToggle = null;
        if (!press || !sceneActive || press.player !== player ||
            press.scene !== SceneManager._scene || press.mapId !== currentMapId() ||
            !canUseToggleKey(player)) return;
        const cfg = config();
        if (cfg.enableFlightToggleKey && cfg.flightToggleKey === press.key &&
            toggleKeyAvailable(press.key, press.keyCode)) {
            toggleFlight();
        }
    };

    if (typeof document !== "undefined" && typeof window !== "undefined") {
        document.addEventListener("keydown", onFlightToggleKeyDown);
        window.addEventListener("blur", () => { pendingToggle = null; });
        document.addEventListener("visibilitychange", () => { pendingToggle = null; });
    }

    const _Game_Player_update = Game_Player.prototype.update;
    Game_Player.prototype.update = function(sceneActive) {
        consumeFlightToggle(this, sceneActive);
        if (!isFlying()) {
            _Game_Player_update.call(this, sceneActive);
            return;
        }
        // A forced move route has to drive the player itself, so hand control
        // back to the stock path for the duration. _realX converges on _x by
        // itself, so a fractional flight position sorts itself out.
        if (this.isMoveRouteForcing()) {
            this._flight.vx = 0;
            this._flight.vy = 0;
            _Game_Player_update.call(this, sceneActive);
            return;
        }
        this.updateFlight(sceneActive);
    };

    /**
     * Re-applies the flight graphic after a refresh.
     *
     * Game_Player.refresh() pulls the walking sprite from the party leader, so
     * anything that refreshes the player mid-flight, such as a party change,
     * would otherwise put the walking sprite back while still in the air.
     */
    const _Game_Player_refresh = Game_Player.prototype.refresh;
    Game_Player.prototype.refresh = function() {
        _Game_Player_refresh.call(this);
        if (!isFlying()) {
            return;
        }
        const cfg = config();
        if (cfg.autoSwapGraphic && cfg.flightCharacterName) {
            this.setImage(cfg.flightCharacterName, cfg.flightCharacterIndex);
        }
    };

    /**
     * Hides followers while flying.
     *
     * isVisible() is only consulted by refresh() when picking a sprite image,
     * so it is not a per-frame switch. Transparency is, and Game_Follower
     * rewrites it from the player every frame, so this has to run after the
     * original update rather than before it.
     */
    const _Game_Follower_update = Game_Follower.prototype.update;
    Game_Follower.prototype.update = function() {
        _Game_Follower_update.call(this);
        if (isFlying() && config().hideFollowers) {
            this.setTransparent(true);
        }
    };

    //=========================================================================
    // PUBLIC API
    //=========================================================================

    /** Fields a caller may read back from getConfig(). */
    const snapshotConfig = () => {
        const live = config();
        const copy = {};
        for (const field of FIELD_NAMES) {
            copy[field] = live[field];
        }
        copy.obstacleHeights = Object.freeze({ ...live.obstacleHeights });
        return Object.freeze(copy);
    };

    const normaliseScope = scope => {
        const text = String(scope || Scope.TEMPORARY).toLowerCase();
        if (text === Scope.MAP || text === Scope.SAVE || text === Scope.ALL) {
            return text;
        }
        return Scope.TEMPORARY;
    };

    /**
     * The public interface. Plugin Commands call straight into these, so there
     * is one implementation of every behaviour rather than two.
     *
     * @namespace XO.FlightPhysics
     */
    XO.FlightPhysics = {
        /** @type {string} */
        version: PLUGIN_VERSION,

        /** @return {boolean} */
        isFlying: () => isFlying(),

        /** @return {boolean} */
        isFlightAllowed: () => isFlightAllowed(),

        /** @return {boolean} true if flight started */
        takeOff: () => takeOff(),

        /** @return {boolean} true if the landing happened */
        land: () => land(),

        /** @return {boolean} the new flight state */
        toggle: () => toggleFlight(),

        /** @return {string} one of momentum, directional, continuous */
        getMode: () => config().mode,

        /**
         * @param  {string} mode
         * @param  {string} [scope]
         * @return {boolean} true if the mode was recognised
         */
        setMode: (mode, scope) =>
            setOverrides({ mode }, normaliseScope(scope)),

        /**
         * @param  {string} key
         * @param  {string} [scope]
         * @return {boolean} true if the preset exists
         */
        applyPreset: (key, scope) => {
            const name = String(key || "").trim();
            if (!PRESET_KEYS.includes(name)) {
                warn(`applyPreset: unknown preset "${key}"`);
                return false;
            }
            return setOverrides(PRESETS[name], normaliseScope(scope));
        },

        /** @return {string[]} */
        getPresetNames: () => PRESET_KEYS.slice(),

        /** @return {Object} a frozen snapshot; use setConfig to change things */
        getConfig: () => snapshotConfig(),

        /**
         * @param  {Object} patch
         * @param  {string} [scope]
         * @return {boolean} true if anything was accepted
         */
        setConfig: (patch, scope) => setOverrides(patch, normaliseScope(scope)),

        /** @param {string} [scope] */
        resetConfig: scope => {
            clearOverrides(normaliseScope(scope === undefined ? Scope.ALL : scope));
        },

        /** @return {{x: number, y: number}} tiles per frame */
        getVelocity: () => {
            const state = $gamePlayer.flightState();
            return { x: state.vx, y: state.vy };
        },

        /** @return {number} tiles per frame */
        getSpeed: () => speedOf($gamePlayer.flightState()),

        /** @return {number} degrees, 0 is up, increasing clockwise */
        getHeading: () =>
            normaliseHeading($gamePlayer.flightState().heading) * DEGREES_PER_RADIAN,

        /** @param {number} degrees */
        setHeading: degrees => {
            const value = Number(degrees);
            if (!Number.isFinite(value)) {
                warn(`setHeading: "${degrees}" is not a number`);
                return false;
            }
            const state = $gamePlayer.flightState();
            state.heading = normaliseHeading(value * RADIANS_PER_DEGREE);
            if (config().mode === Mode.CONTINUOUS) {
                // Continuous flight travels along its heading, so realign now
                // rather than waiting a frame and drifting sideways.
                const speed = speedOf(state);
                state.vx = Math.sin(state.heading) * speed;
                state.vy = -Math.cos(state.heading) * speed;
            }
            return true;
        },

        /** @return {number} pixels */
        getAltitude: () => $gamePlayer.flightState().altitude,

        /**
         * @param  {number}  pixels
         * @param  {boolean} [immediate] Snap instead of gliding.
         * @return {boolean}
         */
        setAltitude: (pixels, immediate) => {
            const value = Number(pixels);
            if (!Number.isFinite(value)) {
                warn(`setAltitude: "${pixels}" is not a number`);
                return false;
            }
            const cfg = config();
            const state = $gamePlayer.flightState();
            const bounded = clamp(value, 0, cfg.maxAltitude);
            state.targetAltitude = bounded;
            if (immediate === true) {
                state.altitude = bounded;
            }
            return true;
        },

        /** Kills all velocity. */
        stop: () => {
            const state = $gamePlayer.flightState();
            state.vx = 0;
            state.vy = 0;
        }
    };

    //=========================================================================
    // PLUGIN COMMANDS
    //=========================================================================

    const setResultSwitch = (args, value) => {
        const switchId = Number(args.resultSwitch);
        if (Number.isFinite(switchId) && switchId > 0) {
            $gameSwitches.setValue(switchId, value);
        }
    };

    const asBoolean = value => String(value) === "true";

    PluginManager.registerCommand(PLUGIN_NAME, "takeOff", args => {
        setResultSwitch(args, XO.FlightPhysics.takeOff());
    });

    PluginManager.registerCommand(PLUGIN_NAME, "land", args => {
        setResultSwitch(args, XO.FlightPhysics.land());
    });

    PluginManager.registerCommand(PLUGIN_NAME, "toggleFlight", args => {
        setResultSwitch(args, XO.FlightPhysics.toggle());
    });

    PluginManager.registerCommand(PLUGIN_NAME, "setFlightAllowed", args => {
        const allowed = asBoolean(args.allowed);
        setOverrides({ flightAllowed: allowed }, Scope.MAP);
        if (!allowed && isFlying()) {
            reconcileFlightState();
        }
    });

    PluginManager.registerCommand(PLUGIN_NAME, "setMode", args => {
        XO.FlightPhysics.setMode(args.mode, args.scope);
    });

    PluginManager.registerCommand(PLUGIN_NAME, "applyPreset", args => {
        XO.FlightPhysics.applyPreset(args.preset, args.scope);
    });

    PluginManager.registerCommand(PLUGIN_NAME, "setMovement", args => {
        const patch = {};
        for (const field of [
            "maxSpeed",
            "minSpeed",
            "acceleration",
            "deceleration",
            "turnSpeed",
            "drag",
            "brakeStrength"
        ]) {
            const raw = args[field];
            if (raw !== undefined && String(raw).trim() !== "") {
                patch[field] = raw;
            }
        }
        if (Object.keys(patch).length === 0) {
            return;
        }
        XO.FlightPhysics.setConfig(patch, args.scope);
    });

    PluginManager.registerCommand(PLUGIN_NAME, "setHeading", args => {
        XO.FlightPhysics.setHeading(args.degrees);
    });

    PluginManager.registerCommand(PLUGIN_NAME, "stopMovement", () => {
        XO.FlightPhysics.stop();
    });

    PluginManager.registerCommand(PLUGIN_NAME, "setAltitude", args => {
        XO.FlightPhysics.setAltitude(args.altitude, asBoolean(args.immediate));
    });

    PluginManager.registerCommand(PLUGIN_NAME, "changeAltitude", args => {
        const delta = Number(args.delta);
        if (!Number.isFinite(delta)) {
            warn(`Ascend Or Descend: "${args.delta}" is not a number`);
            return;
        }
        XO.FlightPhysics.setAltitude(
            $gamePlayer.flightState().targetAltitude + delta
        );
    });

    PluginManager.registerCommand(PLUGIN_NAME, "setMaxAltitude", args => {
        XO.FlightPhysics.setConfig(
            { maxAltitude: args.maxAltitude, altitudeEnabled: true },
            args.scope
        );
    });

    PluginManager.registerCommand(PLUGIN_NAME, "setFlightSprite", args => {
        XO.FlightPhysics.setConfig(
            {
                flightCharacterName: args.characterName,
                flightCharacterIndex: args.characterIndex,
                autoSwapGraphic: true
            },
            args.scope
        );
        if (isFlying()) {
            applyFlightGraphic(config(), $gamePlayer.flightState());
        }
    });

    PluginManager.registerCommand(PLUGIN_NAME, "setGroundSprite", args => {
        XO.FlightPhysics.setConfig(
            {
                groundCharacterName: args.characterName,
                groundCharacterIndex: args.characterIndex
            },
            args.scope
        );
    });

    PluginManager.registerCommand(PLUGIN_NAME, "setSpriteBehavior", args => {
        XO.FlightPhysics.setConfig({ spriteBehavior: args.behavior }, args.scope);
    });

    PluginManager.registerCommand(PLUGIN_NAME, "setShadow", args => {
        XO.FlightPhysics.setConfig(
            { shadowEnabled: asBoolean(args.enabled) },
            args.scope
        );
    });

    PluginManager.registerCommand(PLUGIN_NAME, "setCollision", args => {
        XO.FlightPhysics.setConfig(
            { collisionEnabled: asBoolean(args.enabled) },
            args.scope
        );
    });

    PluginManager.registerCommand(PLUGIN_NAME, "resetConfig", args => {
        XO.FlightPhysics.resetConfig(args.scope);
    });

    //=========================================================================
    // LEGACY SHIM
    //=========================================================================

    // Ship Physics 1.x script calls, kept working for projects upgrading from
    // it. Each warns once, so a developer finds out without a flooded console.
    if (PARAM_CONFIG.legacyApi !== false) {
        const warned = {};
        const warnOnce = (oldName, newName) => {
            if (warned[oldName]) {
                return;
            }
            warned[oldName] = true;
            console.warn(
                `[${PLUGIN_NAME}] ${oldName} is from Ship Physics 1.x. ` +
                `Use ${newName} instead.`
            );
        };

        XO.ShipPhysics = XO.ShipPhysics || {};
        XO.ShipPhysics.isSpaceMap = () => {
            warnOnce("XO.ShipPhysics.isSpaceMap()", "XO.FlightPhysics.isFlightAllowed()");
            return isFlightAllowed();
        };
        XO.ShipPhysics.isSpacePassable = (x, y) => {
            warnOnce("XO.ShipPhysics.isSpacePassable()", "no public replacement");
            return isTileFlyable(x, y, 0, config());
        };

        Game_Player.prototype.shipAngle = function() {
            warnOnce("$gamePlayer.shipAngle()", "XO.FlightPhysics.getHeading()");
            return this.flightState().heading;
        };
        Game_Player.prototype.shipSpeed = function() {
            warnOnce("$gamePlayer.shipSpeed()", "XO.FlightPhysics.getSpeed()");
            return speedOf(this.flightState());
        };
        Game_Player.prototype.isShipMoving = function() {
            warnOnce("$gamePlayer.isShipMoving()", "$gamePlayer.isMoving()");
            return speedOf(this.flightState()) > config().restThreshold;
        };
    }
})();
