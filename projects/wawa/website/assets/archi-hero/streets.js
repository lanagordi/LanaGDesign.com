import {radius} from './neighborhood.js';

// Bake the map, contact shade and cast shadows once, in the same coordinates
// as the pedestrian field. Nothing here is repainted during a camera move.
export function buildGround(T, group, {footprints, trees, cars}) {
  const diameter=radius*2;
  function surface(size,paint){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const c=canvas.getContext('2d'), s=size/diameter;
    c.setTransform(s,0,0,s,size/2,size/2);
    paint(c);
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    return texture;
  }
  const streets=surface(1024,c=>{
    function rect(x,z,w,d,ink,r=0) {
      c.fillStyle=ink;
      c.beginPath(); c.roundRect(x-w/2,z-d/2,w,d,r); c.fill();
    }
    rect(0,0,diameter,diameter,'#dae3dd');
    rect(0,0,105,94,'#e9e7df',5);
    rect(0,88,53,55,'#becfb1',8);
    for (let x=-120;x<=120;x+=3) {
      rect(x,0,.10,diameter,'#60798542');
      rect(0,x,diameter,.10,'#60798542');
    }
    rect(0,0,8,diameter,'#f5f1e7');
    rect(0,34,123,5.2,'#f7f6f0');
    rect(0,71,130,4,'#f7f6f0');
    for (const s of [-1,1]){
      rect(s*25,41,39,5.1,'#9eb893',2.55);
      rect(s*28,23,35,2.5,'#b9c89f',1.25);
      rect(s*49,0,3.5,89,'#9bb694',1.75);
      rect(s*67,0,2,diameter,'#a3ba9d');
      rect(s*28,65,37,3.2,'#a5bf97',1.5);
    }
    function road(x,z,angle){
      c.save(); c.translate(x,z); c.rotate(angle);
      rect(0,0,diameter,14.5,'#f5f6f1');
      rect(0,0,diameter,11.7,'#a6b4b8');
      for(let i=-115;i<=115;i+=5) rect(i,0,2.65,.29,'#f7f6f4');
      for(const side of [-1,1])rect(0,5.31*side,diameter,.17,'#e5edef');
      c.restore();
    }
    road(0,53,0); road(0,-49,0);
    for(const x of [-58,58]) road(x,0,Math.PI/2);
    for(const x of [-58,58]) for(const z of [53,-49]) {
      rect(x,z,11.7,11.7,'#a6b4b8');
      for(const side of [-1,1])for(let k=-3;k<=3;k++) {
        rect(x+side*8,z+k*1.5,3.3,.79,'#f8f7f3');
        rect(x+k*1.5,z+side*8,.79,3.3,'#f8f7f3');
      }
    }
    for(let k=-3;k<=3;k++)rect(1,53+1.5*k,4.7,.81,'#f8f7f3');
    for(const {x,z,w,d} of footprints) {
      rect(x,z,w,d,'#b6c5c2');
      c.strokeStyle='#698f8e';c.lineWidth=.42;c.strokeRect(x-w/2,z-d/2,w,d);
      c.beginPath();c.moveTo(x-w/2,z-d/2);c.lineTo(x+w/2,z+d/2);c.stroke();
    }
  });

  const shade=surface(768,c=>{
    for (const {x,z,w,d,h} of footprints){
      const X=-h*.52, Z=-h*.23;
      c.beginPath();
      c.moveTo(x+w/2,z+d/2);c.lineTo(x-w/2,z+d/2);
      c.lineTo(x-w/2+X,z+d/2+Z); c.lineTo(x-w/2+X,z-d/2+Z);
      c.lineTo(x+w/2+X,z-d/2+Z); c.lineTo(x+w/2,z-d/2);
      c.closePath();
      c.fillStyle='#17395637'; c.fill();
      c.shadowColor='rgba(15,39,66,.52)';c.shadowBlur=13;
      c.fillStyle='#234058c5'; c.fillRect(x-w*.5,z-d*.5,w,d);
      c.shadowBlur=0;
    }
    for(const {x,z,size} of trees) {
      c.fillStyle='rgba(15,39,54,.23)';c.beginPath();
      c.ellipse(x-size*.28,z-size*.12,size*.5,size*.37,.42,0,Math.PI*2); c.fill();
    }
    c.fillStyle='#29435977';
    for (const {x,z,across} of cars) {
      const w=across?5.4:2.4,d=across?2.4:5.4;
      c.fillRect(x-w*.5-.7,z-d*.5-.45,w,d);
    }
  });

  function disc(texture,y,order,transparent) {
    const material=new T.MeshBasicMaterial({map:texture,transparent,depthWrite:!transparent});
    const plane=new T.Mesh(new T.CircleGeometry(radius,192),material);
    plane.rotation.x=-Math.PI/2;
    plane.position.y=y; plane.renderOrder=order;
    group.add(plane); return plane;
  }
  disc(streets,0,0,false);
  const shadeLayer=disc(shade,.063,-2,true);
  const edge=new T.Mesh(new T.CylinderGeometry(radius,radius-.36,2.3,192,1,true),
    new T.MeshBasicMaterial({color:0x87a6ac}));
  edge.position.y=-1.16;
  group.add(edge);
  const feather=surface(256,c=>{
    const ramp=c.createRadialGradient(0,0,0,0,0,radius);
    ramp.addColorStop(0,'#194e61a3'); ramp.addColorStop(.75,'#194e6159');
    ramp.addColorStop(.9,'#194e611f'); ramp.addColorStop(1,'#194e6100');
    c.fillStyle=ramp;c.fillRect(-radius,-radius,diameter,diameter);
  });
  const shadow=disc(feather,-4.4,-5,true);
  shadow.scale.setScalar(1.14);
  return shadeLayer;
}
