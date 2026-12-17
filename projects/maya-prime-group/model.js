// On-demand architectural maquette. The two podium levels and 34 residential
// levels share the footprint, rounded balcony edges and pool of the site plan.
window.createMayaModel = function createMayaModel(host) {
  "use strict";
  const T = window.THREE;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2",{alpha:false,antialias:true,powerPreference:"low-power"});
  if (!context) throw new Error("WebGL unavailable");
  const renderer = new T.WebGLRenderer({canvas,context,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.75));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  host.replaceChildren(canvas);

  const scene = new T.Scene();
  scene.background = new T.Color(0xe9e6da);
  const camera = new T.OrthographicCamera(-42,42,34,-34,.5,340);
  const group = new T.Group();
  scene.add(group);
  scene.add(new T.HemisphereLight(0xfff2d8,0xc0c4aa,2.05));
  const sun = new T.DirectionalLight(0xffe8c3,3.1);
  sun.position.set(-42,90,57);
  sun.target.position.set(0,24,0);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera,{left:-44,right:44,top:55,bottom:-48,near:1,far:190});
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.normalBias = .035;sun.shadow.bias = -.00025;
  scene.add(sun,sun.target);
  const fill = new T.DirectionalLight(0xd2e5e0,.65);
  fill.position.set(40,40,-32);scene.add(fill);

  const material = (color,roughness=.75,metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});
  const stone=material(0xd2bea0), cap=material(0xeadbc3), board=material(0xbfb49c);
  const glass=material(0x45534c,.23,.36), bronze=material(0x584b3a,.4,.55);
  const railing=material(0x79877a,.25,.3), lightBronze=material(0x92816a,.4,.3);
  const pool=material(0x75a8a0,.19,.15), oak=material(0x977550), linen=material(0xe9dfc9);
  const greenery=material(0x74876c), silvery=material(0x93a087);
  const unitBox = new T.BoxGeometry(1,1,1);
  const matrix = new T.Object3D();
  function block(w,h,d,x,y,z,mat) {
    const mesh = new T.Mesh(unitBox,mat);
    mesh.scale.set(w,h,d);mesh.position.set(x,y,z);
    mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh);
    return mesh;
  }
  function outline(w,d,r) {
    const x=-w/2,y=-d/2;
    const shape=new T.Shape();
    shape.moveTo(x+r,y);shape.lineTo(x+w-r,y);
    shape.quadraticCurveTo(x+w,y,x+w,y+r);
    shape.lineTo(x+w,y+d-r);shape.quadraticCurveTo(x+w,y+d,x+w-r,y+d);
    shape.lineTo(x+r,y+d);shape.quadraticCurveTo(x,y+d,x,y+d-r);
    shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);
    return shape;
  }
  function roundedGeo(w,d,h,r,wall=0) {
    const shape=outline(w,d,r);
    if (wall) shape.holes.push(outline(w-2*wall,d-2*wall,Math.max(.05,r-wall)));
    const geometry=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:8});
    geometry.rotateX(-Math.PI/2);
    return geometry;
  }
  function place(geometry,mat,x,y,z) {
    const mesh=new T.Mesh(geometry,mat);
    mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
    return mesh;
  }
  function repeat(geometry,mat,poses) {
    if (!poses.length) return;
    const mesh=new T.InstancedMesh(geometry,mat,poses.length);
    const tint = new T.Color();
    poses.forEach(([x,y,z,sx=1,sy=1,sz=1,turn=0,color],i) => {
      matrix.position.set(x,y,z);matrix.scale.set(sx,sy,sz);matrix.rotation.set(0,turn,0);
      matrix.updateMatrix();mesh.setMatrixAt(i,matrix.matrix);
      if (color !== undefined) mesh.setColorAt(i,tint.setHex(color));
    });
    mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  }

  const ground = new T.Mesh(new T.PlaneGeometry(360,360),material(0xe5e0d2));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.81;ground.receiveShadow=true;scene.add(ground);
  place(roundedGeo(42.5,26,.68,1.8),board,0,-.74,0);
  place(roundedGeo(42.1,25.6,.34,1.65),cap,0,-.08,0);
  // Low colonnade, with a long lap pool along its sunny front edge.
  block(33.5,3.8,12,-1,2.17,-2.5,glass);
  place(roundedGeo(36.5,15,.36,1.15),stone,-1,.27,-1.55);
  place(roundedGeo(36.5,15,.53,1.15),cap,-1,4.13,-1.55);
  const columns=[];
  for(let i=0;i<10;i++) {
    const x=-17.3+i*3.62;
    columns.push([x,2.38,5.27,.43,3.55,.52],[x,2.38,-8.4,.43,3.55,.52]);
  }
  for(let i=0;i<27;i++) columns.push([-17+i*1.24,2.26,3.57,.075,3.6,.1]);
  repeat(unitBox,stone,columns.slice(0,20));repeat(unitBox,bronze,columns.slice(20));
  block(24.8,.21,4.4,-.9,.34,8.18,stone);
  block(24.1,.1,3.75,-.9,.46,8.18,pool);
  const reflections=[];
  for(let i=0;i<29;i++) {
    const x=-12+(i*3.71)%22.3,z=6.58+(i*.73)%3.12;
    reflections.push(x,.518,z,x+.3+(i%4)*.09,.518,z+.045);
  }
  const waterLines=new T.BufferGeometry();
  waterLines.setAttribute("position",new T.Float32BufferAttribute(reflections,3));
  group.add(new T.LineSegments(waterLines,new T.LineBasicMaterial({color:0xc9dcd0,transparent:true,opacity:.7})));
  for(const x of [-8.5,-5.3,2.5,5.7,8.9]) {
    block(1.05,.14,2.05,x,.53,11,oak);block(.97,.12,1.78,x,.64,11,linen);
  }
  for(let step=0;step<3;step++) block(4.5,.11*(step+1),.52,-13.4,.26+.055*(step+1),7.2-step*.45,stone);

  const tx=-4.25,tz=-1.95;
  const floorStep=1.43,baseY=4.67;
  const facadeColors=[0x68766a,0x858975,0x46584e,0x9a957e,0x5f7165,0x758273];
  const glazing=[], fins=[], allTrims=[];
  for(const [first,count,w,d] of [[0,32,20.6,11.8],[32,2,19.2,10.6]]) {
    const round=2.45;
    const start=baseY+first*floorStep;
    place(roundedGeo(w-1.7,d-1.65,count*floorStep,round-.72),glass,tx,start,tz);
    const levels = Array.from({length:count},(_,i)=>[tx,start+i*floorStep,tz]);
    repeat(roundedGeo(w,d,.24,round),stone,levels);
    repeat(roundedGeo(w+.045,d+.045,.065,round),cap,levels.map(([x,y,z])=>[x,y+.185,z]));
    repeat(roundedGeo(w-.21,d-.21,.38,round-.09,.08),railing,levels.map(([x,y,z])=>[x,y+.25,z]));
    repeat(roundedGeo(w-.17,d-.17,.045,round-.07,.085),bronze,levels.map(([x,y,z])=>[x,y+.625,z]));
    const flightWidth=w-5;
    for(let col=0;col<=12;col++) {
      const x=tx-flightWidth*.5+col*flightWidth/12;
      for(const side of [-1,1]) {
        fins.push([x,start+count*floorStep/2,tz+side*(d/2-.78),.072,count*floorStep,.11]);
        if(col<12) for(let floor=0;floor<count;floor++) {
          const tone=facadeColors[(floor*7+col*3+(floor%4)*col+(side+1))%facadeColors.length];
          glazing.push([x+flightWidth/24,start+floor*floorStep+.82,tz+side*(d/2-.8),flightWidth/12-.095,.97,.034,0,tone]);
        }
      }
    }
    for(let col=0;col<6;col++) {
      const z=tz-(d-4.9)/2+col*(d-4.9)/5;
      fins.push([tx-w/2+.8,start+count*floorStep/2,z,.11,count*floorStep,.068],[tx+w/2-.8,start+count*floorStep/2,z,.11,count*floorStep,.068]);
    }
    for(let row=0;row<count;row++) {
      allTrims.push([tx+4.45,start+row*floorStep+.72,tz+d*.5,.88,floorStep,.18]);
    }
  }
  repeat(unitBox,material(0xffffff,.28,.23),glazing);
  repeat(unitBox,bronze,fins);
  repeat(unitBox,bronze,allTrims);
  for(const x of [tx+3.99,tx+4.91]) {
    block(.095,32*floorStep,.27,x,baseY+16*floorStep,tz+5.86,lightBronze);
  }
  const topY=baseY+34*floorStep;
  place(roundedGeo(19.9,11.3,.34,2.4),cap,tx,topY,tz);
  place(roundedGeo(7.2,3.35,.57,.6),stone,tx-1,topY+.34,tz-1);

  const trees=[
    [-18.2,.24,8.8,1.16],[16.9,.24,9,1.03],[18.3,.24,-6,1.17],[-17.9,.24,-10.4,1.02],
    [-12.6,4.66,4.7,.68],[-8.6,4.66,4.9,.62],[2.3,4.66,4.8,.65],
    [9.1,4.66,-5.5,.87],[13.4,4.66,-4.5,.87],[13.7,4.66,.7,.89],[9.8,4.66,2.15,.68]
  ];
  const trunks=[], crowns=[], tips=[], pots=[];
  for(const [x,y,z,s] of trees) {
    pots.push([x,y+.08,z,1.6*s,.16,1.6*s]);
    trunks.push([x,y+1.0*s,z,s,s,s]);
    crowns.push([x,y+2.12*s,z,1.0*s,1.22*s,.94*s],[x+.53*s,y+1.98*s,z+.15*s,.72*s,.93*s,.76*s]);
    tips.push([x-.36*s,y+2.35*s,z+.15*s,.78*s,.87*s,.72*s]);
  }
  repeat(unitBox,stone,pots);
  repeat(new T.CylinderGeometry(.11,.16,1.88,7),oak,trunks);
  repeat(new T.IcosahedronGeometry(1,1),greenery,crowns);
  repeat(new T.IcosahedronGeometry(1,1),silvery,tips);

  let azimuth=.41,elevation=.18,zoom=1,aspect=1;
  const target=new T.Vector3(-2.1,25.5,0);
  let requested=0;
  function draw() {
    requested=0;
    if (!host.offsetWidth || !host.offsetHeight) return;
    const span=Math.max(63,45/aspect)/zoom;
    camera.left=-span*aspect/2;camera.right=span*aspect/2;
    camera.top=span/2;camera.bottom=-span/2;
    camera.position.set(target.x+100*Math.sin(azimuth)*Math.cos(elevation),target.y+100*Math.sin(elevation),target.z+100*Math.cos(azimuth)*Math.cos(elevation));
    camera.lookAt(target);camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }
  function queueDraw() { if(!requested) requested=requestAnimationFrame(draw); }
  function resize() {
    const w=host.clientWidth,h=host.clientHeight;
    if(!w || !h) return;
    aspect=w/h;renderer.setSize(w,h,false);queueDraw();
  }
  function turn(amount) {azimuth+=amount;queueDraw();}
  function reset() {azimuth=.41;elevation=.18;zoom=1;queueDraw();}
  let drag=null;
  host.addEventListener("pointerdown",e=>{
    if(e.button!==0 || drag) return;
    host.focus({preventScroll:true});host.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  host.addEventListener("pointermove",e=>{
    if(!drag || drag.id!==e.pointerId) return;
    azimuth-=(e.clientX-drag.x)*.009;
    elevation=Math.max(.045,Math.min(.94,elevation+(e.clientY-drag.y)*.005));
    drag.x=e.clientX;drag.y=e.clientY;queueDraw();
  });
  host.addEventListener("lostpointercapture",()=>{drag=null;});
  host.addEventListener("pointerup",e=>{if(host.hasPointerCapture(e.pointerId))host.releasePointerCapture(e.pointerId);drag=null;});
  host.addEventListener("wheel",e=>{
    e.preventDefault();zoom=Math.max(.76,Math.min(1.75,zoom*Math.exp(-e.deltaY*.001)));queueDraw();
  },{passive:false});
  host.addEventListener("keydown",e=>{
    if(e.key==="ArrowRight")turn(-.13);
    else if(e.key==="ArrowLeft")turn(.13);
    else if(e.key==="ArrowUp")elevation=Math.min(.94,elevation+.08);
    else if(e.key==="ArrowDown")elevation=Math.max(.045,elevation-.08);
    else if(e.key==="Home")reset();
    else return;
    e.preventDefault();queueDraw();
  });
  host.addEventListener("dblclick",reset);
  new ResizeObserver(resize).observe(host);resize();
  return {turn,reset,resize};
};
