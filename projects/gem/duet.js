import * as THREE from '../wawa/website/vendor/three/three.module.min.js';

// World coordinates follow the photograph, with its midpoint at (0, 0).
// The same breakup field drives the disappearing surfaces and their loose particles.
const light = `
  uniform float time, reveal, dissolve, wave, isMark;
  uniform vec2 focus;
  float randomCell(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float release(vec2 p) {
    vec2 block = floor(p / vec2(5., 3.));
    float jitter = .16 * randomCell(block) + .08 * randomCell(floor(block / 6.));
    float edge = 1. - min(length(p * vec2(.001, .00145)), 1.);
    return dissolve - (.42 * edge + jitter + isMark * .084);
  }
  float pulse(vec2 p) {
    float d = (length(p) - wave) / 65.;
    return exp(-d*d);
  }
`;

const surface = `
  varying vec2 vUV;
  varying vec2 vLocal;
  uniform sampler2D art;
  uniform float arrive;
  void main() {
    vec4 texel = texture2D(art, vUV);
    vec2 p = vLocal;
    float loss = release(p);
    float beam = 1. - smoothstep(0., .08, abs(loss - .026));
    float alpha = (1. - smoothstep(0., .09, loss)) * arrive;
    float energy = pulse(p);
    vec2 cursor = (p - focus) / 172.;
    float torch = exp(-dot(cursor, cursor));
    vec3 col;
    if (isMark > .5) {
      float edge = length(p * vec2(1., .84)) + randomCell(floor(p/3.)) * 18.;
      float radius = 196. * reveal;
      float lit = smoothstep(edge, edge + 12., radius);
      float glint = 1. - smoothstep(0., .17, abs(sin(time * .87 + p.y * .006 + p.x * .009)));
      col = mix(vec3(1., .52, .09), vec3(1., .99, .96), lit * .83 + glint * .17);
      alpha *= texel.a * smoothstep(edge-18., edge, radius) * reveal;
    } else {
      float key = max(texel.g, texel.r);
      if (key < .012) discard;
      float sheen = .5 + .5 * sin(.013 * p.x - .009 * p.y + time * 1.3);
      // Match the amber-light color matrix on the static hands.
      vec3 amber = vec3(1.20 * texel.g - .20 * texel.r,
        dot(texel.rgb, vec3(.42, .48, .10)), dot(texel.rgb, vec3(.77, -.12, .35)));
      col = amber * (.89 + .16 * sheen);
      col += vec3(.46, .41, .31) * key * (torch + energy * 1.6);
      col += vec3(.81, .36, .08) * beam * smoothstep(.04, .35, key) * step(.01,dissolve);
    }
    gl_FragColor = vec4(col, alpha);
  }
`;

const fragments = `
  attribute vec3 seed;
  varying vec4 tint;
  uniform float ratio, arrive;
  void main() {
    vec3 p = position;
    float t = release(p.xy);
    float drift = smoothstep(-.035, .44, t);
    float energy = pulse(p.xy);
    float scatter = drift + .056 * energy;
    float side = sign(p.x);
    float angle = seed.x * 6.283 + time * .3;
    p.xy += scatter * vec2(480.*cos(angle) - side * 130., 345.*sin(angle) + 175.);
    p.z += scatter * (seed.y - .35) * 850.;
    p.xy += 4. * seed.y * vec2(sin(time + 6.28*seed.y), cos(time + 6.28*seed.x));
    float flash = smoothstep(-.05, .04, t) * (1. - smoothstep(.07,.35,t));
    float sparkle = pow(.5 + .5*sin(time*2. + seed.x*83.), 8.);
    float alpha = arrive * (.35 * sparkle + flash + energy * .5);
    if (isMark > .5) {
      float join = 1. - reveal;
      p.xy *= 1. - join * .94;
      p.z += 465. * join * seed.x;
      alpha *= reveal * (1. + join * 6.);
    }
    alpha *= 1. - smoothstep(.14, .33, t);
    vec4 view = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * view;
    gl_PointSize = (1.2 + 2.3 * seed.y + 3. * flash + 2. * energy) * ratio;
    tint = vec4(mix(vec3(1.,.44,.04), vec3(1.,.91,.74), seed.y * seed.y), alpha * seed.z);
  }
`;

const pointGlow = `
  varying vec4 tint;
  void main() {
    vec2 uv = gl_PointCoord * 2. - 1.;
    float r = max(0., 1. - dot(uv,uv));
    gl_FragColor = vec4(tint.rgb, tint.a * r * r);
  }
`;

// Points orbit the mark in tilted ellipses. Depth affects projection, speed and size.
const lights = `
  uniform float ratio;
  varying vec4 tint;
  void main() {
    float a = position.x * 6.283185;
    float b = position.y;
    float k = position.z;
    vec3 p;
    float alpha;
    float size;
    if (k < .42) {
      float radius = 206. + b * 55. + 17.*sin(2.*a + time*.48);
      float t = a + time * (.29 + .23*b);
      float angle = -.48 + .21*sin(.44*time) + .05*b;
      vec3 orbit = vec3(radius*cos(t), 68.*sin(t) + 14.*sin(3.*a + time), radius*sin(t));
      p = vec3(mat2(cos(angle),sin(angle),-sin(angle),cos(angle)) * orbit.xy, orbit.z);
      p += vec3(focus * .034, 0.);
      p *= .62 + .38*reveal;
      alpha = (.19 + .55 * pow(.5+.5*cos(t*2.-time*2.8), 8.)) * (.45 + k);
      size = .8 + 2.4*b;
    } else {
      float r = 145. + 1050.*b;
      p = vec3(r*cos(a), r*.67*sin(a), (k-.72)*930.);
      p.y += 44.*sin(a*14. + time*.53);
      p.x += 37.*cos(time*.24 + b*81.);
      p.xy += focus * (k-.7)*.19;
      alpha = (.06 + pow(.5+.5*sin(time*1.7 + b*85.), 5.)*.62) * (1. - .65*b);
      size = 1. + 3.*pow(k,5.);
    }
    float energy = pulse(p.xy);
    p.xy = p.xy * (1. + .12 * energy + .36 * dissolve);
    p.z += 260. * dissolve;
    vec4 view = modelViewMatrix * vec4(p,1.);
    gl_Position = projectionMatrix * view;
    gl_PointSize = ratio * (size + energy * 4.5) * clamp(1550./-view.z, .7, 2.);
    tint = vec4(1.,.48 + .42*b,.12 + .58*b,(alpha + energy*.54) * (.23+.77*reveal)*(1.-dissolve));
  }
`;

const halo = `
  varying vec2 vLocal;
  void main() {
    vec2 p = vLocal;
    float r = length(p);
    float i = exp(-r*.006) * (.52+.09*sin(2.*time)) * reveal;
    i += .28*exp(-.008*length(p - focus)) + .13*pulse(p);
    vec2 tip = p - vec2(-70.,193.);
    float f = .9*exp(-length(tip)*.025) + .44*exp(-length(tip*vec2(.01,.55)));
    tip = p - vec2(-54.,-182.);
    f += .8*exp(-length(tip)*.025) + .32*exp(-length(tip*vec2(.01,.55)));
    vec3 col = vec3(.68,.255,.035)*i + vec3(1.,.61,.22)*f*reveal;
    gl_FragColor = vec4(col,1.-dissolve);
  }
`;

const vertex = `
  varying vec2 vLocal, vUV;
  void main() {
    vUV = uv;
    vLocal = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

export function createDuet({ stage, context, motion, arms, mark }) {
  const renderer = new THREE.WebGLRenderer({ canvas: context.canvas, context, alpha: false });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(39, 1, 1, 6000);
  const pointer = new THREE.Vector2();
  const focus = new THREE.Vector2();
  const wave = { value: -300 };
  const common = {
    time: { value: 0 }, reveal: { value: 0 }, dissolve: { value: 0 },
    ratio: { value: 1 }, focus: { value: focus }, wave
  };
  const photo = new THREE.Texture(arms);
  const logo = new THREE.Texture(mark);
  photo.needsUpdate = logo.needsUpdate = true;

  function material(uniforms, vs, fs) {
    return new THREE.ShaderMaterial({
      uniforms: { ...common, ...uniforms }, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false,
      vertexShader: vs, fragmentShader: fs
    });
  }
  function cloud(parent, geometry, shader, uniforms = {}) {
    const points = new THREE.Points(geometry, material(uniforms, light + shader, pointGlow));
    points.frustumCulled = false;
    parent.add(points);
  }

  // Sample only luminous skin and opaque strokes. Every fragment starts at its
  // position on the underlying photo or monogram, including on reverse scroll.
  function layer(texture, side) {
    const group = new THREE.Group();
    const image = texture.image;
    const width = side ? image.naturalWidth : 258;
    const height = side ? image.naturalHeight / 2 : width;
    const plane = new THREE.PlaneGeometry(width, height);
    const y = side === 1 ? height : 0;
    if (side) {
      plane.translate(0, -side * height / 2, 0);
      const uv = plane.attributes.uv;
      for (let i = 0; i < uv.count; ++i) uv.setY(i, (uv.getY(i) + (side < 0 ? 1 : 0)) / 2);
    }
    const uniforms = { art: { value: texture }, isMark: { value: side ? 0 : 1 }, arrive: { value: 0 } };
    group.add(new THREE.Mesh(plane, material(uniforms, vertex, light + surface)));

    const sampler = document.createElement('canvas');
    sampler.width = width;
    sampler.height = height;
    const ctx = sampler.getContext('2d');
    ctx.drawImage(image, 0, y, image.naturalWidth, side ? height : image.naturalHeight, 0, 0, width, height);
    const pixels = ctx.getImageData(0, 0, width, height).data;
    const positions = [], seeds = [];
    const step = side ? (stage.clientWidth < 760 ? 5 : 4) : 2;
    for (let row = 0; row < height; row += step) {
      for (let x = 0; x < width; x += step) {
        const value = pixels[(row * width + x) * 4 + (side ? 1 : 3)] / 255;
        if (value < .13) continue;
        positions.push(x - width / 2, (1 - side) * height / 2 - row, Math.random() * 12);
        seeds.push(Math.random(), Math.random(), Math.sqrt(value));
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 3));
    cloud(group, geometry, fragments, uniforms);
    scene.add(group);
    return { group, arrive: uniforms.arrive };
  }

  const left = layer(photo, -1);
  const right = layer(photo, 1);
  const center = layer(logo, 0);
  const dust = new THREE.BufferGeometry();
  const samples = new Float32Array((stage.clientWidth < 760 ? 2050 : 3900) * 3);
  for (let i = 0; i < samples.length; ++i) samples[i] = Math.random();
  dust.setAttribute('position', new THREE.BufferAttribute(samples, 3));
  cloud(scene, dust, lights);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2000), material({}, vertex, light + halo));
  scene.add(glow);

  let width, height;
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    camera.aspect = w / h;
    width = THREE.MathUtils.clamp(1110 * camera.aspect, 920, 1810);
    height = width / camera.aspect;
    camera.position.z = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.updateProjectionMatrix();
    const ratio = Math.min(devicePixelRatio, 1.75, Math.sqrt(2400000 / (w * h)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    common.ratio.value = ratio * Math.max(.68, w / 1500);
  }
  const observer = new ResizeObserver(resize);
  resize();
  observer.observe(stage);

  const events = new AbortController();
  const options = { signal: events.signal, passive: true };
  stage.addEventListener('pointermove', event => {
    const rect = stage.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width - .5) * width,
      (.5 - (event.clientY - rect.top) / rect.height) * height);
  }, options);
  stage.addEventListener('pointerleave', () => pointer.set(0, 0), options);
  stage.addEventListener('click', () => {
    gsap.fromTo(wave, { value: 0 }, { value: 1240, duration: 1.45, ease: 'power1.out', overwrite: true });
  }, options);

  function render(_, delta) {
    const dt = Math.min(delta || 16, 64) * .001;
    const t = common.time.value += dt;
    const { reveal, dissolve } = motion;
    common.reveal.value = reveal;
    common.dissolve.value = dissolve;
    focus.lerp(pointer, 1 - Math.exp(-6 * dt));
    const dx = focus.x * .016, dy = focus.y * .018;
    left.arrive.value = motion.left;
    right.arrive.value = motion.right;
    center.arrive.value = reveal;
    left.group.position.set(-28 - 903 * (1 - motion.left) + dx, 68 + dy + Math.sin(t)*4, 0);
    right.group.position.set(28 + 1080 * (1 - motion.right) + dx, -62 + dy - Math.sin(t)*4, 0);
    center.group.position.set(dx * 1.85, dy * 1.85 + 5 * Math.sin(t * 1.4), 18);
    center.group.rotation.set(-dy * .014, dx * .012, 0);
    center.group.scale.setScalar(.67 + .33 * reveal + .055 * Math.exp(-Math.abs(wave.value - 64) / 93));
    renderer.render(scene, camera);
  }
  // Stop rendering while the artwork is out of view.
  const visibility = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) gsap.ticker.add(render);
    else gsap.ticker.remove(render);
  });
  visibility.observe(stage);
  render();

  return {
    dispose() {
      visibility.disconnect();
      observer.disconnect();
      events.abort();
      gsap.ticker.remove(render);
      gsap.killTweensOf(wave);
      scene.traverse(node => {
        node.geometry?.dispose();
        node.material?.dispose();
      });
      logo.dispose();
      photo.dispose();
      renderer.dispose();
    }
  };
}
