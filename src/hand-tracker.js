import * as THREE from 'three';

/**
 * Utility to track hand movements using MediaPipe Hands and map them to Three.js coordinates.
 */
export class HandTracker {
  constructor(videoElement, onResultsCallback) {
    this.video = videoElement;
    this.onResults = onResultsCallback;
    this.hands = null;
    this.camera = null;
    this.isActive = false;

    // Smoothed values to reduce jitter (Exponential Moving Average)
    this.smoothData = {
      left: { pos: new THREE.Vector3(), rot: new THREE.Quaternion(), scale: 1.0, active: false },
      right: { pos: new THREE.Vector3(), rot: new THREE.Quaternion(), scale: 1.0, active: false }
    };
    this.lerpFactor = 0.25; // Smoothing factor (lower = smoother but slower, higher = faster but jitterier)

    this.initMediaPipe();
  }

  /**
   * Initializes MediaPipe Hands.
   */
  initMediaPipe() {
    if (typeof window.Hands === 'undefined') {
      console.error('MediaPipe Hands is not loaded. Ensure CDN scripts are loaded correctly.');
      return;
    }

    this.hands = new window.Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    this.hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.6,
      minTrackingConfidence: 0.6
    });

    this.hands.onResults((results) => this.handleTrackingResults(results));
  }

  /**
   * Starts the webcam stream and MediaPipe detection.
   */
  async start() {
    if (this.isActive) return;

    try {
      this.video.style.display = 'block';
      
      this.camera = new window.Camera(this.video, {
        onFrame: async () => {
          if (this.isActive) {
            await this.hands.send({ image: this.video });
          }
        },
        width: 640,
        height: 480
      });

      this.isActive = true;
      await this.camera.start();
    } catch (err) {
      console.error('Error starting camera: ', err);
      this.isActive = false;
      this.video.style.display = 'none';
      throw err;
    }
  }

  /**
   * Stops the webcam stream.
   */
  async stop() {
    if (!this.isActive) return;
    this.isActive = false;
    
    if (this.camera) {
      await this.camera.stop();
    }
    
    this.video.style.display = 'none';
    this.video.srcObject = null;
  }

  /**
   * Processes hand tracking frame results and extracts 3D positions, rotations, and gestures.
   */
  handleTrackingResults(results) {
    // Reset activity flags for smoothing
    const frameData = {
      left: { detected: false },
      right: { detected: false }
    };

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      for (let index = 0; index < results.multiHandLandmarks.length; index++) {
        const landmarks = results.multiHandLandmarks[index];
        const handedness = results.multiHandedness[index].label; // "Left" or "Right"
        
        // MediaPipe detects hands from the camera's perspective.
        // If we mirror the webcam, MediaPipe "Left" is actually the user's physical right hand,
        // and "Right" is the user's physical left hand.
        const key = handedness.toLowerCase() === 'left' ? 'right' : 'left';

        // 1. Calculate stable Palm Center (average of Wrist, Index MCP, Middle MCP, and Pinky MCP)
        const wrist = landmarks[0];
        const indexMCP = landmarks[5];
        const middleMCP = landmarks[9];
        const pinkyMCP = landmarks[17];

        const palmCenter = {
          x: (wrist.x + indexMCP.x + middleMCP.x + pinkyMCP.x) / 4,
          y: (wrist.y + indexMCP.y + middleMCP.y + pinkyMCP.y) / 4,
          z: (wrist.z + indexMCP.z + middleMCP.z + pinkyMCP.z) / 4
        };

        // 2. Base Hand Size (2D screen distance from wrist to middle knuckle)
        const dx = middleMCP.x - wrist.x;
        const dy = middleMCP.y - wrist.y;
        const baseSize = Math.sqrt(dx*dx + dy*dy);

        // 3. Gesture Classification (Open hand vs. Fist)
        // Average normalized distance from palm center to the 5 finger tips
        const tips = [4, 8, 12, 16, 20];
        let totalTipDist = 0;
        
        tips.forEach(tipIdx => {
          const tip = landmarks[tipIdx];
          const tx = tip.x - palmCenter.x;
          const ty = tip.y - palmCenter.y;
          totalTipDist += Math.sqrt(tx*tx + ty*ty);
        });

        const ratio = totalTipDist / (baseSize * 5);
        // Ratio > 0.85 indicates extended fingers (open hand).
        // Ratio < 0.65 indicates clenched fingers (fist).
        const spellActive = ratio > 0.82;

        // 4. Orientation Vectors for the 3D Rotation matrix
        // Up-vector: from wrist to middle knuckle
        const upVec = new THREE.Vector3(
          middleMCP.x - wrist.x,
          -(middleMCP.y - wrist.y), // invert Y for Three.js
          -(middleMCP.z - wrist.z)  // invert Z
        ).normalize();

        // Horizontal knuckle vector (from pinky knuckle to index knuckle)
        const sideVec = new THREE.Vector3(
          indexMCP.x - pinkyMCP.x,
          -(indexMCP.y - pinkyMCP.y),
          -(indexMCP.z - pinkyMCP.z)
        ).normalize();

        // Palm Normal (Z-vector, pointing perpendicular to palm)
        const normalVec = new THREE.Vector3().crossVectors(sideVec, upVec).normalize();
        
        // Ensure sideVec is perfectly orthogonal
        const orthoSideVec = new THREE.Vector3().crossVectors(upVec, normalVec).normalize();

        // 5. Construct Rotation Quaternion from Orthogonal Vectors
        const rotMatrix = new THREE.Matrix4().makeBasis(orthoSideVec, upVec, normalVec);
        const rotation = new THREE.Quaternion().setFromRotationMatrix(rotMatrix);

        // 6. Output packet for this hand
        frameData[key] = {
          detected: true,
          rawPos: palmCenter,
          scale: baseSize * 6.0, // Scale factor mapping to world dimensions
          rotation: rotation,
          active: spellActive
        };
      }
    }

    // Pass data out to main loop
    this.onResults(frameData);
  }

  /**
   * Helper to map normalized coordinates to 3D Space at a specific plane.
   * @param {object} rawPos - {x, y, z} in 0-1 range from MediaPipe.
   * @param {THREE.Camera} camera - Three.js scene camera.
   * @param {number} targetZ - Depth plane to project onto (e.g. 0).
   * @returns {THREE.Vector3} projected point in Three.js world space.
   */
  projectToThree(rawPos, camera, targetZ = 0) {
    // 1. Map to Normalized Device Coordinates (NDC)
    // MediaPipe x is 0(left) to 1(right). In mirrored video, we invert X.
    const ndcX = -(rawPos.x * 2 - 1); 
    // MediaPipe y is 0(top) to 1(bottom). Three.js Y is -1(bottom) to 1(top).
    const ndcY = -(rawPos.y * 2 - 1);

    // 2. Find visible height and width at the target Z plane
    const dist = camera.position.z - targetZ;
    const fovRad = (camera.fov * Math.PI) / 360;
    const visibleHeight = 2 * Math.tan(fovRad) * dist;
    const visibleWidth = visibleHeight * camera.aspect;

    // 3. Scale NDC by viewport dimensions
    return new THREE.Vector3(
      ndcX * (visibleWidth / 2),
      ndcY * (visibleHeight / 2),
      targetZ // Keep at flat interaction plane
    );
  }
}
