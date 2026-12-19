import {createFabric, CURTAIN, RAIL, LEAF, WINDOW, LOUVRE} from './facades.js';

export const radius = 116;
const ivory = 0xf5f4ed, limestone = 0xe9e4d8, pearl = 0xf2f7f8;
const zinc = 0x708c94, champagne = 0xc5ad91, glass = 0x9dc8d4, rim = 0xaec9ce;
const blocks = [
  // Street fronts are left open towards the viewer, stepping up at the rear.
  [-88, -35, 21, 23, 9],[-72,-33,10,20,6],[-83,-9,23,18,13],
  [-83,15,22,18,6],[-80,39,22,17,4],[-87,57,13,12,3],
  [-60,-69,23,24,17],[-32,-72,19,30,8],[-10,-82,16,21,6],
  [13,-76,21,25,12],[40,-77,18,24,6],[62,-67,15,23,9],
  [83,-53,16,19,5],[82,-26,23,21,15],[99,-21,8,16,6],
  [81,-3,20,16,7],[96,4,7,13,4],[80,23,21,20,5],[77,43,19,12,4],
  [-59,72,19,17,4],[-34,74,19,21,3],[47,74,21,18,3],
  [-5,-103,14,10,4],[24,-99,20,11,4]
];

export function buildDistrict(T,group,uniforms) {
  const {box,rounded,leaves,shade,phase,build}=createFabric(T,group,uniforms);
  let state=5399;
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const choose=colors=>colors[Math.floor(random()*colors.length)];
  const footprints=[], trees=[], cars=[];
  const outlines=[], times=[];
  // The architectural drawing follows the same footprints and roof lines.
  function outline(x,z,w,d,h,delay,rate,major=false){
    const corners=[[-1,-1],[-1,1],[1,1],[1,-1]];
    function stroke(i,y,j,v){
      for(const [k,level] of [[i,y],[j,v]]){
        const [u,s]=corners[k%4];
        outlines.push(x+u*w/2,level,z+s*d/2);
        times.push(delay+level*rate);
      }
    }
    for(let k=0;k<4;k++){
      stroke(k,0,k,h);
      for(let y=0;y<h-.1;y+=major?3.6:7.2) stroke(k,y,k+1,y);
      stroke(k,h,k+1,h);
    }
  }
  function tree(x,z,size,base=0) {
    if(!base) trees.push({x,z,size});
    const trunk=size*.072;
    box(x,base+size*.31,z,trunk,size*.62,trunk,0x87705c);
    const tint=choose([0x779c76,0x8cab7b,0x678e76,0x668e78,0x8fad78]);
    for(let j=0;j<7;j++){
      const a=j*2.4, r=j===0?0:size*(.11+.12*random());
      const w=size*(.34+random()*.20);
      leaves(x+r*Math.cos(a),base+size*(j===0?.83:.55+random()*.21),z+r*Math.sin(a),
        w,w*(1+random()*.38),w,j%3===0?0xacc78a:tint,LEAF,1,a);
    }
  }
  function garden(x,y,z,w,d) {
    rounded(x,y+.36,z,w,.72,d,limestone);
    rounded(x,y+.77,z,w-.16,.15,d-.16,0x6d906b);
    for(let i=0;i<w/1.6;i++){
      leaves(x-w*.45+i*1.52,y+1,z,2,.85+.68*random(),d,choose([0x7c9b64,0x61836c,0x92af73]),LEAF);
    }
  }
  function roof(x,h,z,w,d,variant=0) {
    // Recessed plant room, small vents and a photovoltaic strip.
    box(x,h+.26,z,w,.52,d,pearl);
    box(x,h+.55,z,w-.94,.18,d-.94,0xb1bfc2);
    if(variant===1){
      box(x-w*.1,h+1.72,z-d*.13,w*.68,2.27,d*.41,limestone);
      box(x-w*.1,h+2.98,z-d*.13,w*.74,.4,d*.47,pearl);
      garden(x,h+.65,z+d*.27,w*.85,2.9);
      return;
    }
    if(variant===2){
      rounded(x,h+2.1,z,w*.72,3,d*.68,glass,CURTAIN);
      rounded(x,h+3.72,z,w*.79,.52,d*.75,ivory);
      return;
    }
    if(variant===3){
      box(x+w*.26,h+1.34,z,w*.19,1.52,d*.70,limestone,LOUVRE);
      for(let k=0;k<3;k++)box(x-w*.17,h+1.04,z+(k-1)*d*.24,w*.42,.90,d*.18,zinc);
      return;
    }
    box(x-w*.16,h+1.65,z-1,w*.38,2.4,d*.36,0xe6e6dd,LOUVRE);
    for (let i=-1;i<=1;i++) {
      box(x+w*.25,h+.96,z+i*d*.20,w*.22,.69,d*.174,0x587c8e);
      box(x+w*.25,h+1.31,z+i*d*.20,.14,.06,d*.174,pearl);
    }
  }
  function podium(x,z,w,d,start){
    footprints.push({x,z,w,d,h:21});
    phase(start,.038);
    outline(x,z,w,d,21,start,.038);
    rounded(x,9.5,z,w-2,19,d-2,0x81aaba,CURTAIN,5);
    for(let i=1;i<=4;i++){
      const y=i*5;
      rounded(x,y-.26,z,w+1,.66,d+1,ivory);
      if(i!==4) rounded(x,y-.85,z,w,.5,d,champagne);
    }
    for(let i=-3;i<=3;i++){
      box(x+i*(w-5)/6,10,z+d*.5,.73,20,.8,ivory);
      box(x+w*.5,10,z+i*(d-5)/6,.76,20,.73,limestone);
    }
    rounded(x,20.32,z,w-.76,.86,d-.76,0xb8c5bb);
    rounded(x,5.1,z+d/2+.8,w,.51,5,limestone);
    for(let i=-2;i<=2;i++){
      box(x+i*(w-8)/4,2.29,z+d/2-.86,3.4,4.46,.3,0x28485b);
    }
    garden(x,20.6,z+d/2-2,w-6,2.1);
    for (let j=-1;j<=1;j++) tree(x+j*10,z+d*.5-4.4,4.3+random()*2,20.6);
  }
  function tower(x,z,levels,hand,delay){
    const fh=3.6, top=fh*levels, rate=(2.76-delay)/(top+8);
    phase(delay,rate);
    outline(x,z,33,29,top+6,delay,rate,true);
    // A continuous glazed core, recessed loggias and two planted sky lobbies.
    rounded(x,top/2,z,31,top,27,glass,CURTAIN,fh);
    const offset=hand*6.9;
    for(let i=6;i<=levels;i++){
      const y=i*fh, terrace=i===18||i===31||i===levels;
      const projection=terrace?1.8:0;
      rounded(x,y,z,33+projection,.44,29+projection,pearl);
      if(i===levels) continue;
      // The white balcony edges turn around the two outer corners.
      const w=14.6+.9*Math.sin(i*.27+hand);
      rounded(x+offset,y+.05,z+.92,w+3.2,.46,32+projection,ivory);
      rounded(x+offset,y+.85,z+15.1,w+2.7,1.12,3.2+projection,rim,RAIL,fh);
      rounded(x+offset,y+1.45,z+15.1,w+2.8,.11,3.28+projection,pearl);
      box(x+hand*15.32,y+.85,z+7,1.1,1.14,13.2,rim,RAIL,fh);
      if(terrace||i%8===4) garden(x+offset,y+.35,z+15.89,terrace?14:6,1.18);
    }
    // Limestone blades frame the sun shades, with a perforated bronze centre.
    for (const k of [-1,1]) {
      const bladeH=top+(k===hand?5.8:2.9);
      box(x+k*10.9,bladeH/2,z+13.96,1.38,bladeH,2.15,ivory);
      box(x+15.52,bladeH/2,z+k*7.25,1.58,bladeH,1.28,ivory);
    }
    const bayX=x-hand*5.72;
    for (let i=-2;i<=2;i++) {
      box(bayX+i*1.08,top/2,z+14.2,.38,top,1.78,i%2?champagne:limestone);
      box(x+15.73,top/2,z+i*1.09,1.41,top,.44,champagne);
    }
    // A different stepped profile on each tower keeps the silhouette original.
    rounded(x,top+1.69,z-1.5,28,3.23,22.3,glass,CURTAIN,3.2);
    rounded(x,top+3.39,z-1.5,29,.43,23.8,ivory);
    roof(x+hand*3,top+3.53,z-1.7,18,15);
    box(x+hand*10.9,top+3,z,1.38,6.04,28.3,pearl);
    for(let j=0;j<8;j++) box(x+hand*6.8,top+6,z+3.3+j*1.42,9.4,.35,.44,limestone);
    garden(x-hand*4,top+.34,z+11.8,12,2);
  }
  podium(-26,-7,41,47,.25);
  podium(23,-14,39,49,.37);
  tower(-25,-12,45,-1,.32);
  tower(22,-19,40,1,.50);
  blocks.forEach(([x,z,w,d,floors],i)=>{
    const h=floors*3.6, start=.3+random()*.58+Math.hypot(x,z)*.005;
    const rate=(.56+random()*.48)/h;
    phase(start,rate);
    const ink=choose([0xf2eee6,0xe4eae8,0xf0eee7,0xe6e7df]);
    const shape=i%4===0?rounded:box;
    footprints.push({x,z,w,d,h});
    outline(x,z,w,d,h,start,rate);
    shape(x,h*.5,z,w,h,d,ink,i%3===1?CURTAIN:WINDOW);
    for(let j=1;j<=floors;j++) {
      const y=j*3.6;
      if(i%3===1||i%4===0) shape(x,y,z,w+.93,.66,d+.79,ivory);
      if(i%3!==1) {
        const b=x-w*.127;
        rounded(b,y-.08,z+d/2,w*.54,.46,3.7,pearl);
        if (j!==floors) box(b,y+.61,z+d/2+1.43,w*.49,.94,.43,rim,RAIL);
      }
    }
    for(const sign of [-1,1]){
      box(x+sign*(w/2-.54),h/2,z+d/2,1.21,h,.82,ink);
      box(x+w/2,h/2,z+sign*d*.27,.67,h,1.13,ink);
    }
    roof(x,h,z,w+.72,d+.72,i%4);
  });
  // Planting along the shopfronts, boulevard and pedestrian square.
  for(const sign of [-1,1]){
    for(let i=0;i<14;i++){
      const x=sign*(49+random()*1.9),z=-46+i*7.1;
      if(Math.abs(z+46)<5) continue;
      phase(.84+i*.046,.069);
      tree(x,z,6+random()*4);
    }
    for(let i=0;i<10;i++){
      phase(1.25+i*.046,.062);
      tree(sign*(67+random()),-43+i*10,6+random()*3.5);
    }
  }
  for (let i=-6;i<=6;i++){
    if(Math.abs(i)<1)continue;
    phase(1.28+Math.abs(i)*.073,.08);
    tree(i*7.1,40.3+random()*1.15,7+random()*3);
    if(i%2)tree(i*6.7,23.5,5.6+random()*1.25);
    if(Math.abs(i)<5)tree(i*9.1,65+random()*1.9,6+random()*2);
  }
  for(let j=-3;j<=3;j++){
    phase(1.10+j*.064,.076);
    tree(j*7,87+random()*3,7+random()*2);
    if(j!==0)tree(j*7,95+random()*4,6+random()*3);
  }
  // Human scale at the entrances. Café tables, benches, people and traffic.
  phase(1.33,.15);
  for(const sign of [-1,1]) {
    for(let i=0;i<4;i++){
      const x=(15+i*7)*sign;
      box(x,1.7,27,.16,3.4,.16,zinc);
      shade(x,3.6,27,5.6,1,5.6,ivory);
      rounded(x,.83,27,2.4,.25,1.6,champagne);
      box(x,.43,38,5,.85,1.3,0xb38e76);
    }
    for(let j=0;j<16;j++){
      const x=sign*(random()*41+2),z=31+random()*5;
      const height=1.54+random()*.45;
      box(x,height*.45,z,.62,height*.89,.47,choose([0x193550,0x346079,0xa97252,0xe4ccc0]));
      leaves(x,height*.95,z,.56,.59,.54,0x705852,LEAF);
    }
  }
  for (let i=-2;i<=2;i++){
    garden(i*7.75,.15,82,6,1.9);
    box(i*8,.55,80,4.8,1.1,1.46,champagne);
  }
  function car(x,z,across) {
    const tint=choose([0x456279,0xecf0ed,0x667581,0x355261,0xb7c5c8,0xf6f7fa]);
    rounded(x,.72,z,across?4.9:2.1,1.1,across?2.1:4.9,tint);
    rounded(x,1.36,z,across?3.1:1.9,.68,across?1.9:3.1,0x385062);
    rounded(x,1.72,z,across?2.4:1.9,.15,across?1.9:2.4,tint);
    cars.push({x,z,across});
  }
  for (const x of [-80,-50,-28,16,38,71])car(x,53+choose([-2.6,2.6]),true);
  for (const z of [-40,7,34,68])car(58+choose([-2.7,2.7]),z,false);
  car(-56,-13,false); car(-60,40,false);
  build();

  const lineGeo=new T.BufferGeometry();
  lineGeo.setAttribute('position',new T.Float32BufferAttribute(outlines,3));
  lineGeo.setAttribute('when',new T.Float32BufferAttribute(times,1));
  const drawing = new T.LineSegments(lineGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`
      uniform float construction;
      attribute float when;
      varying float t;
      void main(){ t = construction - when;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float t;
      void main(){
        float a=smoothstep(-.65,-.57,t)*(1.-smoothstep(-.11,.06,t));
        gl_FragColor=vec4(.077,.56,.60,a*.76);
      }`
  }));
  group.add(drawing);
  return {footprints,trees,cars,drawing};
}
