// A single field covers both the photographic halftone and the quieter side dots.
// Positions and travel paths are sampled once per layout, never during a scroll.
const clamp = n => Math.max(0, Math.min(1, n));
const STRIDE = 12; // path (x, y, dx, dy), style (bend, radius, alpha, depth), timing (start, rate) x 2
function smooth(from, to, value) {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

function sampleField(img, box, width, height, scale, software) {
  // Repeatable paths keep the dots in place on refresh and when scrolling back up.
  let seed = 827;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Bound work on the 2D path independently of the device's pixel density.
  const pitch = Math.max(2, Math.round(2.4 * scale), software
    ? Math.ceil(box.height * scale / 285)
    : Math.round(box.height * scale / 320));
  const cols = Math.round(box.width * scale / pitch);
  const rows = Math.round(box.height * scale / pitch);
  const source = document.createElement('canvas');
  source.width = cols;
  source.height = rows;
  const ctx = source.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, cols, rows);
  const pixels = ctx.getImageData(0, 0, cols, rows).data;
  // Align the centers to physical pixels so small dots don't blur into a wash.
  const left = Math.round(box.left * scale + pitch / 2);
  const top = Math.round(box.top * scale + pitch / 2);
  const gridLimit = software ? 22000 : 42000;
  const gap = Math.max(Math.round(scale * 6), Math.round(Math.sqrt(width * height / gridLimit)));
  const grid = Math.ceil(width / gap) * Math.ceil(height / gap);
  const points = new Float32Array((2 * cols * rows + grid) * STRIDE);
  let count = 0;

  function add(x, y, radius, alpha, background = false) {
    const dx = random() * width - x;
    const dy = random() * height - y;
    // Delays graduate down the figure. Nearby particles bend in the same direction.
    const delay = random() * 0.14 + 0.14 * y / height;
    const bend = Math.sin(y * 8 / height) * 0.6 + random() - 0.5;
    points.set([x, y, dx, dy, bend, radius, alpha, background ? 0.28 : 1,
      delay, 1 / (0.42 + random() * 0.30), random() * 0.14, 1.25 + random() * 0.75], count);
    count += STRIDE;
  }

  // Dark studio backdrop pixels contribute nothing. Bright blazer highlights
  // produce larger dots, while fine details like the glasses stay dark.
  for (let row = 0; row < rows; row++) {
    const v = (row + 0.5) / rows;
    const y = top + row * pitch;
    const hem = smooth(0.55, 0.89, v);
    const falloff = smooth(0, 0.045, v) * (1 - hem);
    if (!falloff) continue;
    // Trace the two outside edges of this row, ignoring dark gaps inside the
    // figure. Loosen the grid near the outline and along the bottom of the coat.
    const start = row * cols * 4;
    let first = 0, last = cols - 1;
    while (first < last && pixels[start + first * 4 + 1] < 36) first++;
    while (last > first && pixels[start + last * 4 + 1] < 36) last--;
    for (let col = 0; col < cols; col++) {
      const k = start + col * 4;
      const value = 0.299 * pixels[k] + 0.587 * pixels[k + 1] + 0.114 * pixels[k + 2];
      const tone = clamp((value - 25) / 202);
      if (!tone) continue;
      const x = left + col * pitch;
      const intensity = Math.sqrt(tone);
      const side = col - first < last - col ? -1 : 1;
      const edge = 1 - smooth(0, cols * 0.095, Math.min(col - first, last - col));
      const size = pitch * (0.09 + 0.42 * intensity) * (1 - 0.14 * edge - 0.18 * hem);
      const opacity = (0.15 + 0.85 * intensity) * falloff;
      const loosen = random() < Math.max(edge * 0.72, hem * 0.86) ? random() ** 2 : 0;
      const drift = loosen * cols * pitch * 0.085;
      add(x + side * drift, y + (random() - 0.5) * drift * 1.5,
        size * (1 - loosen * 0.34), opacity * (1 - loosen * 0.28));

      if (random() < edge * 0.53) {
        const distance = random() ** 2;
        const boundary = left + (side < 0 ? first : last) * pitch;
        add(boundary + side * distance * cols * pitch * 0.53,
          y + (random() - 0.5) * distance * rows * pitch * 0.3,
          size * 0.62, opacity * (1 - distance) * 0.65);
      }
    }
  }

  // Continue the dot grid across the hero. Lower its contrast near the copy
  // and let it decay into the page background well before the next section.
  const center = left + cols * pitch * 0.46;
  for (let y = gap / 2; y < height; y += gap) {
    const fade = smooth(0, 0.09, y / height) * (1 - smooth(0.63, 0.96, y / height));
    for (let x = gap / 2; x < width; x += gap) {
      const offset = Math.abs(x - center) / width;
      const light = (1 - smooth(0.06, 0.52, offset)) * fade;
      const alpha = light * (0.07 + 0.21 * random() + 0.46 * random() ** 12);
      if (alpha > 0.016) add(x, y, scale * (0.55 + random() * 0.4), alpha, true);
    }
  }
  return points.subarray(0, count);
}

// One static buffer, one draw call. Only the two progress values change per frame.
function gpuPainter(gl) {
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, `
    attribute vec4 path, style, timing;
    uniform vec2 resolution, progress;
    varying mediump vec2 dotStyle;
    void main() {
      vec2 phase = clamp((progress - timing.xz) * timing.yw, 0.0, 1.0);
      float remaining = 1.0 - phase.x;
      float spread = max(remaining * remaining, phase.y * phase.y * style.w);
      float arc = style.x * spread * (1.0 - spread);
      vec2 point = path.xy + path.zw * spread + vec2(-path.w, path.z) * arc;
      vec2 clip = (point + 0.5) / resolution * 2.0 - 1.0;
      gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
      float radius = style.y * (1.0 - min(1.0, spread * 8.0) * 0.29);
      dotStyle = vec2(radius, style.z * (1.0 - spread * 0.58));
      gl_PointSize = 2.0 * radius + 1.0;
    }`);
  attach(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying vec2 dotStyle;
    void main() {
      float edge = dotStyle.x + 0.5;
      vec2 p = (gl_PointCoord * 2.0 - 1.0) * edge;
      float coverage = clamp((edge * edge - dot(p, p)) / (2.0 * dotStyle.x), 0.0, 1.0);
      gl_FragColor = vec4(coverage * dotStyle.y);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  ['path', 'style', 'timing'].forEach((name, i) => {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
  });
  const resolution = gl.getUniformLocation(program, 'resolution');
  const progress = gl.getUniformLocation(program, 'progress');
  let count;
  return {
    upload(dots, width, height) {
      count = dots.length / STRIDE;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
      gl.bufferData(gl.ARRAY_BUFFER, dots, gl.STATIC_DRAW);
    },
    draw(entrance, scroll) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(progress, entrance, scroll);
      gl.drawArrays(gl.POINTS, 0, count);
    },
  };
}

// The same paths and antialiased dots on devices without hardware WebGL.
function canvasPainter(canvas) {
  const ctx = canvas.getContext('2d');
  const clear = new Uint32Array(Uint8Array.of(255, 255, 255, 0).buffer)[0];
  let dots, frame, words;
  function upload(points, width, height) {
    dots = points;
    frame = ctx.createImageData(width, height);
    words = new Uint32Array(frame.data.buffer);
  }

  // Splat subpixel circles into a shared alpha channel. One canvas upload per
  // frame avoids issuing thousands of separate arc/fill calls to the browser.
  function draw(entrance, scroll) {
    const { width, height } = canvas;
    words.fill(clear);
    const data = frame.data;
    for (let i = 0; i < dots.length; i += STRIDE) {
      const arrive = clamp((entrance - dots[i + 8]) * dots[i + 9]);
      const release = clamp((scroll - dots[i + 10]) * dots[i + 11]);
      // Keep the quieter background dots closer to their grid on the way out.
      const spread = Math.max((1 - arrive) ** 2, release ** 2 * dots[i + 7]);
      const arc = dots[i + 4] * spread * (1 - spread);
      const dx = dots[i + 2], dy = dots[i + 3];
      const x = dots[i] + dx * spread - dy * arc;
      const y = dots[i + 1] + dy * spread + dx * arc;
      const flying = Math.min(1, spread * 8);
      const r = dots[i + 5] * (1 - flying * 0.29);
      const alpha = dots[i + 6] * 255 * (1 - spread * 0.58);
      const edge = r + 0.5, inv = 0.5 / r;
      const x0 = Math.max(0, Math.ceil(x - edge)), x1 = Math.min(width - 1, x + edge);
      const y0 = Math.max(0, Math.ceil(y - edge)), y1 = Math.min(height - 1, y + edge);
      for (let py = y0; py <= y1; py++) {
        const line = edge * edge - (py - y) ** 2;
        let k = (py * width + x0) * 4 + 3;
        for (let px = x0; px <= x1; px++, k += 4) {
          const coverage = clamp((line - (px - x) ** 2) * inv);
          data[k] += (1 - data[k] / 255) * coverage * alpha;
        }
      }
    }
    ctx.putImageData(frame, 0, 0);
  }
  return { upload, draw };
}

export function createPortrait(canvas, photo) {
  const img = photo.querySelector('img');
  const gl = canvas.getContext('webgl', {
    alpha: true, premultipliedAlpha: true, antialias: false, depth: false,
    failIfMajorPerformanceCaveat: true,
  });
  let painter;
  let software = false;
  let lastEntrance = 0, lastScroll = 0;
  function resize() {
    const stage = canvas.getBoundingClientRect();
    const rect = photo.getBoundingClientRect();
    const maxPixels = software ? 1150000 : 3600000;
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(maxPixels / (stage.width * stage.height)));
    canvas.width = Math.round(stage.width * scale);
    canvas.height = Math.round(stage.height * scale);
    const dots = sampleField(img, {
      left: rect.left - stage.left, top: rect.top - stage.top,
      width: rect.width, height: rect.height,
    }, canvas.width, canvas.height, scale, software);
    painter.upload(dots, canvas.width, canvas.height);
  }
  function draw(entrance, scroll) {
    lastEntrance = entrance;
    lastScroll = scroll;
    // Detail returns only as the halftone settles. It clears first on scroll.
    photo.style.opacity = smooth(0.49, 0.86, entrance) * (1 - smooth(0, 0.105, scroll));
    canvas.style.opacity = 1 - smooth(0.31, 0.77, scroll);
    if (scroll < 0.77) painter.draw(entrance, scroll);
  }
  function useCanvas() {
    // A WebGL canvas can't switch context type in place.
    if (gl) {
      const replacement = canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      canvas = replacement;
    }
    software = true;
    painter = canvasPainter(canvas);
  }
  if (gl) {
    try {
      painter = gpuPainter(gl);
      canvas.addEventListener('webglcontextlost', () => {
        useCanvas();
        resize();
        draw(lastEntrance, lastScroll);
      }, { once: true });
    } catch (error) {
      console.warn('Using the 2D portrait renderer', error);
      useCanvas();
    }
  } else useCanvas();
  return { resize, draw };
}
