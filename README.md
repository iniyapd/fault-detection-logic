# Fault Detection Logic

# Build an Interactive 3D Deep-Sea Habitat Fault Simulation

Build a complete, functional, browser-based simulation titled **Digital Logic-Based Fault Management System for Deep-Sea Research Habitats**.

This is a university engineering project demonstration, NOT a commercial website or customer-facing dashboard. The entire experience should look and behave like a simple, polished 2D/3D game-style habitat map whose lights, doors and power visibly react to fault inputs.

Prioritise a working simulation, clear visuals, and a cohesive map. Do not add features that are not requested.

## 1. Technology and implementation

Use React, TypeScript, Three.js and React Three Fiber if supported by the project environment. Use procedural geometry and local application logic. Do not require a backend, login, database, API key or paid external service.

The result must be a real interactive scene, not a screenshot, flat illustration, or static image pretending to be 3D.

Keep the implementation manageable. Use simple geometry for rooms, walls, floor panels, equipment, doors, LEDs and lights. Avoid unnecessary complexity and external assets.

## 2. Overall screen layout

Create a fixed, non-scrolling application view that fits the entire habitat on screen.

- The habitat map occupies most of the left and centre of the screen.
- A narrow panel on the right contains exactly five fault toggle switches.
- Above the map, display large red emergency warning text when applicable.
- The entire habitat must remain visible without page scrolling.
- Use a fixed, elevated top-down orthographic camera. Do not add camera controls, first-person movement or automatic camera animation.

The habitat must be the main visual focus. Do not create a conventional website landing page, navbar, sidebar navigation, analytics dashboard, cards, charts, statistics panels, marketing copy or decorative UI.

The only controls needed are the five fault toggles and a small RESET ALL button.

## 3. Visual style and habitat floor

Use the attached game-map screenshot as a visual reference for the floor, wall edges, corridors and door style. Reproduce its general visual language in a simpler, original design. Do not reproduce the characters, HUD, text or game-specific assets.

The habitat should resemble one large rectangular, industrial submarine interior viewed from above.

IMPORTANT FLOOR REQUIREMENTS:
- The floor must look like the base of a physical habitat, not a white page.
- Use a muted blue-grey or slate-grey metal floor with a clearly visible square grid of floor panels.
- Add subtle panel seams, a few darker structural strips, and layered steel-blue borders along the exterior walls and corridors.
- Use thick, solid-looking walls with visible edges and corners.
- Give corridors the same industrial tiled floor and layered borders.
- Use simple metallic details to suggest a functional underwater research facility.
- Keep the floor pattern visible underneath and around the rooms, similar to the attached reference.
- Do not use a plain white background, white-sheet appearance, or floating coloured rectangles.
- Do not add an ocean, seabed, rocks, fish, water scenery, bubbles surrounding the habitat, or exterior underwater landscape.

Use bright, readable compartment colours and restrained cyan/green normal status lights. Reserve red, amber and blue for emergency indicators.

The result should feel like a clean, simplified game environment rather than a photorealistic architectural rendering.

## 4. Habitat structure

Build one connected rectangular habitat with exactly eight enclosed or partially enclosed compartments and connecting corridors.

Arrange the rooms in a compact, readable floor plan. Use consistent room dimensions, thick walls, visible entrances, and corridors connecting the rooms. Make the structure look like a coherent submarine interior rather than eight disconnected boxes.

Include these eight compartments:

1. CONTROL ROOM — central monitoring equipment.
2. LABORATORY — research benches and simple equipment.
3. MEDICAL BAY — bed and medical cabinet.
4. LIVING QUARTERS — beds and lockers.
5. POWER ROOM — generator or power equipment.
6. ENGINEERING ROOM — machinery and pipes.
7. LIFE SUPPORT — oxygen tanks or life-support equipment.
8. STORAGE — crates and supply containers.

Create recognizable but simple interior objects using basic 3D shapes. Room labels must remain readable from the fixed top-down camera.

Add corridors with visible floor tiles and metal borders. Place descending metal isolation shutters at selected room entrances or corridor connections. The shutters must be actual 3D objects whose positions change when isolation activates.

Do not add extra rooms, levels or unnecessary structures.

## 5. Fault controls

Create exactly five labelled toggle switches on the right:

- FIRE
- PRESSURE LOSS
- OXYGEN DEPLETION
- POWER FAILURE
- WATER LEAKAGE

Each switch must visibly indicate ON or OFF. Clicking it must immediately update the application state and habitat.

Show no extra user controls other than RESET ALL.

## 6. Fault logic

Use straightforward JavaScript conditional logic and derived output values. Do not implement a finite-state machine, priority encoder, fault-priority hierarchy or complicated state architecture.

There are five binary inputs, resulting in 32 possible combinations, including the no-fault condition. Every combination must be supported.

Use the following output rules.

### No active faults

- Normal room lights are on.
- Status LEDs are green or cyan.
- All isolation shutters are open.
- Backup power is on standby.
- General alarm is off.
- No emergency banner is displayed.

### FIRE active

- Red LEDs flash in the POWER ROOM.
- Add visible red warning lights in the adjacent corridor.
- Close the POWER ROOM isolation shutter.
- Display: FIRE DETECTED.

### PRESSURE LOSS active

- Amber and red pressure-warning LEDs illuminate in the ENGINEERING ROOM.
- Close the ENGINEERING ROOM isolation shutter.
- Display: PRESSURE LOSS DETECTED.

### OXYGEN DEPLETION active

- Amber oxygen-warning LEDs illuminate in LIFE SUPPORT and LIVING QUARTERS.
- Close the LIFE SUPPORT isolation shutter.
- Display: OXYGEN LEVEL CRITICAL.

### POWER FAILURE active

- Switch off normal room lighting throughout the habitat.
- Activate backup power.
- Turn on visible emergency lighting so the map and compartments remain readable.
- Display: BACKUP POWER ACTIVATED.

### WATER LEAKAGE active

- Display blue leak-warning LEDs in the LABORATORY.
- Add a simple visible leak indicator or small animated water patch on the laboratory floor.
- Close the LABORATORY isolation shutter.
- Display: WATER LEAK DETECTED.

### Combined faults

When two or more faults are active:

- Combine all applicable individual fault effects.
- Activate the general alarm and red emergency warning lights.
- Activate backup power for the emergency response.
- Close the shutters required to isolate every affected compartment.
- Keep individual fault indicators visible for all active faults.
- If POWER FAILURE is active, normal lights remain off and emergency lights remain on.
- If WATER LEAKAGE is active, retain the leak effect.
- If FIRE is active, retain red fire-warning lights.
- If PRESSURE LOSS is active, retain pressure-warning lights.
- If OXYGEN DEPLETION is active, retain oxygen-warning lights.

Multiple faults must not erase or override each other's individual visual effects.

Treat each fault as having its own deterministic set of outputs. Combine the resulting lights, power requirements and isolation requirements. Activate the general alarm whenever at least two faults are active.

### Compartment isolation rules

Each fault has a primary affected compartment:
- Fire → Power Room.
- Pressure Loss → Engineering Room.
- Oxygen Depletion → Life Support.
- Power Failure → Power Room and habitat emergency lighting.
- Water Leakage → Laboratory.

When a compartment is affected, close its isolation shutter. If multiple affected compartments share a corridor, close the necessary corridor shutters to isolate them. Avoid closing unrelated room entrances unnecessarily.

If Power Failure is active, backup power must activate regardless of the other faults.

## 7. Animated isolation shutters

Use descending metal shutters that slide vertically down into their closed positions when isolation activates and retract upward when isolation is no longer needed.

The animation should be smooth, simple and clearly visible from the fixed top-down camera. Use metallic blue-grey panels with visible borders.

A shutter must remain closed while any currently active fault requires that isolation. When the user switches off one fault, recalculate the full set of active faults before reopening any shutters.

## 8. Room lighting and LEDs

Implement actual Three.js light objects where practical, supplemented by clearly visible emissive LED objects.

- Red LEDs: fire and general emergency.
- Amber LEDs: pressure and oxygen warnings.
- Blue LEDs: water leakage.
- Green/cyan LEDs: normal operating condition.
- Emergency lighting: remains visible during power failure.

Lights should pulse or blink at a controlled rate during emergencies. The entire room should not simply turn into a solid red rectangle; individual lights must be visible inside the compartments.

Room lighting must respond immediately to fault changes. Ensure that the floor, walls, labels and equipment remain visible in all conditions, especially during power failure.

## 9. Warning banner

Place a large, highly visible warning-text area directly above the habitat map.

Use bold red text with a restrained blinking or pulsing animation. Do not display warnings when no faults are active.

Display the following messages according to the active conditions:

- FIRE DETECTED
- PRESSURE LOSS DETECTED
- OXYGEN LEVEL CRITICAL
- BACKUP POWER ACTIVATED
- WATER LEAK DETECTED
- GENERAL EMERGENCY ALARM
- COMPARTMENT ISOLATION ACTIVE

Cycle through applicable messages at a readable pace when several are active. Do not show every message simultaneously or let the text overlap the habitat.

The map itself must also communicate the active faults, so the user does not need to read the banner to understand what is happening.

## 10. Recovery and reset

Recalculate all outputs whenever any fault switch changes.

When a fault is switched OFF:
- Remove its fault-specific warning indicators.
- Stop its fault-specific light animations.
- Remove its leak effect if Water Leakage is no longer active.
- Reopen a shutter only when no remaining active fault requires it.
- Restore normal lighting when Power Failure is no longer active, subject to any remaining emergency lighting requirements.
- Keep effects associated with other active faults.

RESET ALL must turn off every fault, restore normal room lighting, return all shutters to their open positions, turn off the general alarm, stop emergency animations and restore backup power to standby.

## 11. Code quality and verification

Keep the five fault inputs as a single source of truth. Calculate the combined outputs from those inputs, then use the calculated outputs to control both the 3D scene and the warning banner.

Do not maintain separate, contradictory logic for the UI and the habitat.

Test:
- No faults.
- Each of the five faults individually.
- Fire + Pressure Loss.
- Power Failure + Water Leakage.
- Fire + Power Failure + Oxygen Depletion.
- All five faults active.
- Switching faults off in different orders.
- RESET ALL from an emergency condition.

Ensure the app starts without compilation errors, the five switches work, the map fits on screen, the shutters animate, the LEDs change, and every combination behaves deterministically.

The final result should be a simple but visually engaging, interactive top-down habitat simulation with an industrial tiled floor and visibly responsive compartments. Do not sacrifice the working simulation to add unnecessary features.

This is a conceptual academic demonstration, not a validated real-world life-support or safety system.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://fault-detection-logic.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d775b594-f051-4d5a-a5b5-cb7a22fe11fa).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
