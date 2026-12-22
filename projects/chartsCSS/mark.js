import * as THREE from '../wawa/website/vendor/three/three.module.min.js';

// The four concentric bands of the original SVG, measured counterclockwise
// in eighth turns. Each segment keeps its own depth and color.
const bands = [
  [[2, 0x61b0ff], [3, 0xc2a2d5], [5, 0xf45d6b]],
  [[1, 0xf2cc2c], [2, 0x3b8bff], [3, 0x986fb5], [4, 0x04a390], [5, 0xdb424d], [6, 0xf9973e]],
  [[1, 0xffe85f], [2, 0x45afff], [4, 0x15ceae], [5, 0xff505d], [6, 0xffb164]],
  [[2, 0x6ecbff], [5, 0xff6679]]
];

function arc(band) {
  const shape = new THREE.Shape();
  const start = .092 / (band + 1.5);
  const end = Math.PI / 4 - start;
  shape.absarc(0, 0, band + 1.096, start, end);
  shape.absarc(0, 0, band + 1.904, end, start, true);
  shape.closePath();
  const depth = 1.2;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, curveSegments: 30, bevelSize: .055, bevelThickness: .064, bevelSegments: 6
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

// Broad studio lights and thin reflected strips along the polished edges.
// Compute the highlights in view space so they travel as the object turns.
const vertexShader = `
  varying vec3 N, V, point;
  void main() {
    vec4 pos = modelViewMatrix * vec4(position,1.);
    V = -pos.xyz;
    N = normalMatrix * normal;
    point = position;
    gl_Position = projectionMatrix * pos;
  }`;
const fragmentShader = `
  varying vec3 N, V, point;
  uniform vec3 color;
  float strip(float x, float width) { return exp(-x*x/(width*width)); }
  void main() {
    vec3 n = normalize(N);
    vec3 v = normalize(V);
    vec3 r = reflect(-v, n);
    float edge = pow(1. - clamp(dot(n,v), 0., 1.), 3.);
    float light = max(0.,dot(n,normalize(vec3(-.5,.35,.85))));
    float shine = strip(r.x + .48*r.y + 1.15, .11);
    float face = smoothstep(.604,.665, point.z);
    float radius = fract(length(point.xy));
    float border = strip(radius - .065, .032) + strip(radius - .935, .035);
    vec3 tint = pow(color, vec3(1.52));
    vec3 result = tint * (.07 + .08*light + .09*point.z + .51*strip(point.z + .49,.074));
    result += tint * face * (.2 + .4*light + .48 * radius);
    result += (.045 + .46*tint) * shine * shine + .36 * edge * (color + .21);
    result += border * (.31*tint + .065);
    result += (.025 + .48*color) * strip(r.x - .9*r.y + .63,.063);
    result += (.15 + color*.56) * strip(r.y - .89, .076);
    result += (.33 + color*.27) * strip(r.x - .79 + .31*r.y, .048);
    result += (.29 + color*.42) * strip(r.y + .9 + .17*r.x, .052);
    result += (.38 + color*.4) * strip(r.y + .87*r.x + .13,.035);
    gl_FragColor = vec4(result,1.);
    #include <colorspace_fragment>
  }`;

export function mountMark(host, canvas, context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  const camera = new THREE.PerspectiveCamera(39, 1, 1, 40);
  camera.position.z = 17;
  const scene = new THREE.Scene();
  const mark = new THREE.Group();
  scene.add(mark);
  mark.position.set(.27, -.31, 0);
  const rings = bands.map((segments, i) => {
    const geometry = arc(i);
    const ring = new THREE.Group();
    for (const [angle, color] of segments) {
      const material = new THREE.ShaderMaterial({
        vertexShader, fragmentShader, uniforms: { color: { value: new THREE.Color(color) } }
      });
      const slice = new THREE.Mesh(geometry, material);
      slice.rotation.z = angle * Math.PI / 4;
      slice.position.z = (3 - i) * .18 + Math.cos(angle * 3) * .08;
      ring.add(slice);
    }
    mark.add(ring);
    return ring;
  });

  const state = { x: 0, y: 0, scroll: 0, intro: 0 };
  let frame;
  function draw() {
    frame = 0;
    const { x, y, scroll, intro } = state;
    mark.rotation.set(.33 + .18 * y + .54 * scroll, -.49 + .27 * x - .4 * scroll, -.17 - x * .075);
    rings.forEach((ring, i) => {
      ring.rotation.z = (i - 1.5) * (.82 * scroll + intro * 1.35);
      ring.position.z = (1.5 - i) * (scroll * .72 + .14 * y);
    });
    renderer.render(scene, camera);
  }
  // Multiple pointer and scroll tweens can change state in the same frame.
  function render() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    const side = Math.min(1500, Math.round(host.clientWidth * Math.min(Math.max(devicePixelRatio, 1.4), 2)));
    renderer.setSize(side, side, false);
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  host.append(canvas);
  host.classList.add('ready');
  canvas.addEventListener('webglcontextlost', () => host.classList.remove('ready'));
  canvas.addEventListener('webglcontextrestored', () => {
    draw();
    host.classList.add('ready');
  });
  return {
    state, render,
    dispose() {
      host.classList.remove('ready');
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.remove();
      rings.forEach(ring => {
        ring.children[0].geometry.dispose();
        ring.children.forEach(slice => slice.material.dispose());
      });
      renderer.dispose();
    }
  };
}
