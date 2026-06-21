import * as THREE from 'three';
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js';
import { SpellEffect } from './spell-effect.js';
import { HandTracker } from './hand-tracker.js';

// Application state variables
let scene, camera, renderer;
let leftSpell, rightSpell; // Spell effects for Webcam mode
let leftSpellVR, rightSpellVR; // Spell effects for VR mode
let ambientParticles;
let handTracker = null;
let currentPresetColor = '#ff7300';
let currentGlowColor = '#ffbb00';
let userScale = 1.0;
let userSparkDensity = 2;
let clock = new THREE.Clock();

// DOM elements
const webcamElement = document.getElementById('webcam');
const canvasContainer = document.getElementById('canvas-container');
const toggleCameraBtn = document.getElementById('toggle-camera-btn');
const statusCard = document.getElementById('status-card');
const statusMessage = document.getElementById('status-message');
const loaderRing = document.querySelector('.loader-ring');
const presetButtons = document.querySelectorAll('.preset-btn');
const sizeSlider = document.getElementById('shield-scale');
const sizeVal = document.getElementById('shield-scale-val');
const densitySlider = document.getElementById('spark-density');
const densityVal = document.getElementById('spark-density-val');
const xrButtonContainer = document.getElementById('xr-button-container');

// Initialize application on load
init();

function init() {
  // 1. Setup Three.js scene, camera, and renderer
  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 4); // Position camera looking down Z axis

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.xr.enabled = true; // Enable WebXR
  canvasContainer.appendChild(renderer.domElement);

  // Inject standard VR Button inside our styled container
  const vrButton = VRButton.createButton(renderer);
  xrButtonContainer.appendChild(vrButton);

  // 2. Initialize Dr. Strange Spell meshes
  // Spells for Webcam overlay (projected in 3D screen space)
  leftSpell = new SpellEffect(currentPresetColor, currentGlowColor);
  rightSpell = new SpellEffect(currentPresetColor, currentGlowColor);
  scene.add(leftSpell);
  scene.add(rightSpell);

  // 3. Ambient Cosmic Atmosphere (for both screen and VR modes)
  createAmbientScene();

  // 4. Setup WebXR Controller and Hand Tracking for VR Headsets
  setupVRTracking();

  // 5. Setup UI Event Listeners
  setupEventListeners();

  // 6. Initialize Webcam Hand Tracker
  initHandTracker();

  // 7. Start Render Loop
  renderer.setAnimationLoop(render);

  // Handle window resizing
  window.addEventListener('resize', onWindowResize);
}

/**
 * Creates ambient stars, a glowing grid floor, and ritual lights.
 * This ensures that when the user enters VR, they are immersed in a gorgeous mystic space.
 */
function createAmbientScene() {
  // Add a soft ambient light
  const ambientLight = new THREE.AmbientLight(0x0f0b24, 1.5);
  scene.add(ambientLight);

  // Glowing ritual grid floor (visible in VR mode)
  const gridHelper = new THREE.GridHelper(30, 30, 0xff7300, 0x442277);
  gridHelper.position.y = -1.6; // average eye height in VR
  gridHelper.material.opacity = 0.4;
  gridHelper.material.transparent = true;
  scene.add(gridHelper);

  // Cosmic dust / floating particles
  const particleCount = 400;
  const geom = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const velocities = [];

  for (let i = 0; i < particleCount; i++) {
    // Spread in a large area around the room
    positions[i * 3] = (Math.random() - 0.5) * 15;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 10 + 1; // float above floor
    positions[i * 3 + 2] = (Math.random() - 0.5) * 15;

    // slow floating movement velocities
    velocities.push({
      x: (Math.random() - 0.5) * 0.05,
      y: (Math.random() - 0.5) * 0.08 + 0.02, // float upwards slightly
      z: (Math.random() - 0.5) * 0.05
    });
  }

  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  // Glowing dot material
  const mat = new THREE.PointsMaterial({
    color: 0xffaa44,
    size: 0.04,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  ambientParticles = new THREE.Points(geom, mat);
  ambientParticles.userData = { velocities };
  scene.add(ambientParticles);
}

/**
 * Initializes the MediaPipe webcam tracker.
 */
function initHandTracker() {
  updateStatus('Loading mystic algorithms...', true);

  // Hand Tracker callback handles results per frame
  handTracker = new HandTracker(webcamElement, (frameData) => {
    // Skip if VR is active (VR has its own tracking loop)
    if (renderer.xr.isPresenting) return;

    // 1. Process Left Hand
    if (frameData.left.detected) {
      // Map normalized coords to 3D world space at Z=0
      const targetPos = handTracker.projectToThree(frameData.left.rawPos, camera, 0);
      
      leftSpell.position.lerp(targetPos, handTracker.lerpFactor);
      leftSpell.quaternion.slerp(frameData.left.rotation, handTracker.lerpFactor);
      
      // Update dynamic scale matching hand distance
      leftSpell.setScaleModifier(userScale * frameData.left.scale);
      leftSpell.setActive(frameData.left.active);
    } else {
      leftSpell.setActive(false);
    }

    // 2. Process Right Hand
    if (frameData.right.detected) {
      const targetPos = handTracker.projectToThree(frameData.right.rawPos, camera, 0);
      
      rightSpell.position.lerp(targetPos, handTracker.lerpFactor);
      rightSpell.quaternion.slerp(frameData.right.rotation, handTracker.lerpFactor);
      
      rightSpell.setScaleModifier(userScale * frameData.right.scale);
      rightSpell.setActive(frameData.right.active);
    } else {
      rightSpell.setActive(false);
    }

    // Update status card message based on activity
    if (frameData.left.detected || frameData.right.detected) {
      const leftActive = frameData.left.detected && frameData.left.active;
      const rightActive = frameData.right.detected && frameData.right.active;
      
      if (leftActive || rightActive) {
        updateStatus('⚡ SPELL MANIPULATION ACTIVE ⚡', false);
      } else {
        updateStatus('Sling Ring ready. Open palms to conjure.', false);
      }
    } else {
      updateStatus('Position your hands in front of the camera.', false);
    }
  });

  // Check if MediaPipe script loaded successfully
  setTimeout(() => {
    if (typeof window.Hands !== 'undefined') {
      updateStatus('Mystic algorithms online. Activate camera.', false);
    } else {
      updateStatus('Error loading tracking. Please check connection.', false, true);
    }
  }, 2000);
}

/**
 * Binds WebXR controllers/hands to attach spell effects in VR mode.
 */
function setupVRTracking() {
  // Create unique SpellEffect duplicates specifically for VR hands
  leftSpellVR = new SpellEffect(currentPresetColor, currentGlowColor);
  rightSpellVR = new SpellEffect(currentPresetColor, currentGlowColor);
  
  // Rotate the spell effects in VR to face perp to hand palm
  // WebXR hand local space has Z pointing out of the hand back, X side
  leftSpellVR.rotation.x = Math.PI / 2;
  rightSpellVR.rotation.x = Math.PI / 2;

  // WebXR Controllers / Hand Groups
  const vrHand0 = renderer.xr.getHand(0);
  const vrHand1 = renderer.xr.getHand(1);

  // Event triggered when a VR hand or controller binds
  const onHandConnected = (event, spellVR) => {
    const hand = event.target;
    // Add VR spell effect directly to the hand group
    hand.add(spellVR);
    console.log(`Attached spell to VR hand: ${event.data.handedness}`);
  };

  const onHandDisconnected = (event, spellVR) => {
    const hand = event.target;
    hand.remove(spellVR);
    spellVR.setActive(false);
  };

  vrHand0.addEventListener('connected', (e) => onHandConnected(e, leftSpellVR));
  vrHand0.addEventListener('disconnected', (e) => onHandDisconnected(e, leftSpellVR));

  vrHand1.addEventListener('connected', (e) => onHandConnected(e, rightSpellVR));
  vrHand1.addEventListener('disconnected', (e) => onHandDisconnected(e, rightSpellVR));

  scene.add(vrHand0);
  scene.add(vrHand1);

  // Setup Standard VR Controllers as fallbacks (trigger button toggles spell)
  const controller0 = renderer.xr.getController(0);
  const controller1 = renderer.xr.getController(1);

  controller0.addEventListener('selectstart', () => leftSpellVR.setActive(true));
  controller0.addEventListener('selectend', () => leftSpellVR.setActive(false));

  controller1.addEventListener('selectstart', () => rightSpellVR.setActive(true));
  controller1.addEventListener('selectend', () => rightSpellVR.setActive(false));

  scene.add(controller0);
  scene.add(controller1);
}

/**
 * Binds DOM event listeners for buttons and sliders.
 */
function setupEventListeners() {
  // Toggle camera stream
  toggleCameraBtn.addEventListener('click', async () => {
    if (handTracker.isActive) {
      updateStatus('Disabling Sling Ring camera...', true);
      await handTracker.stop();
      toggleCameraBtn.classList.remove('active');
      toggleCameraBtn.innerHTML = '<span class="icon">📷</span> Start Sling Ring Camera';
      updateStatus('Mystic algorithms online. Activate camera.', false);
      
      // Reset screen spells
      leftSpell.setActive(false);
      rightSpell.setActive(false);
    } else {
      updateStatus('Establishing video portal...', true);
      toggleCameraBtn.classList.add('active');
      toggleCameraBtn.innerHTML = '<span class="icon">⏹️</span> Stop Sling Ring Camera';
      
      try {
        await handTracker.start();
      } catch (err) {
        toggleCameraBtn.classList.remove('active');
        toggleCameraBtn.innerHTML = '<span class="icon">📷</span> Start Sling Ring Camera';
        updateStatus('Failed to start camera. Grant permission.', false, true);
      }
    }
  });

  // Preset Color Selector
  presetButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      // Deactivate other buttons
      presetButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      currentPresetColor = btn.dataset.color;
      currentGlowColor = btn.dataset.glow;

      // Update primary color globally for styles
      document.documentElement.style.setProperty('--primary-color', currentPresetColor);
      document.documentElement.style.setProperty('--glow-color', btn.dataset.glow + '99'); // add transparency

      // Update color in active spells
      leftSpell.updateColor(currentPresetColor, currentGlowColor);
      rightSpell.updateColor(currentPresetColor, currentGlowColor);
      leftSpellVR.updateColor(currentPresetColor, currentGlowColor);
      rightSpellVR.updateColor(currentPresetColor, currentGlowColor);
    });
  });

  // Shield Size slider
  sizeSlider.addEventListener('input', (e) => {
    userScale = parseFloat(e.target.value);
    sizeVal.textContent = `${userScale.toFixed(1)}x`;
    
    // Apply changes instantly
    leftSpell.setScaleModifier(userScale);
    rightSpell.setScaleModifier(userScale);
    leftSpellVR.setScaleModifier(userScale);
    rightSpellVR.setScaleModifier(userScale);
  });

  // Spark Density slider
  densitySlider.addEventListener('input', (e) => {
    userSparkDensity = parseInt(e.target.value);
    const labels = ['Low', 'Medium', 'High'];
    densityVal.textContent = labels[userSparkDensity - 1];

    leftSpell.sparkDensityLevel = userSparkDensity;
    rightSpell.sparkDensityLevel = userSparkDensity;
    leftSpellVR.sparkDensityLevel = userSparkDensity;
    rightSpellVR.sparkDensityLevel = userSparkDensity;
  });
}

/**
 * Updates the HUD status bar card message.
 */
function updateStatus(message, showLoadingRing = false, isError = false) {
  statusCard.classList.add('active');
  statusMessage.textContent = message;
  
  if (showLoadingRing) {
    loaderRing.style.display = 'block';
  } else {
    loaderRing.style.display = 'none';
  }

  if (isError) {
    statusCard.style.borderColor = '#ff003c';
    statusMessage.style.color = '#ff3c6c';
  } else {
    statusCard.style.borderColor = 'var(--panel-border)';
    statusMessage.style.color = 'var(--text-primary)';
  }
}

/**
 * Handle browser viewport resize events.
 */
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

/**
 * Central animation and physics loop.
 */
function render() {
  const dt = clock.getDelta();
  const time = clock.getElapsedTime();

  // 1. Update Spells
  leftSpell.update(time, dt);
  rightSpell.update(time, dt);
  leftSpellVR.update(time, dt);
  rightSpellVR.update(time, dt);

  // 2. Animate cosmic dust particles
  if (ambientParticles) {
    const posAttr = ambientParticles.geometry.attributes.position;
    const velocities = ambientParticles.userData.velocities;
    const pCount = posAttr.count;

    for (let i = 0; i < pCount; i++) {
      let x = posAttr.getX(i) + velocities[i].x * dt;
      let y = posAttr.getY(i) + velocities[i].y * dt;
      let z = posAttr.getZ(i) + velocities[i].z * dt;

      // Wrap-around boundary logic so stars stay in frame
      if (y > 6) y = -4;
      if (x > 10) x = -10;
      if (x < -10) x = 10;
      if (z > 10) z = -10;
      if (z < -10) z = 10;

      posAttr.setXYZ(i, x, y, z);
    }
    posAttr.needsUpdate = true;
  }

  // 3. WebXR-specific gestures: if we are presenting inside VR headset,
  // we check VR Hand joint positions to animate size and trigger state.
  if (renderer.xr.isPresenting) {
    checkVRHandGestures();
  }

  // Render Scene
  renderer.render(scene, camera);
}

/**
 * Scans VR controller/hand joints to check for closed fist gestures in immersive VR.
 */
function checkVRHandGestures() {
  const xrHand0 = renderer.xr.getHand(0);
  const xrHand1 = renderer.xr.getHand(1);

  const checkFistGesture = (hand, spellVR) => {
    // Joint data array will contain standard joint positions if hand tracking is active
    if (!hand.joints || Object.keys(hand.joints).length === 0) return;

    try {
      // Get key joints: Wrist and the 5 finger tip positions
      const wrist = hand.joints['wrist'];
      const indexTip = hand.joints['index-finger-tip'];
      const middleTip = hand.joints['middle-finger-tip'];
      const ringTip = hand.joints['ring-finger-tip'];
      const pinkyTip = hand.joints['pinky-finger-tip'];
      const thumbTip = hand.joints['thumb-tip'];

      if (!wrist || !indexTip || !middleTip || !ringTip || !pinkyTip || !thumbTip) return;

      // Average distance from wrist to all finger tips
      const tips = [indexTip, middleTip, ringTip, pinkyTip, thumbTip];
      let totalDist = 0;
      
      tips.forEach(joint => {
        if (joint.position) {
          totalDist += wrist.position.distanceTo(joint.position);
        }
      });
      const avgDist = totalDist / 5;

      // When open, the average distance is ~0.15-0.2 meters.
      // When clenched in a fist, it decreases below ~0.09 meters.
      const isSpellActive = avgDist > 0.105;
      spellVR.setActive(isSpellActive);
    } catch (e) {
      // Fail silently if joints are temporarily null during frame transition
    }
  };

  if (xrHand0) checkFistGesture(xrHand0, leftSpellVR);
  if (xrHand1) checkFistGesture(xrHand1, rightSpellVR);
}
