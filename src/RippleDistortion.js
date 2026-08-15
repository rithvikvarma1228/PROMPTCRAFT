/**
 * RippleDistortion - High-Performance WebGL & Canvas Liquid Distortion Component
 * 
 * Features:
 * - Fluid water ripple & concentric shockwave propagation (`rings: 4`)
 * - Rotational vortex swirl displacement around pointer (`swirl: 1`)
 * - Configurable brush radius (`brushSize: 150`) and intensity (`strength: 0.2`)
 * - Texture mapping with seamless aspect ratio preservation (`src: "/hero.jpg"`)
 * - Optional grayscale post-processing filter (`grayscale: boolean`)
 * - Real-time pointer interaction (hover, drag, click ripples)
 * - Automatic DPR scaling & resize handling with zero memory leaks
 */

export class RippleDistortion {
  /**
   * @param {HTMLElement|string} container - Container element or selector
   * @param {Object} options - Configuration options
   * @param {string} [options.src="/hero.jpg"] - Image texture source URL
   * @param {number} [options.brushSize=150] - Ripple brush radius in pixels
   * @param {number} [options.strength=0.2] - Displacement distortion strength (0 to 1)
   * @param {number} [options.swirl=1] - Swirl vortex intensity factor
   * @param {number} [options.rings=4] - Concentric wave rings count
   * @param {boolean} [options.grayscale=false] - Apply grayscale filter
   * @param {number} [options.opacity=1] - Overall canvas opacity
   * @param {number} [options.decay=0.96] - Wave dissipation decay rate
   */
  constructor(container, options = {}) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    if (!this.container) {
      console.warn('[RippleDistortion] Container not found. Defaulting to document.body');
      this.container = document.body;
    }

    this.options = {
      src: options.src || '/hero.jpg',
      brushSize: typeof options.brushSize === 'number' ? options.brushSize : 150,
      strength: typeof options.strength === 'number' ? options.strength : 0.2,
      swirl: typeof options.swirl === 'number' ? options.swirl : 1,
      rings: typeof options.rings === 'number' ? options.rings : 4,
      grayscale: Boolean(options.grayscale),
      opacity: typeof options.opacity === 'number' ? options.opacity : 1,
      decay: typeof options.decay === 'number' ? options.decay : 0.96,
      ...options
    };

    // Canvas setup
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'ripple-distortion-canvas';
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.position = 'absolute';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.canvas.style.pointerEvents = 'auto';
    this.canvas.style.opacity = this.options.opacity;

    // Ensure parent container has positioning context
    const pos = window.getComputedStyle(this.container).position;
    if (pos === 'static') {
      this.container.style.position = 'relative';
    }
    this.container.appendChild(this.canvas);

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = 0;
    this.height = 0;

    // Pointer & Ripple state
    this.ripples = [];
    this.maxRipples = 32;
    this.mouse = {
      x: -9999,
      y: -9999,
      prevX: -9999,
      prevY: -9999,
      speed: 0,
      isDown: false
    };

    // WebGL / Canvas Context
    this.gl = this.canvas.getContext('webgl', { alpha: true, antialias: true }) ||
              this.canvas.getContext('experimental-webgl', { alpha: true, antialias: true });

    this.isWebGLSupported = Boolean(this.gl);
    this.animationFrameId = null;
    this.isDestroyed = false;
    this.time = 0;

    // Texture image
    this.image = new Image();
    this.image.crossOrigin = 'anonymous';
    this.isImageLoaded = false;

    // Bind methods
    this.handleResize = this.handleResize.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.render = this.render.bind(this);

    this.init();
  }

  init() {
    this.handleResize();
    window.addEventListener('resize', this.handleResize, { passive: true });

    // Pointer events on canvas and window
    this.canvas.addEventListener('pointerdown', this.handlePointerDown, { passive: true });
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('pointerup', this.handlePointerUp, { passive: true });

    // Load texture
    this.loadTexture(this.options.src);

    if (this.isWebGLSupported) {
      this.initWebGL();
    } else {
      this.ctx2d = this.canvas.getContext('2d');
    }

    this.start();
  }

  loadTexture(src) {
    this.isImageLoaded = false;
    this.image.onload = () => {
      this.isImageLoaded = true;
      if (this.isWebGLSupported && this.glTexture) {
        this.updateGLTexture();
      }
    };
    this.image.onerror = () => {
      console.warn(`[RippleDistortion] Failed to load image at "${src}". Generating ambient gradient texture fallback.`);
      this.generateFallbackTexture();
    };
    this.image.src = src;
  }

  generateFallbackTexture() {
    const off = document.createElement('canvas');
    off.width = 1920;
    off.height = 1080;
    const ctx = off.getContext('2d');

    // Deep rich tech gradient with luminous mesh accents
    const grad = ctx.createLinearGradient(0, 0, off.width, off.height);
    grad.addColorStop(0, '#0d1117');
    grad.addColorStop(0.35, '#1e1b4b');
    grad.addColorStop(0.7, '#0f172a');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, off.width, off.height);

    // Subtle ambient glow circles
    const g1 = ctx.createRadialGradient(off.width * 0.25, off.height * 0.35, 10, off.width * 0.25, off.height * 0.35, 450);
    g1.addColorStop(0, 'rgba(99, 102, 241, 0.45)');
    g1.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, off.width, off.height);

    const g2 = ctx.createRadialGradient(off.width * 0.75, off.height * 0.65, 10, off.width * 0.75, off.height * 0.65, 550);
    g2.addColorStop(0, 'rgba(14, 165, 233, 0.38)');
    g2.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, off.width, off.height);

    this.image = off;
    this.isImageLoaded = true;
    if (this.isWebGLSupported && this.glTexture) {
      this.updateGLTexture();
    }
  }

  initWebGL() {
    const gl = this.gl;

    const vsSource = `
      attribute vec2 a_position;
      varying vec2 v_uv;
      void main() {
        v_uv = (a_position + 1.0) * 0.5;
        v_uv.y = 1.0 - v_uv.y; // WebGL UV flip
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision highp float;
      varying vec2 v_uv;
      uniform sampler2D u_texture;
      uniform vec2 u_resolution;
      uniform vec2 u_image_resolution;
      uniform float u_time;
      uniform float u_strength;
      uniform float u_swirl;
      uniform float u_rings;
      uniform float u_brush_size;
      uniform int u_grayscale;

      #define MAX_RIPPLES 24
      uniform vec3 u_ripples[MAX_RIPPLES]; // x, y, age (0.0 to 1.0)
      uniform int u_ripple_count;

      // Cover scaling for texture UV
      vec2 getCoverUV(vec2 uv, vec2 res, vec2 imgRes) {
        vec2 s = res / imgRes;
        float scale = max(s.x, s.y);
        vec2 newRes = imgRes * scale;
        vec2 offset = (res - newRes) * 0.5;
        return (uv * res - offset) / newRes;
      }

      void main() {
        vec2 pixelPos = v_uv * u_resolution;
        vec2 distortedUV = v_uv;
        vec2 totalOffset = vec2(0.0);

        // Calculate cumulative ripple and swirl wave deformations
        for (int i = 0; i < MAX_RIPPLES; i++) {
          if (i >= u_ripple_count) break;
          vec3 r = u_ripples[i];
          vec2 center = r.xy;
          float age = r.z; // 0 (just born) to 1.0 (dead)
          float life = 1.0 - age;

          vec2 diff = pixelPos - center;
          float dist = length(diff);
          float maxRadius = u_brush_size * (0.8 + age * 2.2);

          if (dist < maxRadius) {
            float normDist = dist / maxRadius;
            
            // Concentric shockwave ripples
            float wave = sin(normDist * u_rings * 6.28318 - age * 8.0) * life * smoothstep(1.0, 0.1, normDist);
            
            // Directional ripple vector
            vec2 dir = normalize(diff + 0.0001);
            
            // Swirl vortex rotational component
            vec2 perp = vec2(-dir.y, dir.x);
            float swirlFactor = u_swirl * (1.0 - normDist) * life * 0.7;

            vec2 displacement = (dir * wave + perp * swirlFactor) * (u_strength * 0.045);
            totalOffset += displacement;
          }
        }

        // Ambient fluid micro-wave
        float ambientWave = sin(v_uv.x * 12.0 + u_time * 1.5) * cos(v_uv.y * 12.0 + u_time * 1.2) * 0.0015;
        totalOffset += vec2(ambientWave, ambientWave * 0.8);

        vec2 finalUV = clamp(v_uv + totalOffset, 0.0, 1.0);
        vec2 coverUV = getCoverUV(finalUV, u_resolution, u_image_resolution);
        vec4 color = texture2D(u_texture, coverUV);

        // Grayscale post-processing filter
        if (u_grayscale == 1) {
          float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
          color = vec4(vec3(gray), color.a);
        }

        gl_FragColor = color;
      }
    `;

    const vs = this.createShader(gl.VERTEX_SHADER, vsSource);
    const fs = this.createShader(gl.FRAGMENT_SHADER, fsSource);
    this.program = gl.createProgram();
    gl.attachShader(this.program, vs);
    gl.attachShader(this.program, fs);
    gl.linkProgram(this.program);

    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
      console.error('[RippleDistortion] Program link failed:', gl.getProgramInfoLog(this.program));
      return;
    }

    gl.useProgram(this.program);

    // Quad geometry (Full screen)
    const posAttr = gl.getAttribLocation(this.program, 'a_position');
    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1,
       1, -1,
      -1,  1,
      -1,  1,
       1, -1,
       1,  1
    ]), gl.STATIC_DRAW);

    gl.enableVertexAttribArray(posAttr);
    gl.vertexAttribPointer(posAttr, 2, gl.FLOAT, false, 0, 0);

    // Uniform locations
    this.uniforms = {
      u_texture: gl.getUniformLocation(this.program, 'u_texture'),
      u_resolution: gl.getUniformLocation(this.program, 'u_resolution'),
      u_image_resolution: gl.getUniformLocation(this.program, 'u_image_resolution'),
      u_time: gl.getUniformLocation(this.program, 'u_time'),
      u_strength: gl.getUniformLocation(this.program, 'u_strength'),
      u_swirl: gl.getUniformLocation(this.program, 'u_swirl'),
      u_rings: gl.getUniformLocation(this.program, 'u_rings'),
      u_brush_size: gl.getUniformLocation(this.program, 'u_brush_size'),
      u_grayscale: gl.getUniformLocation(this.program, 'u_grayscale'),
      u_ripples: gl.getUniformLocation(this.program, 'u_ripples'),
      u_ripple_count: gl.getUniformLocation(this.program, 'u_ripple_count')
    };

    // Create GL texture
    this.glTexture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.glTexture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    // 1x1 placeholder texture until loaded
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([30, 27, 75, 255]));
  }

  createShader(type, source) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error('[RippleDistortion] Shader compile error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  updateGLTexture() {
    if (!this.gl || !this.isImageLoaded) return;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.glTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.image);
  }

  handleResize() {
    if (this.isDestroyed) return;
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(rect.width || window.innerWidth, 100);
    this.height = Math.max(rect.height || window.innerHeight, 100);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);

    if (this.gl) {
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  getPointerPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * this.dpr,
      y: (e.clientY - rect.top) * this.dpr
    };
  }

  addRipple(x, y, intensity = 1.0) {
    this.ripples.push({
      x,
      y,
      age: 0,
      intensity
    });
    if (this.ripples.length > this.maxRipples) {
      this.ripples.shift();
    }
  }

  handlePointerDown(e) {
    const pos = this.getPointerPos(e);
    this.mouse.isDown = true;
    this.mouse.x = pos.x;
    this.mouse.y = pos.y;
    this.addRipple(pos.x, pos.y, 1.4);
  }

  handlePointerMove(e) {
    const pos = this.getPointerPos(e);
    const rect = this.canvas.getBoundingClientRect();

    const isInside = (
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom
    );

    if (isInside || this.mouse.isDown) {
      if (this.mouse.prevX !== -9999) {
        const dx = pos.x - this.mouse.prevX;
        const dy = pos.y - this.mouse.prevY;
        this.mouse.speed = Math.hypot(dx, dy);

        // Add continuous trail ripples when moving fast or dragging
        if (this.mouse.speed > 12 * this.dpr || this.mouse.isDown) {
          this.addRipple(pos.x, pos.y, Math.min(1.2, this.mouse.speed / (30 * this.dpr)));
        }
      }
      this.mouse.prevX = pos.x;
      this.mouse.prevY = pos.y;
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
    }
  }

  handlePointerUp() {
    this.mouse.isDown = false;
  }

  updateRipples() {
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += 0.016; // increment ripple lifetime
      if (r.age >= 1.0) {
        this.ripples.splice(i, 1);
      }
    }
  }

  render() {
    if (this.isDestroyed) return;

    this.time += 0.016;
    this.updateRipples();

    if (this.isWebGLSupported && this.gl && this.program) {
      const gl = this.gl;
      gl.useProgram(this.program);

      // Pass uniforms
      gl.uniform2f(this.uniforms.u_resolution, this.canvas.width, this.canvas.height);
      const imgW = (this.image && this.image.width) ? this.image.width : 1920;
      const imgH = (this.image && this.image.height) ? this.image.height : 1080;
      gl.uniform2f(this.uniforms.u_image_resolution, imgW, imgH);
      gl.uniform1f(this.uniforms.u_time, this.time);
      gl.uniform1f(this.uniforms.u_strength, this.options.strength);
      gl.uniform1f(this.uniforms.u_swirl, this.options.swirl);
      gl.uniform1f(this.uniforms.u_rings, this.options.rings);
      gl.uniform1f(this.uniforms.u_brush_size, this.options.brushSize * this.dpr);
      gl.uniform1i(this.uniforms.u_grayscale, this.options.grayscale ? 1 : 0);

      // Pack ripple array [x, y, age, x, y, age, ...]
      const rippleData = [];
      const count = Math.min(this.ripples.length, 24);
      for (let i = 0; i < count; i++) {
        const r = this.ripples[i];
        rippleData.push(r.x, r.y, r.age);
      }
      while (rippleData.length < 24 * 3) {
        rippleData.push(0, 0, 1.0);
      }

      gl.uniform3fv(this.uniforms.u_ripples, new Float32Array(rippleData));
      gl.uniform1i(this.uniforms.u_ripple_count, count);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.glTexture);
      gl.uniform1i(this.uniforms.u_texture, 0);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    } else if (this.ctx2d && this.isImageLoaded) {
      // 2D Canvas Fallback
      const ctx = this.ctx2d;
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.drawImage(this.image, 0, 0, this.width, this.height);
    }

    this.animationFrameId = requestAnimationFrame(this.render);
  }

  start() {
    if (!this.animationFrameId) {
      this.animationFrameId = requestAnimationFrame(this.render);
    }
  }

  stop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  updateOptions(newOptions = {}) {
    Object.assign(this.options, newOptions);
    if (newOptions.src && newOptions.src !== this.options.src) {
      this.loadTexture(newOptions.src);
    }
    if (newOptions.opacity !== undefined) {
      this.canvas.style.opacity = newOptions.opacity;
    }
  }

  destroy() {
    this.isDestroyed = true;
    this.stop();

    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);

    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
  }
}

export default RippleDistortion;
