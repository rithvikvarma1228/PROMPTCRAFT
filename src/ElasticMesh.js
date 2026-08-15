/**
 * ElasticMesh - Interactive 3D Elastic Physics Mesh Background & Component
 * 
 * Features:
 * - Spring-mass lattice physics simulation with damped harmonic oscillation
 * - Dual-color gradient interpolation (color1, color2) & texture image mapping
 * - Dynamic 3D perspective tilt reacting to cursor coordinates
 * - Normal calculation and directional light shading & specular reflection
 * - Multi-touch and mouse drag / hover elastic deformation
 * - High-DPI crisp rendering & automatic viewport responsiveness
 */

export class ElasticMesh {
  /**
   * @param {HTMLElement|string} container - Container element or CSS selector
   * @param {Object} options - Configuration options
   * @param {string} [options.color1="#4F46E5"] - Primary gradient color (hex/rgb)
   * @param {string} [options.color2="#0EA5E9"] - Secondary gradient color (hex/rgb)
   * @param {string} [options.image=null] - Image URL to map as texture
   * @param {string} [options.interaction="drag"] - "drag", "hover", or "all"
   * @param {number} [options.tilt=16] - 3D perspective tilt intensity (deg)
   * @param {number} [options.shading=1] - Normal light & specular shading intensity (0 to 2)
   * @param {number} [options.gridRows=32] - Mesh grid rows
   * @param {number} [options.gridCols=48] - Mesh grid columns
   * @param {number} [options.elasticity=0.085] - Spring elasticity return force
   * @param {number} [options.damping=0.88] - Velocity damping coefficient
   * @param {number} [options.pullForce=1.8] - Cursor drag deformation multiplier
   * @param {number} [options.radius=120] - Interaction radius in pixels
   * @param {number} [options.opacity=1] - Canvas global opacity
   */
  constructor(container, options = {}) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    if (!this.container) {
      console.warn('[ElasticMesh] Target container not found. Defaulting to body.');
      this.container = document.body;
    }

    this.options = {
      color1: options.color1 || '#4F46E5',
      color2: options.color2 || '#0EA5E9',
      image: options.image || null,
      interaction: options.interaction || 'drag',
      tilt: typeof options.tilt === 'number' ? options.tilt : 16,
      shading: typeof options.shading === 'number' ? options.shading : 1,
      gridRows: options.gridRows || 32,
      gridCols: options.gridCols || 48,
      elasticity: options.elasticity || 0.085,
      damping: options.damping || 0.88,
      pullForce: options.pullForce || 1.8,
      radius: options.radius || 120,
      opacity: typeof options.opacity === 'number' ? options.opacity : 1,
      ...options
    };

    // Parse Colors
    this.c1 = this.parseColor(this.options.color1);
    this.c2 = this.parseColor(this.options.color2);

    // Image texture if provided
    this.textureImg = null;
    this.isTextureLoaded = false;
    if (this.options.image) {
      this.loadTexture(this.options.image);
    }

    // Canvas Setup
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'elastic-mesh-canvas';
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.position = 'absolute';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.canvas.style.pointerEvents = this.options.interaction === 'none' ? 'none' : 'auto';
    this.canvas.style.opacity = this.options.opacity;

    // Ensure container has positioning context
    const containerPosition = window.getComputedStyle(this.container).position;
    if (containerPosition === 'static') {
      this.container.style.position = 'relative';
    }
    this.container.appendChild(this.canvas);

    this.ctx = this.canvas.getContext('2d', { alpha: true });

    // Interaction & Animation State
    this.width = 0;
    this.height = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.mouse = {
      x: -9999,
      y: -9999,
      prevX: -9999,
      prevY: -9999,
      vx: 0,
      vy: 0,
      isDown: false,
      targetTiltX: 0,
      targetTiltY: 0,
      currentTiltX: 0,
      currentTiltY: 0
    };

    this.grid = [];
    this.animationFrameId = null;
    this.isDestroyed = false;
    this.time = 0;

    // Bind listeners
    this.handleResize = this.handleResize.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);
    this.render = this.render.bind(this);

    this.init();
  }

  parseColor(hexOrRgb) {
    if (!hexOrRgb) return { r: 79, g: 70, b: 229 };
    if (hexOrRgb.startsWith('#')) {
      let c = hexOrRgb.substring(1);
      if (c.length === 3) {
        c = c.split('').map(x => x + x).join('');
      }
      const num = parseInt(c, 16);
      return {
        r: (num >> 16) & 255,
        g: (num >> 8) & 255,
        b: num & 255
      };
    }
    const m = hexOrRgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (m) {
      return {
        r: parseInt(m[1], 10),
        g: parseInt(m[2], 10),
        b: parseInt(m[3], 10)
      };
    }
    return { r: 79, g: 70, b: 229 };
  }

  loadTexture(url) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.textureImg = img;
      this.isTextureLoaded = true;
    };
    img.src = url;
  }

  init() {
    this.handleResize();
    window.addEventListener('resize', this.handleResize, { passive: true });

    // Track on canvas and window for smooth continuous interaction
    this.canvas.addEventListener('pointerdown', this.handlePointerDown, { passive: true });
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('pointerup', this.handlePointerUp, { passive: true });
    this.canvas.addEventListener('pointerleave', this.handlePointerLeave, { passive: true });

    // Ambient floating displacement for organic wave motion
    this.startAnimation();
  }

  initGrid() {
    const cols = this.options.gridCols;
    const rows = this.options.gridRows;
    this.grid = [];

    const cellW = this.width / (cols - 1);
    const cellH = this.height / (rows - 1);

    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        const ox = c * cellW;
        const oy = r * cellH;
        row.push({
          ox, // Original X
          oy, // Original Y
          oz: 0, // Original Z depth
          x: ox,
          y: oy,
          z: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          u: c / (cols - 1),
          v: r / (rows - 1),
          pinned: (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) && false
        });
      }
      this.grid.push(row);
    }
  }

  handleResize() {
    if (this.isDestroyed) return;
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(rect.width || window.innerWidth, 100);
    this.height = Math.max(rect.height || window.innerHeight, 100);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.initGrid();
  }

  getPointerPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      normalizedX: ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1,
      normalizedY: ((e.clientY - rect.top) / (rect.height || 1)) * 2 - 1
    };
  }

  handlePointerDown(e) {
    const pos = this.getPointerPos(e);
    this.mouse.isDown = true;
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
    this.mouse.prevX = pos.x;
    this.mouse.prevY = pos.y;

    // Apply immediate ripple impulse at click position
    this.applyImpulse(pos.x, pos.y, 45, 120);
  }

  handlePointerMove(e) {
    const pos = this.getPointerPos(e);
    const rect = this.canvas.getBoundingClientRect();

    // Check if pointer is near container or if dragging
    const isInside = (
      e.clientX >= rect.left - 50 &&
      e.clientX <= rect.right + 50 &&
      e.clientY >= rect.top - 50 &&
      e.clientY <= rect.bottom + 50
    );

    if (isInside || this.mouse.isDown) {
      if (this.mouse.prevX !== -9999) {
        this.mouse.vx = pos.x - this.mouse.prevX;
        this.mouse.vy = pos.y - this.mouse.prevY;
      }
      this.mouse.prevX = pos.x;
      this.mouse.prevY = pos.y;
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;

      // 3D Tilt calculation
      if (this.options.tilt > 0) {
        this.mouse.targetTiltX = -pos.normalizedY * (this.options.tilt * 0.015);
        this.mouse.targetTiltY = pos.normalizedX * (this.options.tilt * 0.015);
      }

      // Drag/Hover interaction
      const canInteract = (this.options.interaction === 'drag' && this.mouse.isDown) ||
                          (this.options.interaction === 'hover') ||
                          (this.options.interaction === 'all');

      if (canInteract) {
        const pull = this.mouse.isDown ? this.options.pullForce * 1.5 : this.options.pullForce * 0.7;
        const radius = this.mouse.isDown ? this.options.radius * 1.3 : this.options.radius;
        this.applyDeformation(pos.x, pos.y, this.mouse.vx * pull, this.mouse.vy * pull, radius);
      }
    }
  }

  handlePointerUp() {
    this.mouse.isDown = false;
    this.mouse.vx = 0;
    this.mouse.vy = 0;
  }

  handlePointerLeave() {
    if (!this.mouse.isDown) {
      this.mouse.targetTiltX = 0;
      this.mouse.targetTiltY = 0;
    }
  }

  applyImpulse(cx, cy, strength, radius) {
    const rows = this.options.gridRows;
    const cols = this.options.gridCols;
    const r2 = radius * radius;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const node = this.grid[r][c];
        const dx = node.x - cx;
        const dy = node.y - cy;
        const dist2 = dx * dx + dy * dy;

        if (dist2 < r2) {
          const factor = Math.cos((Math.sqrt(dist2) / radius) * (Math.PI / 2));
          node.vz += strength * factor;
          node.vx += (dx / (Math.sqrt(dist2) || 1)) * strength * 0.4 * factor;
          node.vy += (dy / (Math.sqrt(dist2) || 1)) * strength * 0.4 * factor;
        }
      }
    }
  }

  applyDeformation(cx, cy, fx, fy, radius) {
    const rows = this.options.gridRows;
    const cols = this.options.gridCols;
    const r2 = radius * radius;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const node = this.grid[r][c];
        const dx = node.ox - cx;
        const dy = node.oy - cy;
        const dist2 = dx * dx + dy * dy;

        if (dist2 < r2) {
          const factor = Math.cos((Math.sqrt(dist2) / radius) * (Math.PI / 2));
          node.vx += fx * factor * 0.4;
          node.vy += fy * factor * 0.4;
          node.vz += Math.hypot(fx, fy) * factor * 0.8;
        }
      }
    }
  }

  updatePhysics() {
    const rows = this.options.gridRows;
    const cols = this.options.gridCols;
    const k = this.options.elasticity;
    const damping = this.options.damping;

    this.time += 0.02;

    // Smooth tilt lerp
    this.mouse.currentTiltX += (this.mouse.targetTiltX - this.mouse.currentTiltX) * 0.08;
    this.mouse.currentTiltY += (this.mouse.targetTiltY - this.mouse.currentTiltY) * 0.08;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const node = this.grid[r][c];

        // Ambient fluid wave undulation
        const waveZ = Math.sin(node.u * 4 + this.time) * Math.cos(node.v * 4 + this.time * 0.8) * 4;

        // Spring force pulling back to original coordinates
        const fx = (node.ox - node.x) * k;
        const fy = (node.oy - node.y) * k;
        const fz = ((node.oz + waveZ) - node.z) * k;

        // Structural neighbor spring coupling for cloth/elastic lattice feel
        let neighborFx = 0;
        let neighborFy = 0;
        let neighborFz = 0;

        if (c > 0) {
          const left = this.grid[r][c - 1];
          neighborFx += (left.x - node.x) * (k * 0.15);
          neighborFy += (left.y - node.y) * (k * 0.15);
          neighborFz += (left.z - node.z) * (k * 0.15);
        }
        if (c < cols - 1) {
          const right = this.grid[r][c + 1];
          neighborFx += (right.x - node.x) * (k * 0.15);
          neighborFy += (right.y - node.y) * (k * 0.15);
          neighborFz += (right.z - node.z) * (k * 0.15);
        }
        if (r > 0) {
          const top = this.grid[r - 1][c];
          neighborFx += (top.x - node.x) * (k * 0.15);
          neighborFy += (top.y - node.y) * (k * 0.15);
          neighborFz += (top.z - node.z) * (k * 0.15);
        }
        if (r < rows - 1) {
          const btm = this.grid[r + 1][c];
          neighborFx += (btm.x - node.x) * (k * 0.15);
          neighborFy += (btm.y - node.y) * (k * 0.15);
          neighborFz += (btm.z - node.z) * (k * 0.15);
        }

        node.vx = (node.vx + fx + neighborFx) * damping;
        node.vy = (node.vy + fy + neighborFy) * damping;
        node.vz = (node.vz + fz + neighborFz) * damping;

        node.x += node.vx;
        node.y += node.vy;
        node.z += node.vz;
      }
    }
  }

  // 3D perspective projection with tilt
  project(x, y, z) {
    const tiltX = this.mouse.currentTiltX;
    const tiltY = this.mouse.currentTiltY;

    // Centered coordinates
    const cx = this.width / 2;
    const cy = this.height / 2;
    let rx = x - cx;
    let ry = y - cy;
    let rz = z;

    // Rotate Y (tiltY)
    const cosY = Math.cos(tiltY);
    const sinY = Math.sin(tiltY);
    const x1 = rx * cosY + rz * sinY;
    const z1 = -rx * sinY + rz * cosY;

    // Rotate X (tiltX)
    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);
    const y2 = ry * cosX - z1 * sinX;
    const z2 = ry * sinX + z1 * cosX;

    // Perspective depth division
    const fov = 900;
    const scale = fov / (fov + z2);

    return {
      x: cx + x1 * scale,
      y: cy + y2 * scale,
      z: z2,
      scale
    };
  }

  render() {
    if (this.isDestroyed) return;

    this.updatePhysics();

    const ctx = this.ctx;
    const rows = this.options.gridRows;
    const cols = this.options.gridCols;
    const shadingStrength = this.options.shading;

    ctx.clearRect(0, 0, this.width, this.height);

    // Light source vector for shading (upper-left light)
    const lx = -0.577;
    const ly = -0.577;
    const lz = 0.577;

    // Draw mesh quad grid
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const n00 = this.grid[r][c];
        const n10 = this.grid[r][c + 1];
        const n11 = this.grid[r + 1][c + 1];
        const n01 = this.grid[r + 1][c];

        const p00 = this.project(n00.x, n00.y, n00.z);
        const p10 = this.project(n10.x, n10.y, n10.z);
        const p11 = this.project(n11.x, n11.y, n11.z);
        const p01 = this.project(n01.x, n01.y, n01.z);

        // Calculate surface normal for shading
        const v1x = n10.x - n00.x;
        const v1y = n10.y - n00.y;
        const v1z = n10.z - n00.z;

        const v2x = n01.x - n00.x;
        const v2y = n01.y - n00.y;
        const v2z = n01.z - n00.z;

        // Cross product v1 x v2
        let nx = v1y * v2z - v1z * v2y;
        let ny = v1z * v2x - v1x * v2z;
        let nz = v1x * v2y - v1y * v2x;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;

        // Dot product with light
        const dot = Math.max(0, nx * lx + ny * ly + nz * lz);
        const diffuse = 0.5 + 0.5 * dot;

        // Specular highlight
        const spec = Math.pow(dot, 16) * 0.35 * shadingStrength;

        // Color interpolation based on UV and depth
        const u = (n00.u + n11.u) * 0.5;
        const v = (n00.v + n11.v) * 0.5;

        let cr = Math.round(this.c1.r + (this.c2.r - this.c1.r) * u);
        let cg = Math.round(this.c1.g + (this.c2.g - this.c1.g) * u);
        let cb = Math.round(this.c1.b + (this.c2.b - this.c1.b) * u);

        // Apply Shading
        if (shadingStrength > 0) {
          const shade = 1 + (diffuse - 0.75) * shadingStrength * 0.6;
          cr = Math.min(255, Math.max(0, Math.round(cr * shade + spec * 255)));
          cg = Math.min(255, Math.max(0, Math.round(cg * shade + spec * 255)));
          cb = Math.min(255, Math.max(0, Math.round(cb * shade + spec * 255)));
        }

        // Draw quad polygon
        ctx.beginPath();
        ctx.moveTo(p00.x, p00.y);
        ctx.lineTo(p10.x, p10.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.lineTo(p01.x, p01.y);
        ctx.closePath();

        ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
        ctx.fill();

        // Subtle wireframe grid lines for modern high-tech mesh aesthetics
        ctx.strokeStyle = `rgba(${Math.min(255, cr + 40)}, ${Math.min(255, cg + 40)}, ${Math.min(255, cb + 40)}, 0.18)`;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }

    // Optional texture overlay if image was provided
    if (this.textureImg && this.isTextureLoaded) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.drawImage(this.textureImg, 0, 0, this.width, this.height);
      ctx.restore();
    }

    this.animationFrameId = requestAnimationFrame(this.render);
  }

  startAnimation() {
    if (!this.animationFrameId) {
      this.animationFrameId = requestAnimationFrame(this.render);
    }
  }

  stopAnimation() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Update parameters dynamically (e.g. colors, tilt, shading, image)
   */
  updateOptions(newOptions = {}) {
    Object.assign(this.options, newOptions);
    if (newOptions.color1) this.c1 = this.parseColor(newOptions.color1);
    if (newOptions.color2) this.c2 = this.parseColor(newOptions.color2);
    if (newOptions.image !== undefined) {
      if (newOptions.image) {
        this.loadTexture(newOptions.image);
      } else {
        this.textureImg = null;
        this.isTextureLoaded = false;
      }
    }
    if (newOptions.opacity !== undefined) {
      this.canvas.style.opacity = newOptions.opacity;
    }
  }

  destroy() {
    this.isDestroyed = true;
    this.stopAnimation();

    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointerleave', this.handlePointerLeave);

    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
  }
}

export default ElasticMesh;
