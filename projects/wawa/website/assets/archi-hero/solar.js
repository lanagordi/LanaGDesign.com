// The roof canopies tilt towards the terraces. The vertical arrays follow
// the two towers' bronze fins, leaving balconies and windows unobstructed.
function arrays(T, uniforms, receivers) {
  const positions=[], surfaces=[];
  const box=new T.BoxGeometry().toNonIndexed();
  const {position,normal,uv}=box.attributes;
  const point=new T.Vector3(), matrix=new T.Matrix4();
  function panel(x,y,z,w,h,d,tilt,yaw,cols=0,rows=0) {
    matrix.makeRotationFromEuler(new T.Euler(tilt,yaw,0))
      .scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
    for(let i=0;i<position.count;i++) {
      point.fromBufferAttribute(position,i).applyMatrix4(matrix);
      positions.push(point.x,point.y,point.z);
      const active=cols && normal.getZ(i)>0;
      surfaces.push(uv.getX(i)*cols,uv.getY(i)*rows,active ? (tilt ? 2 : 1) : 0,uv.getY(i));
    }
  }
  for(const [x,z,top,hand] of [[-25,-12,162,-1],[22,-19,144,1]]) {
    for(const side of [-1,1]) {
      panel(x+side*10.9,top+5.8,z,1,3.8,20,0,0);
    }
    for(let row=-1;row<=1;row++) {
      panel(x,top+7.6,z+row*7,29.5,6.85,.38,-1.36,0,7,2);
    }
    const base=32.4, height=top-base;
    const front=x-hand*5.72;
    panel(front,base+height/2,z+15.8,8.9,height,.48,0,0,3,height/3.6);
    panel(x+17.55,base+height/2,z,12.9,height,.48,0,Math.PI/2,4,height/3.6);
    // Position, surface normal and distance down the array at each hit.
    receivers.push([x+4,top+7.9,z,0,1,0,.06]);
    receivers.push([front,top-height*.32,z+16.1,0,0,1,.32]);
    if(hand>0) receivers.push([x+17.9,top-height*.64,z,1,0,0,.64]);
  }
  box.dispose();
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('surface',new T.Float32BufferAttribute(surfaces,4));
  const material=new T.ShaderMaterial({
    uniforms, transparent:true,
    vertexShader:`
      attribute vec4 surface;
      varying vec4 cells;
      void main(){
        cells=surface;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float progress, strength;
      varying vec4 cells;
      float grid(vec2 p){
        vec2 pixel=max(fwidth(p),vec2(.001));
        vec2 edge=abs(fract(p+.5)-.5);
        vec2 ink=1.-smoothstep(.02*pixel,.7*pixel,edge);
        return max(ink.x,ink.y)*(1.-smoothstep(.24,.55,max(pixel.x,pixel.y)));
      }
      void main(){
        vec2 p=cells.xy;
        float seam=grid(p), conductors=grid(p*3.);
        float roof=step(1.5,cells.z);
        float seed=fract(dot(floor(p),vec2(.63,.37)));
        vec3 blue=mix(vec3(.022,.10,.27),vec3(.045,.31,.65),.35*seed+.28*roof+.35*cells.w);
        blue+=conductors*vec3(.05,.10,.12);
        blue=mix(blue,vec3(.81,.95,1.),seam*.86);
        // A wave of current runs from the solar glass towards the podium.
        float delay=(1.-cells.w)*mix(.8,.10,roof);
        float phase=3.*progress-delay-.4;
        float wave=fract(phase);
        float current=exp(-wave*8.)*smoothstep(0.,.025,wave)*step(0.,phase);
        blue=mix(blue,vec3(.05,1.,.97),current);
        gl_FragColor=vec4(mix(vec3(.43,.58,.66),blue,step(.5,cells.z)),strength);
      }`
  });
  return new T.Mesh(geo,material);
}

export function sunDisc(T) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const c=canvas.getContext('2d');
  c.translate(128,128);
  const glow=c.createRadialGradient(0,0,0,0,0,128);
  glow.addColorStop(0,'#fff19c'); glow.addColorStop(.28,'#ffb11b');
  glow.addColorStop(.3,'#ffcb5580'); glow.addColorStop(1,'#ffdc7000');
  c.fillStyle=glow; c.fillRect(-128,-128,256,256);
  c.lineWidth=3.5; c.lineCap='round'; c.strokeStyle='#ffa614';
  for(let i=0;i<12;i++){
    c.beginPath(); c.moveTo(46,0); c.lineTo(57,0); c.stroke();
    c.rotate(Math.PI/6);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
}

// Camera-facing ribbons have real endpoints on the panels. A warm pulse
// reaches the glass before the corresponding blue current travels down it.
function beams(T,uniforms,receivers) {
  const positions=[],normals=[],coords=[],indices=[];
  for(const [x,y,z,nx,ny,nz,depth] of receivers) {
    const n=positions.length/3;
    for(const distance of [0,1]) for(const side of [-1,1]){
      positions.push(x,y,z);
      normals.push(nx,ny,nz);
      coords.push(distance,side,.4+.8*depth);
    }
    indices.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geo.setAttribute('path',new T.Float32BufferAttribute(coords,3));
  geo.setIndex(indices);
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      uniform vec3 source;
      attribute vec3 path;
      varying vec4 ray;
      void main(){
        vec4 a=modelViewMatrix*vec4(source,1.);
        vec4 b=modelViewMatrix*vec4(position,1.);
        vec2 d=b.xy-a.xy;
        vec4 p=mix(a,b,path.x);
        p.xy+=vec2(-d.y,d.x)/max(.001,length(d))*path.y*2.4;
        // Do not draw through a tower when the visitor rotates the model.
        float incidence=min(dot(source-position,normal),dot(cameraPosition-position,normal));
        ray=vec4(path,smoothstep(0.,16.,incidence));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float progress,strength;
      varying vec4 ray;
      void main(){
        float core=1.-smoothstep(.07,.23,abs(ray.y));
        float halo=1.-smoothstep(.11,1.,abs(ray.y));
        float travel=3.*progress-ray.z*ray.x;
        float age=fract(travel+.2);
        float pulse=smoothstep(0.,.19,age)*(1.-smoothstep(.19,.23,age));
        float alpha=(.76*core+halo*(.19+.63*pulse))*smoothstep(-.08,0.,travel)*ray.w;
        gl_FragColor=vec4(mix(vec3(1.,.61,.04),vec3(1.,.98,.66),pulse),strength*alpha);
      }`
  });
  const mesh=new T.Mesh(geo,material);
  mesh.frustumCulled=false;
  return mesh;
}

export function createSolar(T,parent,camera) {
  const group=new T.Group(), sun=sunDisc(T);
  const uniforms={strength:{value:0},progress:{value:0},source:{value:sun.position}};
  const receivers=[];
  const panels=arrays(T,uniforms,receivers), rays=beams(T,uniforms,receivers);
  panels.renderOrder=1;
  rays.renderOrder=2;
  sun.renderOrder=3;
  group.name='Solar generation';
  group.add(panels,rays,sun);
  group.visible=false;
  parent.add(group);
  const center=new T.Vector3(0,65,0);
  return (progress,strength)=>{
    group.visible=strength>.001;
    if(!group.visible) return sun.position;
    uniforms.strength.value=strength;
    uniforms.progress.value=progress;
    // Keep the sun clear of the roofs, including during manual rotation.
    const distance=camera.position.distanceTo(center)*.66;
    sun.position.set(.74-.18*progress,.43+.35*Math.sin(progress*Math.PI/2),.5)
      .unproject(camera).sub(camera.position).setLength(distance).add(camera.position);
    sun.scale.setScalar(distance*.18);
    sun.material.opacity=strength;
    return sun.position;
  };
}
