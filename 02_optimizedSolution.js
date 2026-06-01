/**
 * Optimization Summary:
 *
 * This implementation improves upon the original grid-based coverage algorithm
 * by replacing 2D cell decomposition with a sweep-line approach.
 *
 * Previous approach:
 * - Constructed a 2D grid from all camera boundaries.
 * - Generated O(N²) atomic cells.
 * - For each cell, checked coverage against O(N) cameras.
 * - Worst-case complexity: O(N³).
 *
 * Current approach:
 * - Sweeps across distance boundaries and only evaluates regions where the
 *   active set of cameras changes.
 * - Avoids generating and evaluating every 2D cell.
 * - Reduces the problem to repeated 1D interval coverage checks on the light axis.
 * - Worst-case complexity: O(N² log N).
 *
 * Why this is better:
 * - Eliminates the O(N²) grid explosion.
 * - Processes only meaningful state transitions (camera start/end events).
 * - Scales significantly better as the number of cameras increases.
 * - Maintains correctness while reducing computational overhead.
 */
function doesSufficeSweepline(desired, hardwareCameras) {
    // 1. Filter out irrelevant cameras to keep N as small as possible
    const relevant = hardwareCameras.filter(c =>
        c.maxDist > desired.minDist && c.minDist < desired.maxDist &&
        c.maxLight > desired.minLight && c.minLight < desired.maxLight
    );

    if (relevant.length === 0) return false;

    // 2. Create "Events" for when a camera starts and ends on the Distance (X) axis
    const events = [];
    for (const cam of relevant) {
        // Clamp distances to only care about our desired window
        const startX = Math.max(cam.minDist, desired.minDist);
        const endX = Math.min(cam.maxDist, desired.maxDist);

        if (startX < endX) { // Ignore zero-width slivers
            events.push({ x: startX, type: 1, camera: cam });  // type 1 = Start Edge
            events.push({ x: endX, type: -1, camera: cam }); // type -1 = End Edge
        }
    }

    // 3. Sort Events left-to-right. 
    // CRITICAL: If two events share the same X, process "Starts" (+1) before "Ends" (-1)
    // This prevents a false gap if Camera A ends exactly where Camera B begins.
    events.sort((a, b) => {
        if (a.x !== b.x) return a.x - b.x;
        return b.type - a.type;
    });

    // Fast fail: If the very first camera starts after our desired start point, there's a gap at the beginning.
    if (events.length === 0 || events[0].x > desired.minDist) {
        return false;
    }

    const activeCameras = new Set();
    let currentX = desired.minDist;

    // 4. Sweep the line across the events
    for (let i = 0; i < events.length; i++) {
        const ev = events[i];

        // If we have moved forward in distance, verify the PREVIOUS segment had full light coverage
        if (ev.x > currentX && currentX < desired.maxDist) {
            if (!hasFullLightCoverage(activeCameras, desired.minLight, desired.maxLight)) {
                return false; // We found a hole in the light coverage!
            }
        }

        // Update our active pool of cameras
        if (ev.type === 1) {
            activeCameras.add(ev.camera);
        } else {
            activeCameras.delete(ev.camera);
        }

        currentX = ev.x;

        // If we've successfully swept past the desired max distance, we are done!
        if (currentX >= desired.maxDist) {
            break;
        }
    }

    // Finally, ensure our sweep actually reached the end goal
    return currentX >= desired.maxDist;
}

/**
 * Helper Function: 1D Interval Merging
 * Checks if the active cameras' light ranges cover the target light range without gaps.
 */
function hasFullLightCoverage(activeSet, targetMinLight, targetMaxLight) {
    if (activeSet.size === 0) return false;

    // Extract just the light ranges, clamping them to our target
    const lightIntervals = Array.from(activeSet).map(c => [
        Math.max(c.minLight, targetMinLight),
        Math.min(c.maxLight, targetMaxLight)
    ]);

    // Sort intervals from lowest light to highest light
    lightIntervals.sort((a, b) => a[0] - b[0]);

    let currentlyCoveredUpTo = targetMinLight;

    for (const [startLight, endLight] of lightIntervals) {
        // If the next light range starts higher than what we've covered, we have a gap
        if (startLight > currentlyCoveredUpTo) {
            return false;
        }
        // Extend our coverage
        currentlyCoveredUpTo = Math.max(currentlyCoveredUpTo, endLight);

        // Early exit if we've covered what we need
        if (currentlyCoveredUpTo >= targetMaxLight) {
            return true;
        }
    }

    return currentlyCoveredUpTo >= targetMaxLight;
}

const desired = { minDist: 10, maxDist: 100, minLight: 5, maxLight: 50 };

// Scenario A: Two cameras that perfectly split the requirement
const hardwareA = [
    { minDist: 10, maxDist: 50, minLight: 5, maxLight: 50 },
    { minDist: 50, maxDist: 100, minLight: 5, maxLight: 50 },
];
console.log("Scenario A (Expected true):", doesSufficeSweepline(desired, hardwareA));

// Scenario B: Leaves a gap in the middle
const hardwareB = [
    { minDist: 10, maxDist: 40, minLight: 5, maxLight: 50 },
    { minDist: 60, maxDist: 100, minLight: 5, maxLight: 50 },
];
console.log("Scenario B (Expected false):", doesSufficeSweepline(desired, hardwareB));