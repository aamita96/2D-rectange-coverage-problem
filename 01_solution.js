/**
 * Given: General coding problem 
 * 
 * [The author of this story problem is neither a photographer nor a hardware engineer, so please forgive any implausibility.] 
 * Suppose we want to construct a versatile software camera by combining many inflexible hardware cameras. 
 * Each hardware camera works well for a particular range of subject distances and for a particular range of light levels. 
 * The software camera will measure the light level and subject distance of each shot and choose an appropriate hardware camera to capture it.
 * There are many hardware cameras on the market, and we are considering various proposals for which ones to include in our design. 
 * 
 * Write a function that takes the desired characteristics of the software camera (range of subject distances and range of light levels that it should support) and a list of hardware cameras with their respective characteristics, and tests whether that set of hardware cameras will suffice. 
 * Feel free to write your solution in any programming language you prefer. The purpose of this problem is to test your analytical skills, 
 * please do not build user interface for general problem. Do not use any third party library or framework. 
 * Provide your code in a single file if possible.
 */


/**
 * Represents a camera's capabilities.
 * @typedef {Object} Camera
 * @property {number} minDist - Minimum subject distance
 * @property {number} maxDist - Maximum subject distance
 * @property {number} minLight - Minimum light level
 * @property {number} maxLight - Maximum light level
 */

/**
 * Tests if a set of hardware cameras completely covers the desired software camera ranges.
 * * @param {Camera} desiredCamera - The required ranges for the software camera.
 * @param {Camera[]} hardwareCameras - Array of available hardware cameras.
 * @returns {boolean} - True if the hardware cameras suffice, false otherwise.
 */
function doesSuffice(desiredCamera, hardwareCameras) {
    // 1. Collect all unique boundaries to form our grid lines
    const distances = new Set([desiredCamera.minDist, desiredCamera.maxDist]);
    const lights = new Set([desiredCamera.minLight, desiredCamera.maxLight]);

    for (const cam of hardwareCameras) {
        distances.add(cam.minDist);
        distances.add(cam.maxDist);
        lights.add(cam.minLight);
        lights.add(cam.maxLight);
    }

    // 2. Sort the boundaries from smallest to largest
    const sortedDistances = Array.from(distances).sort((a, b) => a - b);
    const sortedLights = Array.from(lights).sort((a, b) => a - b);

    // 3. Iterate over every resulting grid cell
    for (let i = 0; i < sortedDistances.length - 1; i++) {
        const d1 = sortedDistances[i];
        const d2 = sortedDistances[i + 1];

        // Skip cells that are outside the software camera's required distance range
        if (d1 < desiredCamera.minDist || d2 > desiredCamera.maxDist) {
            continue;
        }

        for (let j = 0; j < sortedLights.length - 1; j++) {
            const l1 = sortedLights[j];
            const l2 = sortedLights[j + 1];

            // Skip cells that are outside the software camera's required light range
            if (l1 < desiredCamera.minLight || l2 > desiredCamera.maxLight) {
                continue;
            }

            // 4. Check if this specific atomic cell is covered by ANY hardware camera.
            // Since there are no camera edges passing through the middle of this cell,
            // checking the midpoint guarantees the entire cell is covered.
            const midDist = (d1 + d2) / 2;
            const midLight = (l1 + l2) / 2;

            let isCellCovered = false;
            for (const cam of hardwareCameras) {
                if (
                    midDist >= cam.minDist &&
                    midDist <= cam.maxDist &&
                    midLight >= cam.minLight &&
                    midLight <= cam.maxLight
                ) {
                    isCellCovered = true;
                    break; // Move on to the next cell as soon as we find coverage
                }
            }

            // If we find even one cell inside the target area that isn't covered, it fails.
            if (!isCellCovered) {
                return false;
            }
        }
    }

    // If we successfully checked all required cells and found them covered, it suffices.
    return true;
}

// ==========================================
// Example Usage / Test Cases (For your own testing)
// ==========================================

const desired = { minDist: 10, maxDist: 100, minLight: 5, maxLight: 50 };

// Scenario A: Two cameras that perfectly split the requirement
const hardwareA = [
    { minDist: 10, maxDist: 50, minLight: 5, maxLight: 50 },
    { minDist: 50, maxDist: 100, minLight: 5, maxLight: 50 },
];
console.log("Scenario A (Expected true):", doesSuffice(desired, hardwareA));

// Scenario B: Leaves a gap in the middle
const hardwareB = [
    { minDist: 10, maxDist: 40, minLight: 5, maxLight: 50 },
    { minDist: 60, maxDist: 100, minLight: 5, maxLight: 50 },
];
console.log("Scenario B (Expected false):", doesSuffice(desired, hardwareB));
