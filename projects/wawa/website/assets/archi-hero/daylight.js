import {sunDisc} from './solar.js';

// A horizontal section through a typical office. All distances are local to
// the exposed slab, so the windows, light field and furniture rotate together.
export function createDaylight(T, parent) {
  const room = new T.Group();
  room.name = 'Daylight section';
  parent.add(room);
  const stone = 0xf4f4ef, frame = 0x466477, zinc = 0x92afb9, oak = 0xc9a47d;
  const boxes = [], glass = [], foliage = [];
  const box = (...args) => boxes.push(args);
  const pane = (...args) => glass.push(args);

  // Bake soft contact shadows and the tile grid once. Moving sunlight is
  // projected from the window in the surface shader, including onto desks.
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 448;
  const floor = canvas.getContext('2d');
  floor.setTransform(16,0,0,16,256,224);
  floor.fillStyle = '#c0cdd1';
  floor.fillRect(-16,-14,32,28);
  floor.fillStyle = '#708a963b';
  for (let i=-15; i<=15; i+=1.5) {
    floor.fillRect(i,-14,.045,28);
    floor.fillRect(-16,i,32,.045);
  }
  function shadow(x,z,w,d) {
    floor.fillStyle = '#2b48585c';
    floor.shadowColor = '#183e55b3';
    floor.shadowBlur = 11;
    floor.fillRect(x-w/2,z-d/2,w,d);
  }
  box(0,-.25,0,32,.5,28,stone);
  box(0,-.55,0,31.5,.12,27.5,frame);
  // Keep the two near faces open. Cut lines follow the spandrel and columns.
  for (const sign of [-1,1]) {
    box(sign*15.25,.13,0,.42,.26,26.6,stone);
    box(0,.13,sign*13,30.7,.26,.42,stone);
    for (const x of [-14.96,0,14.96]) box(x,1.8,sign*12.8,.55,3.6,.55,stone);
  }
  for (let i=-4; i<=4; i++) box(-15.25,1.78,i*3.25,.21,3.56,.19,frame);
  for (let i=-6; i<=6; i++) box(i*2.5,1.78,-13,.16,3.56,.18,frame);
  pane(-15.25,1.8,0,.05,3.36,26,0x80bed6);
  pane(0,1.8,-13,30,3.36,.05,0x6998af);
  box(-15.25,3.52,0,.45,.26,26.5,stone);
  box(0,3.52,-13,30.9,.26,.45,stone);
  box(-15.25,2.72,0,.17,.11,26,frame);
  box(0,2.72,-13,30,.11,.17,frame);

  function plant(x,z) {
    box(x,.37,z,.94,.74,.94,stone);
    box(x,.75,z,.81,.04,.81,0x665643);
    shadow(x,z,1.2,1.2);
    for (let i=0; i<6; i++) {
      const a = i*2.4;
      foliage.push([x+.29*Math.sin(a),1.29+i*.085,z+.29*Math.cos(a),.75,1.43,.71,
        [0x4e796a,0x689167,0x95ad70][i%3]]);
    }
  }
  function chair(x,z,side) {
    box(x,.24,z,.16,.48,.16,frame);
    box(x,.08,z,.53,.1,.5,frame);
    box(x,.54,z,.78,.19,.7,0x376379);
    box(x,.9,z+side*.32,.78,.83,.16,0x376379);
    shadow(x,z,.8,.76);
  }
  function table(x,z,w,d) {
    shadow(x,z,w,d);
    box(x,.83,z,w,.17,d,0xf7e6cb);
    for (const sign of [-1,1]) box(x+sign*(w/2-.37),.39,z,.16,.78,d-.35,zinc);
  }
  for (const x of [-8.1,-.3]) for (const z of [-4.2,6.2]) {
    table(x,z,5.4,2.24);
    box(x,1.08,z,5.2,.34,.09,zinc);
    for (const offset of [-1.28,1.28]) {
      for (const sign of [-1,1]) chair(x+offset,z+1.58*sign,sign);
      box(x+offset,1.27,z,.13,.71,.16,frame);
      box(x+offset,1.55,z,1.09,.66,.25,0x223b50);
      box(x+offset,1.55,z+.13,.97,.54,.03,0x54889c);
    }
  }
  // Lift core and glazing around the meeting room.
  box(10.9,1.78,-8.7,8.46,3.56,8.18,stone);
  box(10.9,3.58,-8.7,7.8,.05,7.48,0x78919a);
  shadow(10.9,-8.7,8.9,8.7);
  for (const x of [9,12.7]) {
    box(x,1.32,-4.56,2.46,2.64,.18,frame);
    for (const sign of [-1,1]) box(x+sign*.56,1.27,-4.45,1.06,2.54,.09,zinc);
  }
  table(9.8,6.9,6.2,2.32);
  for (const x of [7.9,9.8,11.7]) for (const sign of [-1,1]) chair(x,6.9+sign*1.64,sign);
  box(9.8,1.8,2.05,10,3.6,.31,oak);
  box(9.8,2.15,2.27,3.72,2,.18,0x243e51);
  pane(4.84,1.8,7.4,.05,3.45,10.4,0x5594a5);
  box(4.84,3.53,7.4,.19,.14,10.4,frame);
  for (const z of [2.2,5.67,9.13,12.6]) box(4.84,1.8,z,.13,3.6,.13,frame);
  for (const x of [-9,-6,-3,0]) {
    box(x,.35,-11,2.9,.7,1.54,0x5d8787);
    box(x,.81,-11.61,2.9,.97,.31,0x5d8787);
    shadow(x,-11,2.96,1.6);
  }
  for (const [x,z] of [[-12,-10.9],[2.7,-11],[5.6,-5],[13.65,3.52],[-12.8,10.3],[2.4,10.3]]) plant(x,z);

  const uniforms = {
    floorMap:{value:new T.CanvasTexture(canvas)},
    slope:{value:.35}, drift:{value:.2}, reveal:{value:0}, progress:{value:0}
  };
  const opaque = new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec3 p, tint, n;
      void main(){
        p = (instanceMatrix * vec4(position,1.)).xyz;
        n = normalize(mat3(instanceMatrix)*normal);
        tint = instanceColor;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D floorMap;
      uniform float slope, drift, reveal;
      varying vec3 p, tint, n;
      void main(){
        vec3 ink = tint*(.83+.16*n.y-.10*n.x+.05*n.z);
        if(abs(p.y)<.001 && n.y>.9 && abs(p.x)<15.3 && abs(p.z)<13.)
          ink = texture2D(floorMap,vec2(.5)+p.xz/vec2(32.,-28.)).rgb;
        // Trace back to the window plane to resolve each mullion's shadow.
        float x = p.x+15.25;
        float h = p.y+x*slope;
        float z = p.z-x*drift;
        float bay = abs(fract(z/3.25)-.5)*3.25;
        float lit = (1.-smoothstep(1.42,1.61,bay))*(1.-smoothstep(12.8,13.,abs(z)));
        lit *= step(-.001,p.y)*(1.-smoothstep(12.85,13.1,abs(p.z)));
        lit *= smoothstep(.12,.28,h)*(1.-smoothstep(3.25,3.46,h));
        lit *= smoothstep(.025,.11,abs(h-2.72))*(1.-smoothstep(0.,2.,x-reveal));
        vec3 sun = ink*vec3(1.25,1.08,.65)+vec3(.29,.13,.025);
        ink = mix(ink,sun,lit*max(.3,n.y));
        gl_FragColor = vec4(ink,1.);
      }`
  });
  function batch(items,geometry,material) {
    const mesh = new T.InstancedMesh(geometry,material,items.length);
    const matrix = new T.Matrix4(), color = new T.Color();
    items.forEach(([x,y,z,w,h,d,tint],i)=>{
      mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
      color.setHex(tint);
      if (material===opaque) color.convertLinearToSRGB();
      mesh.setColorAt(i,color);
    });
    room.add(mesh);
  }
  batch(boxes,new T.BoxGeometry(),opaque);
  batch(foliage,new T.IcosahedronGeometry(.5,0),opaque);
  batch(glass,new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.41,depthWrite:false}));

  // One translucent shaft per opening, ending exactly where the top of the
  // window projects onto the floor. Move the sun across the façade.
  const sheets = new T.PlaneGeometry(2,2,1,1);
  const beams = new T.InstancedMesh(sheets,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms,
    vertexShader:`
      uniform float slope, drift;
      varying vec3 ray;
      void main(){
        float x = mix(-9.,3.3/slope,uv.x);
        float z = (float(gl_InstanceID)-3.5)*3.25 + position.y*1.49;
        vec3 p = vec3(x-15.25,3.33-x*slope,z+x*drift);
        ray = vec3(x,position.y,p.z);
        gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float slope, reveal, progress;
      varying vec3 ray;
      void main(){
        float edge = abs(ray.y);
        float line = smoothstep(.78,.92,edge);
        float fade = smoothstep(-8.+max(0.,ray.z*.43),-.5,ray.x);
        fade *= (1.-smoothstep(0.,2.,ray.x-reveal))*(1.-smoothstep(12.,13.2,ray.z));
        fade *= 1.-smoothstep(1.,3.3,ray.x*slope);
        float wave = fract(3.*progress-.032*ray.x);
        float pulse = smoothstep(.58,.95,wave)*(1.-smoothstep(.95,1.,wave));
        float alpha = (.31+.5*line+.29*pulse)*(1.-smoothstep(.95,1.,edge));
        gl_FragColor = vec4(1.,.69+.2*line+.11*pulse,.17+.33*line+.4*pulse,alpha*fade);
      }`
  }),8);
  beams.frustumCulled = false;
  beams.renderOrder = 3;
  const sun = sunDisc(T);
  sun.scale.setScalar(12.5);
  sun.renderOrder = 4;
  room.add(beams,sun);
  room.visible = false;
  return function update(progress,strength) {
    room.visible = strength>.001;
    if (!room.visible) return;
    const sweep = T.MathUtils.smoothstep(progress,.07,.92);
    sun.position.set(-19.7,10.3-4.2*sweep,-7-3*sweep);
    sun.material.opacity = strength*T.MathUtils.smoothstep(progress,.08,.24);
    uniforms.progress.value = progress;
    uniforms.slope.value = .42-.24*sweep;
    uniforms.drift.value = .05+.34*sweep;
    uniforms.reveal.value = -10+32*T.MathUtils.smoothstep(progress,.07,.46)*strength;
  };
}
