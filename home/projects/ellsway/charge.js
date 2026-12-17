// World coordinates follow the original artwork at 60% scale, centered on the W.
const strokes = [
  [-111, -46, 0], [-47, 18, 0], [18, -46, 1], [82, 18, 1]
];
const rand = () => Math.random() - .5;

// Sample the luminous threads once. The four flat ribbons become separate solid geometry.
// Keep the continuous lines at their own depth and spread the finer light into the foreground.
function handPoints(photo, point) {
  const buffer = document.createElement('canvas');
  const w = buffer.width = photo.naturalWidth;
  const h = buffer.height = photo.naturalHeight;
  const ctx = buffer.getContext('2d');
  ctx.drawImage(photo, 0, 0);
  const data = ctx.getImageData(0, 0, w, h).data;
  for (let row = 0; row < h; row++) {
    const y = 302 - row * .6;
    if (Math.abs(y) > 218) continue;
    for (let col = 0; col < w; col++) {
      const x = col * .6 - 864;
      const i = (row * w + col) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const intensity = Math.max((b - 27) / 180, (r - 11) / 235, (g - 54) / 340);
      if (intensity < .022) continue;
      if (Math.abs(x) < 124 && Math.abs(y) < 69) {
        const v = (65 - y) / 130;
        if (strokes.some(([a, end]) => Math.abs(x - a - v * (end - a) - 15) < 18)) continue;
        if (b < 80) continue;
      }
      if (Math.abs(x) < 210 && b < 31 && r < 35) continue;
      const side = x + Math.max(-212, Math.min(212, y * 3.5)) < 0 ? -1 : 1;
      const z = 12 * Math.sin(x * .009 + y * .052) - 22 + intensity * 12;
      point(x, y, z, side, intensity);
    }
  }
  buffer.width = buffer.height = 0;
}

// Trace the faint edges of the palm and fingertips that disappear into the green halo.
// Each strand curves in depth, with the opposite hand rotated half a turn.
function filaments(THREE, point) {
  const curves = [
    [[-900,84],[-565,58],[-375,36],[-255,27],[-135,-26],[-65,-38],[-18,-32],[10,-49],[-2,-58],[-76,-64],[-133,-98],[-225,-110]],
    [[-900,-72],[-560,-49],[-399,-27],[-308,-46],[-237,-110],[-128,-156],[-22,-182],[104,-194],[197,-183],[200,-173],[150,-158],[47,-146],[-40,-133],[-100,-120]],
    [[-900,9],[-660,-14],[-466,-8],[-330,-35],[-198,-82],[-99,-122],[18,-128],[80,-103],[152,-68],[156,-76],[113,-110],[58,-145],[-46,-156],[-137,-138]],
    [[-675,27],[-470,34],[-321,-23],[-198,-101],[-92,-150],[10,-141],[94,-116],[153,-83],[139,-107],[84,-148],[17,-170],[-117,-158],[-211,-125]],
    [[-900,-42],[-620,27],[-415,-2],[-268,-75],[-161,-121],[-71,-119],[14,-135],[98,-161],[186,-173],[181,-182],[79,-181],[-38,-164],[-160,-134]]
  ];
  for (const side of [1, -1]) {
    for (const path of curves) {
      for (let layer = 0; layer < 4; layer++) {
        const curve = new THREE.CatmullRomCurve3(path.map(([x, y]) =>
          new THREE.Vector3(side * (x + rand() * layer * 6),
            side * (y + rand() * layer * 9), -8 + 38 * Math.sin(.012 * x + layer))
        ));
        const samples = curve.getSpacedPoints(Math.ceil(curve.getLength() * 1.5));
        for (const p of samples) point(p.x, p.y, p.z, -side, layer ? .13 : .38);
      }
    }
  }
}

const uniformsGLSL = `
  uniform float uTime, uPixel, uScroll, uPulse, uPower;
  float enter() { return smoothstep(.22, .38, uScroll); }
  float exitWave() { return smoothstep(.58, .83, uScroll); }
  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * .1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float pixelBreak(vec2 p) {
    return .55 * hash(floor(p / vec2(4., 3.))) + .45 * clamp(length(p) / 150., 0., 1.);
  }
`;

const vertex = uniformsGLSL + `
  attribute vec3 params;
  varying vec3 vLight;
  varying float vCore;
  void main() {
    float kind = params.x, strength = params.y, seed = params.z;
    float fade = exitWave();
    vec3 p = position;
    float side = sign(kind);
    float radius = 2.;
    float alpha = 1.;
    vec3 color = vec3(.3, 1., .44);
    vCore = 0.;
    float noise = hash(position.yx);
    if (abs(kind) == 1.) {
      // Both arms approach along the x axis and arc up/down as their fingertips meet.
      float arrive = 1. - smoothstep(.055, .32, uScroll);
      float wave = sin(p.x * .012 + uTime * 1.25 + p.z * .017);
      float d = abs(p.x);
      float current = .5 + .5 * cos(d * .020 + uTime * 2.6 + p.y * .019);
      float power = exp(-abs(d - uPulse) * .012);
      float scatter = smoothstep(.22 + .46 * seed - d * .00031, 1., fade);
      p.x += side * (arrive * (940. + 90. * noise) + scatter * (80. + 530. * seed));
      p.y += side * arrive * 95. + wave * (4. + uPower * 8.) + scatter * (noise - .5) * 550.;
      p.z += 12. * wave + scatter * (seed - .4) * 960.;
      radius = 1.85 + .35 * current + .72 * power + scatter * 2.;
      alpha = (.065 + strength * .57) * (.43 + .42 * current + .85 * power);
      alpha *= smoothstep(0., .18, uScroll) * (1. - smoothstep(.26, .96, fade));
      color = mix(vec3(.035, .71, .20), vec3(.74, 1., .72), min(1., strength + power));
      if (seed > .994) { radius *= 5.; alpha *= 1.5; }
    } else if (kind == 2.) {
      // Matching particles leave the edges of the solid strokes during the dissolve.
      float start = 1. - pixelBreak(p.xy);
      float t = smoothstep(start - .075, start + .55, fade);
      p.x += (noise - .5) * 850. * t;
      p.y += (seed - .46) * 675. * t;
      p.z += t * (strength - .26) * 970.;
      alpha = smoothstep(.01, .12, fade) * sin(t * 3.141592) * (1. - smoothstep(.67, 1., fade));
      radius = 2.5 + seed * 4.;
      color = mix(vec3(.38, 1., .26), vec3(1., 1., .52), strength);
      vCore = 1.;
    } else {
      // Free specks have a much larger depth range than the threads.
      p.y += 22. * sin(uTime * .37 + seed * 55.);
      p.x += 17. * cos(uTime * .41 + noise * 49.);
      float shimmer = .5 + .5 * sin(uTime * 1.6 + 240. * seed);
      float power = exp(-abs(length(p.xy) - uPulse) * .008);
      alpha = (.18 + .82 * shimmer + power) * strength * smoothstep(.01, .21, uScroll)
              * (1. - smoothstep(.45, 1., fade));
      radius = .8 + 3.5 * seed + 5. * power;
      color = mix(vec3(.05, .85, .25), vec3(.92, 1., .48), noise);
    }
    vec4 view = modelViewMatrix * vec4(p, 1.);
    gl_PointSize = clamp(radius * uPixel * 1300. / -view.z, 1., 24.);
    gl_Position = projectionMatrix * view;
    vLight = color * alpha;
  }
`;

const fragment = `
  varying vec3 vLight;
  varying float vCore;
  void main() {
    vec2 p = gl_PointCoord - .5;
    float falloff = mix(exp(-dot(p,p) * 14.), 1., vCore);
    gl_FragColor = vec4(vLight * falloff, 1.);
  }
`;

function particles(THREE, uniforms, photo) {
  const positions = [], params = [];
  function point(x, y, z, kind, strength) {
    positions.push(x, y, z);
    params.push(kind, strength, Math.random());
  }
  handPoints(photo, point);
  filaments(THREE, point);
  for (let i = 0; i < 3200; i++) point(rand() * 1980, rand() * 1350, rand() * 860, 0, Math.random() ** 2);
  for (const [a, b] of strokes) {
    for (let i = 0; i < 850; i++) {
      const v = Math.random();
      point(a + (b - a) * v + Math.random() * 30, 65 - v * 130, 25, 2, Math.random());
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('params', new THREE.Float32BufferAttribute(params, 3));
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending
  });
  return new THREE.Points(geometry, material);
}

function symbol(THREE, uniforms) {
  const mark = new THREE.Group();
  for (const [a, b, front] of strokes) {
    const shape = new THREE.Shape();
    shape.moveTo(a, 65);
    shape.lineTo(a + 30, 65);
    shape.lineTo(b + 30, -65);
    shape.lineTo(b, -65);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 7, bevelThickness: 1.1, bevelSize: .8, bevelSegments: 3
    });
    const material = new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uFront: { value: front } },
      vertexShader: `
        varying vec3 n, p;
        void main() {
          p = position;
          n = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: uniformsGLSL + `
        uniform float uFront;
        varying vec3 n, p;
        void main() {
          float cutoff = pixelBreak(p.xy);
          float life = min(enter() * 1.45 - length(p.xy) / 330., 1. - exitWave());
          if (life < cutoff) discard;
          float shine = pow(.5 + .5 * sin(p.x * .024 + p.y * .011 - uTime * 1.65), 12.);
          vec3 base = mix(vec3(.35, .71, .14), vec3(.89, .97, .30), uFront);
          base += vec3(.13, .11, .065) * (.5 + p.y / 130.);
          base *= .5 + .5 * max(n.z, 0.);
          base += pow(1. - abs(n.z), 3.) * .36 + shine * vec3(.14, .23, .35);
          base += .42 * uPower + (1. - smoothstep(.0, .075, life - cutoff)) * .7;
          gl_FragColor = vec4(base, 1.);
        }`
    });
    const ribbon = new THREE.Mesh(geometry, material);
    ribbon.position.z = front * 9;
    mark.add(ribbon);
  }
  return mark;
}

function aura(THREE, uniforms) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2100, 1750), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 p;
      void main() {
        p = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: uniformsGLSL + `
      varying vec2 p;
      void main() {
        float d = length(p * vec2(.74, 1.));
        float glow = (.94 + .06 * sin(2. * uTime)) * enter() * (1. - exitWave());
        vec3 color = vec3(.005, .117, .035) * exp(-d * .004);
        color += vec3(.008, .32, .069) * exp(-d * d * .000031);
        color += vec3(.29, .36, .015) * exp(-d * d * .000117);
        color += vec3(.12, .52, .18) * exp(-abs(d - uPulse * .75) / 58.) * .34;
        color += vec3(.32, .5, .16) * exp(-d * .007) * uPower;
        gl_FragColor = vec4(color * glow + hash(p) * .003, 1.);
      }`,
    depthWrite: false, transparent: true, blending: THREE.AdditiveBlending
  }));
  mesh.position.z = -140;
  mesh.renderOrder = -1;
  return mesh;
}

export function createCharge(THREE, gl, photo, stage, button) {
  const renderer = new THREE.WebGLRenderer({ canvas: gl.canvas, context: gl, antialias: true });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030705);
  const camera = new THREE.PerspectiveCamera(42, 1, 10, 3000);
  camera.position.z = 1300;
  const uniforms = {
    uTime: { value: 0 }, uScroll: { value: 0 }, uPixel: { value: 1 },
    uPulse: { value: -1000 }, uPower: { value: 0 }
  };
  const field = new THREE.Group();
  const mark = symbol(THREE, uniforms);
  field.add(aura(THREE, uniforms), particles(THREE, uniforms, photo), mark);
  scene.add(field);
  const target = new THREE.Vector2();
  const pointer = new THREE.Vector2();
  let width, playing = false, previous = 0, pulseAt = -10;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, 2, 2100 / w);
    width = THREE.MathUtils.clamp(w / h * 785, 650, 1480);
    camera.aspect = w / h;
    camera.fov = 360 / Math.PI * Math.atan(width / camera.aspect / 2600);
    camera.updateProjectionMatrix();
    uniforms.uPixel.value = w * ratio / width;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
  }
  function point(event) {
    const rect = stage.getBoundingClientRect();
    target.set((event.clientX - rect.left) / rect.width * 2 - 1,
               (event.clientY - rect.top) / rect.height * 2 - 1);
  }
  function reset() { target.set(0, 0); }
  function fire() { pulseAt = uniforms.uTime.value; }
  function draw(now) {
    const dt = Math.min(.05, (now - previous) / 1000);
    previous = now;
    const time = uniforms.uTime.value += dt;
    const progress = uniforms.uScroll.value;
    const age = time - pulseAt;
    const power = uniforms.uPower.value = Math.exp(-Math.pow((age - .68) * 4, 2));
    uniforms.uPulse.value = age < 2 ? (width * .6) * (1 - age / .68) : -1000;
    pointer.lerp(target, 1 - Math.exp(-6 * dt));
    field.rotation.set(.095 * pointer.y, .12 * pointer.x, -.025 * pointer.x);
    field.position.set(11 * pointer.x, -13 * pointer.y, 0);
    const appear = THREE.MathUtils.smoothstep(progress, .22, .38);
    const lose = THREE.MathUtils.smoothstep(progress, .58, .8);
    mark.position.set(9 * pointer.x, Math.sin(time * 1.4) * 3 - 9 * pointer.y, 13);
    mark.scale.setScalar(.42 + .58 * appear + power * .12);
    mark.rotation.set(.15 * pointer.y, .19 * pointer.x + (1 - appear) * 1.4 - lose * .45, 0);
    const opacity = String(appear * (1 - lose));
    if (button.style.opacity !== opacity) button.style.opacity = opacity;
    const inactive = appear < .9 || lose > .18;
    if (button.inert !== inactive) button.inert = inactive;
    renderer.render(scene, camera);
  }
  function playback() {
    renderer.setAnimationLoop(playing && !document.hidden ? draw : null);
  }
  const visible = new IntersectionObserver(([entry]) => {
    playing = entry.isIntersecting;
    playback();
  }, { rootMargin: '80px' });
  const sizing = new ResizeObserver(resize);
  button.inert = true;
  resize();
  sizing.observe(stage);
  visible.observe(stage);
  document.addEventListener('visibilitychange', playback);
  stage.addEventListener('pointermove', point);
  stage.addEventListener('pointerleave', reset);
  stage.addEventListener('click', fire);
  return {
    progress: uniforms.uScroll,
    dispose() {
      renderer.setAnimationLoop(null);
      visible.disconnect();
      sizing.disconnect();
      document.removeEventListener('visibilitychange', playback);
      stage.removeEventListener('pointermove', point);
      stage.removeEventListener('pointerleave', reset);
      stage.removeEventListener('click', fire);
      field.traverse(item => {
        item.geometry?.dispose();
        item.material?.dispose();
      });
      renderer.dispose();
    }
  };
}
