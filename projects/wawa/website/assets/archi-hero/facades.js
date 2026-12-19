// Opaque architectural surfaces. Dimensions are in metres. A shared program
// draws all floors and the much smaller details of the surrounding blocks.
export const STONE = 0, CURTAIN = 1, RAIL = 2, LEAF = 3, WINDOW = 4, LOUVRE = 5;
const vertex = `
  attribute vec4 finish; // material, storey height, local delay, time per metre
  varying vec4 detail;
  varying vec3 P, N, pigment;
  uniform float construction;
  void main() {
    vec4 world = instanceMatrix * vec4(position,1.);
    P = world.xyz;
    mat3 basis = mat3(instanceMatrix);
    vec3 invScale = vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
    N = normalize(basis * (normal / invScale));
    pigment = instanceColor;
    detail = vec4(finish.xy, construction - finish.z - P.y*finish.w, finish.w);
    gl_Position = projectionMatrix * modelViewMatrix * world;
  }`;
const fragment = `
  varying vec4 detail;
  varying vec3 P, N, pigment;
  uniform float heat, progress, exposure, cutHeight;
  uniform vec3 sunPosition;
  float line(float coord,float width);
  // Relative thermal load, from shaded blue to exposed red. Keep the
  // architectural relief visible under the colour and contour lines.
  vec3 thermalMap(vec3 surface, vec3 n) {
    vec2 centre = P.x < 0. ? vec2(-25.,-12.) : vec2(22.,-19.);
    vec2 local = P.xz-centre;
    float top = P.x < 0. ? 162. : 144.;
    float height = P.y/top;
    float angle = mix(-.63,1.22,progress);
    vec2 sunward = vec2(sin(angle),cos(angle));
    float facing = max(0.,dot(n.xz,sunward));
    float flank = dot(local,sunward)/18.;
    // The lower storeys are sheltered by neighbouring blocks. The west
    // tower also shades the east tower when the sun is low in the west.
    float shelter = (1.-smoothstep(0.,.48,height))*(.26-.1*flank);
    float shadow = step(0.,P.x)*(1.-smoothstep(-.6,.1,angle))
                 * (1.-smoothstep(.34,.79,height))*.2;
    float load = .24+.4*height+.22*facing+.21*flank+.09*n.y-shelter-shadow;
    load += .055*sin(.11*P.x+.06*P.y-.047*P.z)+.04*cos(.13*P.z+.084*P.y);
    vec3 ramp = mix(vec3(.04,.15,.66),vec3(.0,.71,.89),smoothstep(.03,.32,load));
    ramp = mix(ramp,vec3(.98,.92,.27),smoothstep(.31,.58,load));
    ramp = mix(ramp,vec3(1.,.36,.035),smoothstep(.58,.78,load));
    ramp = mix(ramp,vec3(.81,.02,.115),smoothstep(.78,1.02,load));
    float relief = dot(surface,vec3(.24,.64,.12));
    float contour = line(load*8.,.025);
    return mix(ramp*(.61+.48*relief),vec3(1.),.27*contour);
  }
  float noise2(vec2 p){
    vec3 v = fract(p.xyx*vec3(.1031,.1030,.0973));
    v += dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float line(float coord,float width) {
    float f = max(.001,min(.46,fwidth(coord)*.5));
    return 1.-smoothstep(width-f,width+f,abs(fract(coord+.5)-.5));
  }
  void main() {
    float lag = detail.z;
    if (lag < 0. || P.y > cutHeight) discard;
    vec3 n = normalize(N);
    vec3 viewDir = normalize(cameraPosition-P);
    vec3 sun = normalize(vec3(.86,.81,.32));
    float direct = max(dot(n,sun),0.);
    float face = n.x*.36 + n.z*.11 + .56*n.y;
    float ao = mix(.76,1.,smoothstep(0.,10.,P.y));
    vec3 color = pigment*(vec3(.72,.765,.80)+face*vec3(.36,.32,.29)+direct*vec3(.19,.16,.13));
    color *= ao;
    float along = abs(n.x)>abs(n.z) ? P.z : P.x;
    float storey = P.y / max(.1,detail.y);
    float material = detail.x;
    if (material > .5 && material < 2.5 && abs(n.y)<.5) {
      // Reflect a distant skyline and a pale sky. Each bay has a different
      // opening, blind height and interior light behind the reflection.
      float bay = along / 2.65;
      vec2 id = floor(vec2(bay, storey));
      float apartment = noise2(id);
      float tilt = noise2(vec2(id.x,14.5));
      vec3 r = reflect(-viewDir,n);
      float skyline = noise2(vec2(floor(18.*r.x+13.*r.z+P.x*.11+P.z*.17),31.));
      float sky = smoothstep(.03,.87,P.y/170.-.25*skyline+.17*tilt);
      float highlight = pow(max(0.,dot(r,normalize(vec3(-.24,.52,.85)))),12.);
      float light = .21 + sky*.56 + .12*tilt + .16*highlight;
      vec3 glass = mix(vec3(.10,.225,.295),pigment,light);
      glass += (apartment-.45)*.12;
      float blind = smoothstep(.62,1.,apartment);
      glass = mix(glass,vec3(.86,.84,.75),.49*blind*smoothstep(.6-blind*.5,.75,fract(storey)));
      glass *= .77+.23*smoothstep(.0,.45,1.-fract(storey));
      glass = mix(glass,vec3(.95,.78,.51),step(.962,apartment)*.39);
      glass = mix(glass,vec3(.13,.25,.30),line(bay,.028)*.72);
      glass += vec3(.10,.11,.12)*line(bay+.046,.024);
      glass *= 1.-.37*line(storey,.064);
      glass += smoothstep(.75,.99,tilt)*vec3(.09,.08,.06);
      color = glass * (.92+.14*direct)*ao;
      if (material>1.5) {
        color = mix(color,pigment,.31) + .12*pow(1.-abs(dot(n,viewDir)),2.);
      }
    } else if (material>2.5 && material<3.5) {
      color *= .93+.14*n.y+.055*sin(P.x*5.7+P.z*2.5);
    } else if (material>3.5 && material<4.5 && abs(n.y)<.5) {
      float bay = along/3.56;
      float seed = noise2(floor(vec2(bay,storey)));
      vec3 opening = mix(vec3(.19,.31,.39),vec3(.57,.71,.75),.25+.49*seed+.22*direct);
      opening *= .82+.18*smoothstep(.1,.6,1.-fract(storey));
      float frame = max(line(bay,.112),line(storey,.136));
      opening *= 1.-.18*line(bay+.5,.036);
      color = mix(opening*ao,color,frame);
    } else if (material>4.5 && abs(n.y)<.5) {
      color *= .67+.35*line(along/.96,.20);
    }
    if (heat > 0. && P.y > 20. && abs(P.x)<44. && P.z > -39. && P.z < 9.) {
      color = mix(color,thermalMap(color,n),heat*.93);
    }
    if (exposure > 0.) {
      float warmth = exposure*smoothstep(12.,125.,P.y)*max(0.,dot(n,normalize(sunPosition-P)));
      color = mix(color,color*vec3(1.,.8,.51)+vec3(.39,.16,.045),warmth*.8);
    }
    // The drawing edge travels up the structure, preceding the material.
    float trace = 1.-smoothstep(0.,.09,lag);
    color = mix(color,vec3(.60,.94,.93),trace*.86);
    gl_FragColor = vec4(color,1.);
  }`;

// One instance batch per silhouette. Vertical sections have rounded corners
// so the balcony rim and reflective balustrade catch light at different angles.
function roundSection(T) {
  const p=[], n=[], idx=[];
  for(let corner=0;corner<4;corner++){
    const angle=corner*Math.PI/2;
    const x=(corner===0||corner===3) ? .36 : -.36, z=corner<2 ? .36 : -.36;
    for(let s=0;s<=5;s++){
      const a=angle+s*Math.PI/10, u=Math.cos(a), v=Math.sin(a);
      for (const y of [-.5,.5]) {
        p.push(x+.14*u,y,z+.14*v); n.push(u,0,v);
      }
    }
  }
  const count=p.length/6;
  for(let i=0;i<count;i++){
    const a=i*2,b=(i+1)%count*2;
    idx.push(a,a+1,b,b,a+1,b+1);
  }
  for (const sign of [-1,1]) {
    const base=p.length/3;
    p.push(0,sign*.5,0); n.push(0,sign,0);
    for(let i=0;i<count;i++){
      p.push(p[i*6],sign*.5,p[i*6+2]); n.push(0,sign,0);
      const a=base+1+i,b=base+1+(i+1)%count;
      if (sign>0) idx.push(base,b,a); else idx.push(base,a,b);
    }
  }
  const g=new T.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  return g;
}

export function createFabric(T, group, uniforms) {
  const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment});
  const batches=new Map();
  const m=new T.Matrix4(), tint=new T.Color();
  let start=.1, rate=.015;
  function phase(delay, secondsPerMetre) {
    start=delay; rate=secondsPerMetre;
  }
  function draw(type) {
    const items=[];
    batches.set(type,items);
    return (x,y,z,w,h,d,ink,finish=STONE,floor=3.6,rotation=0)=>{
      items.push({x,y,z,w,h,d,ink,finish,floor,rotation,start,rate});
    };
  }
  function build(){
    for (const [type,items] of batches) {
      if (!items.length) continue;
      let geometry;
      if(type==='curve') geometry=roundSection(T);
      else if(type==='canopy') geometry=new T.CylinderGeometry(.045,.5,1,10);
      else if(type==='foliage') geometry=new T.IcosahedronGeometry(.5,0);
      else geometry=new T.BoxGeometry();
      const mesh=new T.InstancedMesh(geometry,material,items.length);
      mesh.name=type;
      const data=new Float32Array(items.length*4);
      items.forEach(({x,y,z,w,h,d,ink,finish,floor,rotation,start,rate},i)=>{
        m.makeRotationY(rotation).scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
        mesh.setMatrixAt(i,m);
        mesh.setColorAt(i,tint.setHex(ink).convertLinearToSRGB());
        data.set([finish,floor,start,rate],4*i);
      });
      geometry.setAttribute('finish',new T.InstancedBufferAttribute(data,4));
      group.add(mesh);
    }
    batches.clear();
  }
  return {box:draw('stone'), rounded:draw('curve'), leaves:draw('foliage'), shade:draw('canopy'), phase, build};
}
