import * as THREE from 'three';

/**
 * Procedurally generates standard spell textures using HTML5 Canvas.
 * This avoids external asset loading issues and ensures crisp, high-resolution rendering.
 */
function createProceduralTexture(type, baseColor = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const cx = 256;
  const cy = 256;

  // Clear transparent
  ctx.clearRect(0, 0, 512, 512);

  // Styling for glowing lines
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowBlur = 12;
  ctx.shadowColor = baseColor;

  if (type === 'inner') {
    // 1. Center glowing hub
    ctx.beginPath();
    ctx.arc(cx, cy, 25, 0, Math.PI * 2);
    ctx.fill();

    // 2. Intersecting Triangles (Hexagram / Mystic Star)
    ctx.lineWidth = 2;
    const numPoints = 12;
    const radius = 100;
    const points = [];
    
    for (let i = 0; i < numPoints; i++) {
      const angle = (i * Math.PI * 2) / numPoints;
      points.push({
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius
      });
    }

    // Connect points to form a complex dodecagram star
    ctx.beginPath();
    for (let i = 0; i < numPoints; i++) {
      const target1 = (i + 4) % numPoints;
      ctx.moveTo(points[i].x, points[i].y);
      ctx.lineTo(points[target1].x, points[target1].y);

      const target2 = (i + 5) % numPoints;
      ctx.moveTo(points[i].x, points[i].y);
      ctx.lineTo(points[target2].x, points[target2].y);
    }
    ctx.stroke();

    // 3. Middle ring bounding the star
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 110, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Hexagon at the core
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const angle = (i * Math.PI * 2) / 6;
      const hx = cx + Math.cos(angle) * 50;
      const hy = cy + Math.sin(angle) * 50;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.stroke();

  } else if (type === 'runes') {
    const radiusOuter = 160;
    const radiusInner = 125;

    // 1. Double ring boundaries for the runes
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, radiusOuter, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.arc(cx, cy, radiusInner, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Runic Glyphs arranged in a circle
    // Standard runic alphabet characters (Futhark unicode range: 0x16A0 - 0x16F0)
    const runesList = [
      'ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 
      'ᚺ', 'ᚾ', 'ᛁ', 'ᚾ', 'ᛃ', 'ᛇ', 'ᛉ', 'ᛋ', 
      'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ', 'ᛚ', 'ᛜ', 'ᛞ', 'ᛟ'
    ];

    ctx.font = 'bold 24px "Outfit", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';

    const rMid = (radiusOuter + radiusInner) / 2;
    const count = runesList.length;
    for (let i = 0; i < count; i++) {
      const angle = (i * Math.PI * 2) / count;
      ctx.save();
      // Translate to position in ring and rotate character to face outwards
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.translate(0, -rMid);
      // Extra rotate to keep them standing or radial
      ctx.rotate(Math.PI / 2);
      ctx.fillText(runesList[i], 0, 0);
      ctx.restore();
    }

    // 3. Decorative ticks inside the inner rune ring
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 48; i++) {
      const angle = (i * Math.PI * 2) / 48;
      const x1 = cx + Math.cos(angle) * (radiusInner - 5);
      const y1 = cy + Math.sin(angle) * (radiusInner - 5);
      const x2 = cx + Math.cos(angle) * (radiusInner);
      const y2 = cy + Math.sin(angle) * (radiusInner);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

  } else if (type === 'outer') {
    const radiusMax = 230;

    // 1. Thick solid outermost boundary
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, radiusMax, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Dashed companion ring
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 16]);
    ctx.beginPath();
    ctx.arc(cx, cy, radiusMax - 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]); // Reset dash

    // 3. Geometric octagram overlay
    ctx.lineWidth = 1.5;
    const outerR = radiusMax - 25;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle1 = (i * Math.PI * 2) / 8;
      const angle2 = ((i + 3) * Math.PI * 2) / 8;
      const x1 = cx + Math.cos(angle1) * outerR;
      const y1 = cy + Math.sin(angle1) * outerR;
      const x2 = cx + Math.cos(angle2) * outerR;
      const y2 = cy + Math.sin(angle2) * outerR;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();

    // 4. Fine outer ticks
    ctx.lineWidth = 2;
    for (let i = 0; i < 96; i++) {
      const angle = (i * Math.PI * 2) / 96;
      // Alternate tick lengths
      const len = i % 4 === 0 ? 12 : 6;
      const x1 = cx + Math.cos(angle) * (radiusMax - len);
      const y1 = cy + Math.sin(angle) * (radiusMax - len);
      const x2 = cx + Math.cos(angle) * radiusMax;
      const y2 = cy + Math.sin(angle) * radiusMax;
      
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }

  // Create texture from canvas
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Creates a circular glowing spark particle texture.
 */
function createSparkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  
  // Radial gradient: white in center to transparent orange at edges
  const grad = ctx.createRadialGradient(16, 16, 2, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.3, 'rgba(255, 180, 0, 0.8)');
  grad.addColorStop(0.6, 'rgba(255, 90, 0, 0.4)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export class SpellEffect extends THREE.Group {
  constructor(colorHex = '#ff7300', glowHex = '#ffbb00') {
    super();

    this.colorHex = colorHex;
    this.glowHex = glowHex;
    this.color = new THREE.Color(colorHex);

    // Active state tracker (Open hand vs. Fist)
    this.active = false;
    this.targetScale = 0.05; // tiny when inactive
    this.currentScale = 0.05;
    this.scaleModifier = 1.0; // User slider scaling multiplier
    
    // Spark parameters
    this.sparkDensityLevel = 2; // 1 = low, 2 = med, 3 = high
    this.sparks = [];
    this.maxSparks = 200;

    this.initVisuals();
    this.initParticles();
  }

  /**
   * Initializes the concentric 3D meshes that make up the shield.
   */
  initVisuals() {
    // Create procedurally drawn textures
    this.innerTex = createProceduralTexture('inner', this.glowHex);
    this.runesTex = createProceduralTexture('runes', this.glowHex);
    this.outerTex = createProceduralTexture('outer', this.glowHex);

    // Additive blending material configuration
    const matConfig = (texture) => new THREE.MeshBasicMaterial({
      map: texture,
      color: this.color,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    this.innerMat = matConfig(this.innerTex);
    this.runesMat = matConfig(this.runesTex);
    this.outerMat = matConfig(this.outerTex);

    // Create planar geometries for the rings
    // Standard size: inner=1.0, runes=1.35, outer=1.7
    const geom = new THREE.PlaneGeometry(1, 1);

    this.innerMesh = new THREE.Mesh(geom, this.innerMat);
    this.runesMesh = new THREE.Mesh(geom, this.runesMat);
    this.outerMesh = new THREE.Mesh(geom, this.outerMat);

    // Set initial scale differences
    this.innerMesh.scale.set(1.0, 1.0, 1.0);
    this.runesMesh.scale.set(1.35, 1.35, 1.35);
    this.outerMesh.scale.set(1.7, 1.7, 1.7);

    // Offset slightly in local Z to prevent z-fighting (though depthWrite: false reduces this)
    this.innerMesh.position.z = 0.005;
    this.runesMesh.position.z = 0.01;
    this.outerMesh.position.z = 0.015;

    // Add meshes to the group
    this.add(this.innerMesh);
    this.add(this.runesMesh);
    this.add(this.outerMesh);

    // Set group scale to tiny initially
    this.scale.setScalar(this.currentScale);
  }

  /**
   * Set up spark particle system using a single BufferGeometry for high performance.
   */
  initParticles() {
    this.particleCount = this.maxSparks;
    this.particlesGeom = new THREE.BufferGeometry();
    
    // Arrays for coordinates and alpha values
    const positions = new Float32Array(this.particleCount * 3);
    const alphas = new Float32Array(this.particleCount);

    // Start all particles at origin, hidden
    for (let i = 0; i < this.particleCount; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = 0;
      alphas[i] = 0.0;

      // Local tracking structure for spark dynamics
      this.sparks.push({
        active: false,
        pos: new THREE.Vector3(0, 0, 0),
        vel: new THREE.Vector3(0, 0, 0),
        life: 0,
        decay: 0.02,
        colorIndex: 0
      });
    }

    this.particlesGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particlesGeom.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));

    // Custom shader material for particles to support dynamic transparency (alphas)
    const particleShaderMat = new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uTexture: { value: createSparkTexture() },
        uColor: { value: this.color },
        uSize: { value: 25.0 } // Spark size in pixels
      },
      vertexShader: `
        attribute float alpha;
        varying float vAlpha;
        uniform float uSize;
        void main() {
          vAlpha = alpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          
          // Size attenuation based on distance from camera
          gl_PointSize = uSize * (300.0 / -mvPosition.z);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          vec4 texColor = texture2D(uTexture, gl_PointCoord);
          gl_FragColor = vec4(uColor * texColor.rgb, vAlpha * texColor.a);
        }
      `
    });

    this.particleSystem = new THREE.Points(this.particlesGeom, particleShaderMat);
    this.add(this.particleSystem);
  }

  /**
   * Spawns a spark particle.
   */
  spawnSpark() {
    // Find an inactive spark
    const spark = this.sparks.find(s => !s.active);
    if (!spark) return;

    spark.active = true;
    // Spawn at palm center with slight random offset
    spark.pos.set(
      (Math.random() - 0.5) * 0.05,
      (Math.random() - 0.5) * 0.05,
      (Math.random() - 0.5) * 0.02
    );

    // Radial velocity outward in local XY plane
    const angle = Math.random() * Math.PI * 2;
    // Speed proportional to shield size & activation
    const speed = 0.5 + Math.random() * 1.5;
    
    spark.vel.set(
      Math.cos(angle) * speed,
      Math.sin(angle) * speed,
      (Math.random() - 0.5) * 0.3 // slight Z depth dispersion
    );

    // Life is a random duration
    spark.life = 1.0;
    spark.decay = 0.02 + Math.random() * 0.03; // lifetime between ~20-50 frames
  }

  /**
   * Updates colors dynamically when user swaps presets.
   */
  updateColor(colorHex, glowHex) {
    this.colorHex = colorHex;
    this.glowHex = glowHex;
    this.color.set(colorHex);
    
    // Redraw textures with new glow background shadows
    this.innerTex.dispose();
    this.runesTex.dispose();
    this.outerTex.dispose();

    this.innerTex = createProceduralTexture('inner', glowHex);
    this.runesTex = createProceduralTexture('runes', glowHex);
    this.outerTex = createProceduralTexture('outer', glowHex);

    this.innerMat.map = this.innerTex;
    this.runesMat.map = this.runesTex;
    this.outerMat.map = this.outerTex;
    
    this.innerMat.needsUpdate = true;
    this.runesMat.needsUpdate = true;
    this.outerMat.needsUpdate = true;

    // Update particle color uniform
    this.particleSystem.material.uniforms.uColor.value.copy(this.color);
  }

  /**
   * Sets the active state of the spell.
   * @param {boolean} isActive - true for open hand, false for fist.
   */
  setActive(isActive) {
    this.active = isActive;
    this.targetScale = isActive ? 1.0 * this.scaleModifier : 0.05;
  }

  /**
   * Sets custom scale multiplier from UI slider.
   */
  setScaleModifier(multiplier) {
    this.scaleModifier = multiplier;
    if (this.active) {
      this.targetScale = 1.0 * multiplier;
    }
  }

  /**
   * Main update loop for animating rotations and particles.
   * Call this every frame.
   * @param {number} time - current total elapsed time.
   * @param {number} dt - delta time between frames.
   */
  update(time, dt) {
    // 1. Smoothly interpolate shield scale (lerping)
    this.currentScale = THREE.MathUtils.lerp(this.currentScale, this.targetScale, 0.12);
    this.scale.setScalar(this.currentScale);

    // Hide entirely if scaled down to absolute zero
    this.visible = this.currentScale > 0.01;

    if (!this.visible) return;

    // 2. Animate rotation of individual rings (multi-directional and at different speeds)
    // Runes and outer ring rotate in opposite directions to create visual parallax
    const speedMultiplier = this.active ? 1.0 : 0.2; // spin slower when collapsed
    this.innerMesh.rotation.z = time * 0.4 * speedMultiplier;
    this.runesMesh.rotation.z = -time * 0.7 * speedMultiplier;
    this.outerMesh.rotation.z = time * 0.25 * speedMultiplier;

    // 3. Emit sparks when active and fully expanding
    if (this.active && this.currentScale > 0.2) {
      // Spawn rate based on density setting
      const spawnRate = this.sparkDensityLevel === 3 ? 4 : (this.sparkDensityLevel === 2 ? 2 : 1);
      for (let i = 0; i < spawnRate; i++) {
        this.spawnSpark();
      }
    }

    // 4. Update particle physics
    const positions = this.particlesGeom.attributes.position.array;
    const alphas = this.particlesGeom.attributes.alpha.array;

    for (let i = 0; i < this.particleCount; i++) {
      const spark = this.sparks[i];

      if (spark.active) {
        // Physics update (position = position + velocity * dt)
        spark.pos.x += spark.vel.x * dt;
        spark.pos.y += spark.vel.y * dt;
        spark.pos.z += spark.vel.z * dt;

        // Apply air friction/deceleration
        spark.vel.multiplyScalar(Math.exp(-2.5 * dt)); 

        // Apply "gravity" (downward drift in local coordinate space)
        spark.vel.y -= 2.0 * dt; 

        // Decay lifetime
        spark.life -= spark.decay;

        if (spark.life <= 0) {
          spark.active = false;
          alphas[i] = 0.0;
        } else {
          // Write position back to buffer
          positions[i * 3] = spark.pos.x;
          positions[i * 3 + 1] = spark.pos.y;
          positions[i * 3 + 2] = spark.pos.z;

          // Alpha fades out as life ends
          alphas[i] = spark.life;
        }
      } else {
        // Position inactive sparks at origin and make them invisible
        positions[i * 3] = 0;
        positions[i * 3 + 1] = 0;
        positions[i * 3 + 2] = 0;
        alphas[i] = 0.0;
      }
    }

    // Tell WebGL to upload buffers
    this.particlesGeom.attributes.position.needsUpdate = true;
    this.particlesGeom.attributes.alpha.needsUpdate = true;
  }
}
