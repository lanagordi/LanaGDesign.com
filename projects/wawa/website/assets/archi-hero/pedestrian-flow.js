// Illustrative wind at street level and above the neighbouring roofs.
// Each field is solved once in plan, beyond the edge of the visible disc.
const N = 161, mid = 80, inner = 64;
const dx = Math.cos(-.43), dz = Math.sin(-.43);
const clamp = x => Math.min(1, Math.max(0, x));

function windField(footprints, unit, trees = []) {
  const solid = new Uint8Array(N*N), phi = new Float32Array(N*N);
  const vx = new Float32Array(N*N), vz = new Float32Array(N*N);
  for (const {x,z,w,d} of footprints) {
    const left = Math.max(1, Math.round(mid + (x-w/2)/unit));
    const right = Math.min(N-2, Math.round(mid + (x+w/2)/unit));
    const back = Math.max(1, Math.round(mid + (z-d/2)/unit));
    const front = Math.min(N-2, Math.round(mid + (z+d/2)/unit));
    for (let j = back; j <= front; j++) solid.fill(1, j*N+left, j*N+right+1);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    phi[j*N+i] = (i-mid)*dx + (j-mid)*dz;
  }
  // Relax the velocity potential with zero normal flux at each facade.
  // A blocked neighbour contributes the current cell instead of drawing
  // flow through a structure. The far boundary stays at the inlet velocity.
  for (let pass = 0; pass < 60; pass++) {
    for (let j = 1; j < N-1; j++) for (let k = j*N+1; k < j*N+N-1; k++) {
      if (solid[k]) continue;
      const c = phi[k];
      const sum = (solid[k-1] ? c : phi[k-1]) + (solid[k+1] ? c : phi[k+1])
                + (solid[k-N] ? c : phi[k-N]) + (solid[k+N] ? c : phi[k+N]);
      phi[k] += 1.84 * (sum*.25 - c);
    }
  }
  for (let k = N+1; k < N*(N-1)-1; k++) {
    if (solid[k]) continue;
    vx[k] = ((solid[k+1] ? phi[k] : phi[k+1]) - (solid[k-1] ? phi[k] : phi[k-1]))*.5;
    vz[k] = ((solid[k+N] ? phi[k] : phi[k+N]) - (solid[k-N] ? phi[k] : phi[k-N]))*.5;
  }
  // Tree canopies are porous. Only reduce speed in the narrow, downwind
  // lee of each one, leaving the paths between trunks open.
  for (const {x,z} of trees) {
    const a = mid+x/unit, b = mid+z/unit;
    const m = Math.round(a), n = Math.round(b);
    for (let j = n-6; j <= n+6; j++) for (let i = m-6; i <= m+6; i++) {
      if (i < 1 || i >= N-1 || j < 1 || j >= N-1) continue;
      const along = ((i-a)*dx+(j-b)*dz)*unit-3;
      const across = ((j-b)*dx-(i-a)*dz)*unit;
      const shelter = 1-.55*Math.exp(-along*along/27 - across*across/9);
      vx[j*N+i] *= shelter;
      vz[j*N+i] *= shelter;
    }
  }
  return {vx,vz,solid};
}

function windDisc(T, field, radius, uniforms) {
  const palette = [
    [20,44,97], [25,61,119], [21,92,148], [15,130,169],
    [26,161,184], [80,193,202], [151,220,212], [211,237,220]
  ];
  const size = inner*2+1, data = new Uint8Array(size*size*4);
  for (let j = -inner; j <= inner; j++) for (let i = -inner; i <= inner; i++) {
    const k = (mid+j)*N+mid+i, speed = Math.hypot(field.vx[k], field.vz[k]);
    const along = i*dx+j*dz, across = j*dx-i*dz;
    const wave = across + 3*Math.sin(along*.085 + across*.046);
    const gust = .108*Math.sin(wave*.24) + .054*Math.sin(.43*wave + along*.11);
    const value = clamp(.44 + .49*Math.atan((speed-1)*1.25) + gust);
    const p = value*(palette.length-1), a = Math.min(Math.floor(p), palette.length-2);
    const offset = 4*((j+inner)*size + i+inner);
    for (let c = 0; c < 3; c++) {
      data[offset+c] = palette[a][c] + (palette[a+1][c]-palette[a][c])*(p-a);
    }
    data[offset+3] = 255;
  }
  const map = new T.DataTexture(data,size,size);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  const material = new T.ShaderMaterial({
    uniforms: {...uniforms, wash:{value:map}},
    transparent:true, depthWrite:false,
    vertexShader: `
      varying vec2 vField;
      void main() {
        vField = vec2(uv.x, 1.-uv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform sampler2D wash;
      uniform float strength;
      varying vec2 vField;
      void main() {
        vec3 ink = texture2D(wash, (vField*128.+.5)/129.).rgb;
        gl_FragColor = vec4(ink, .88*strength);
        #include <colorspace_fragment>
      }`
  });
  const disc = new T.Mesh(new T.CircleGeometry(radius,192), material);
  disc.rotation.x = -Math.PI/2;
  disc.position.y = .055;
  disc.renderOrder = -3;
  return disc;
}

// Follow the velocity field in grid units. Recording travel time rather
// than arc length makes the streaks stretch around corners and slow in wakes.
function streamLines(T, street, lower, sky, unit, uniforms) {
  const positions = [], tangent = [], ribbons = [], indices = [];
  let seed = 283;
  const random = () => (seed = seed*16807 % 2147483647) / 2147483647;
  const sample = (array,k,a,b) =>
    (1-b)*((1-a)*array[k] + a*array[k+1]) + b*((1-a)*array[k+N] + a*array[k+N+1]);
  // Ribbon types: street, canopy, fine upper flow, upper arrows, street arrows.
  function trace(field, lane, level, width, intensity, type) {
    const start = -Math.sqrt(inner*inner-lane*lane);
    let x = start*dx - lane*dz, z = start*dz + lane*dx;
    let time = random()*(type >= 2 ? 104 : 24), last = -1, lift = 0;
    for (let step = 0; step < 230; step++) {
      const distance = Math.hypot(x,z);
      if (distance > inner+.001) break;
      const a = x-Math.floor(x), b = z-Math.floor(z);
      const k = (Math.floor(z)+mid)*N + Math.floor(x)+mid;
      const u = sample(field.vx,k,a,b), v = sample(field.vz,k,a,b);
      const speed = Math.hypot(u,v);
      if (speed < .035 || sample(field.solid,k,a,b) > .49) break;
      const s = (x*dx+z*dz)*.105 + lane*.15;
      const rise = type === 4 ? .14*(2*clamp(speed-.75)-lift)
                 : type >= 2 ? .1*(6*clamp(speed-.9)-lift)
                 : type === 1 ? .14*(10*clamp(speed-.8) + 4*(1+Math.sin(s)) - lift)
                 : .22*Math.sin(s)-lift;
      lift += rise;
      const fade = clamp((inner-distance)/(type === 4 ? 6 : type >= 2 ? 19 : type === 1 ? 9 : 2));
      const index = positions.length/3;
      for (const side of [-1,1]) {
        positions.push(x*unit, level+lift, z*unit);
        tangent.push(u,rise*speed/unit,v);
        ribbons.push(side*width,time, type, intensity*fade);
      }
      if (last >= 0) indices.push(last,last+1,index, index,last+1,index+1);
      last = index;
      time += unit / (.42 + .58*Math.min(2.15,speed));
      x += u/speed;
      z += v/speed;
    }
  }
  const lanes = 104;
  for (let i = 0; i < lanes; i++) {
    const lane = ((i+.25+.5*random())/lanes*2-1)*(inner-1);
    trace(street, lane, 1.2+.6*random(), .67+.24*random(), .65+.34*random(), 0);
  }
  for (let i = 0; i < 10; i++) trace(street, -31+i*6.6, 4+5*random(), 1.15, .95, 1);
  // Inlet offsets in grid cells select paths behind the towers, through
  // the gap, and around the front corners. Only the main paths have arrows.
  for (const [level,field] of [[42,lower],[88,sky],[134,sky]]) {
    trace(field, -14, level-5, 5.4, .74, 2);
    trace(field, -8, level, 5.4, 1, 3);
    trace(field, -2, level, 5.4, .88, 2);
    trace(field, 3, level-1, 5.4, 1, 3);
    trace(field, 8, level-2, 5.4, .86, 2);
  }
  // Follow the same field as the ground wash through the plaza and streets.
  for (const lane of [-5.2, 5, 13, 22, 34, 42]) {
    trace(street, lane, 7, 5.6, 1, 4);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions,3));
  g.setAttribute('velocity', new T.Float32BufferAttribute(tangent,3));
  g.setAttribute('ribbon', new T.Float32BufferAttribute(ribbons,4));
  g.setIndex(indices);
  const material = new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, side:T.DoubleSide, forceSinglePass:true,
    vertexShader: `
      uniform vec2 resolution;
      attribute vec3 velocity;
      attribute vec4 ribbon;
      varying vec4 vTrail;
      void main() {
        vec2 axis = (mat3(modelViewMatrix)*velocity).xy;
        vec2 normal = vec2(-axis.y,axis.x)/max(length(axis),.0001);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        float width = clamp(resolution.x/670.,.74,1.35);
        gl_Position.xy += normal * ribbon.x * width * gl_Position.w * 2. / resolution;
        vTrail = vec4(sign(ribbon.x),ribbon.yzw);
      }`,
    fragmentShader: `
      uniform float seconds, strength;
      varying vec4 vTrail;
      void main() {
        float side = abs(vTrail.x);
        if (vTrail.z > 1.5) {
          float mainPath = step(2.5, vTrail.z);
          float low = step(3.5,vTrail.z);
          float phase = fract((vTrail.y - seconds*mix(44.,30.,low))/mix(104.,74.,low));
          float pulse = smoothstep(.36,.92,phase)*(1.-smoothstep(.935,1.,phase));
          float arrow = mix(.055,.086,low);
          float head = mainPath*step(1.-arrow,phase)*(1.-phase)/arrow;
          float width = max(head, .13+.045*mainPath+.115*pulse+.06*low);
          float aa = fwidth(vTrail.x)*.56;
          float edge = 1.-smoothstep(width-aa,width+aa,side);
          vec3 blue = mix(vec3(.001,.115,.27),vec3(.0,.58,.71),pulse);
          float alpha = edge*min(1., .53+.15*mainPath+.55*pulse+head);
          // Bright cyan cores contrast with the darker ground-speed map.
          vec3 cyan = mix(vec3(.005,.78,.89),vec3(.92,1.,1.),max(head,pulse));
          gl_FragColor = vec4(mix(blue,cyan,low), alpha*strength*vTrail.w);
        } else {
          float high = vTrail.z;
          float phase = fract((vTrail.y-seconds*mix(22.,28.,high))/mix(24.,42.,high));
          float streak = smoothstep(.42,.93,phase)*(1.-smoothstep(.93,1.,phase));
          float edge = 1.-smoothstep(.28,1.,side);
          float alpha = (mix(.095,.33,high)+streak*.86)*edge*vTrail.w;
          vec3 tint = mix(vec3(.46,.92,.97),vec3(.01,.46,.62),high);
          gl_FragColor = vec4(mix(tint,vec3(.96,1.,.99),streak), alpha*strength);
        }
        #include <colorspace_fragment>
      }`
  });
  const lines = new T.Mesh(g,material);
  lines.renderOrder = 2;
  return lines;
}

export function createFlow(THREE,resolution,footprints,radius,trees=[]) {
  const unit = radius/inner;
  const street = windField(footprints,unit,trees);
  // Above the blocks only the two tower envelopes from neighborhood.js
  // obstruct the flow. Include the projecting terraces and balcony rails.
  const towers = [{x:-25,z:-11,w:35,d:34}, {x:22,z:-18,w:35,d:34}];
  const sky = windField(towers,unit);
  const lower = windField(towers.concat(footprints.filter(block=>block.h>=36)),unit);
  const group = new THREE.Group();
  const uniforms = {
    strength:{value:0}, seconds:{value:0}, resolution
  };
  group.add(windDisc(THREE,street,radius,uniforms), streamLines(THREE,street,lower,sky,unit,uniforms));
  function update(t,strength) {
    group.visible = strength > .001;
    uniforms.strength.value = strength;
    uniforms.seconds.value = t;
  }
  return {group,update};
}
