import * as T from '../../vendor/three/three.module.min.js';
import {buildDistrict,radius} from './neighborhood.js';
import {buildGround} from './streets.js';
import {createFlow} from './pedestrian-flow.js';
import {createSolar} from './solar.js';
import {createDaylight} from './daylight.js';

const {lerp, smoothstep, degToRad} = T.MathUtils;

// Continuous camera positions at the four handoffs. Start with the street
// canyons, lower the view to read the façades, then rise to see the roofs.
const views = [
  [25, 28, 516], [-14, 33, 531], [25, 33, 531], [38, 39, 552], [25, 28, 516]
];

export function createDistrict(canvas) {
  const context = canvas.getContext('webgl2',{antialias:true,alpha:true});
  if (!context) return null;
  const renderer = new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30,1,1,1200);
  const target = new T.Vector3();
  const resolution = {value:new T.Vector2()};
  const uniforms = {
    construction:{value:3.3}, progress:{value:0}, heat:{value:0},
    cutHeight:{value:180}, exposure:{value:0}, sunPosition:{value:new T.Vector3()}
  };
  const city = new T.Group();
  city.name = 'WAWA district';
  scene.add(city);
  const district = buildDistrict(T,city,uniforms);
  const shade = buildGround(T,city,district);
  const wind = createFlow(T,resolution,district.footprints,radius,district.trees);
  city.add(wind.group);
  const solar = createSolar(T,city,camera);
  const floor = new T.Group();
  scene.add(floor);
  const daylight = createDaylight(T,floor);

  function resize(width) {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1,2));
    renderer.setSize(width,width,false);
    resolution.value.set(width,width);
  }

  function render(index, progress, rotation, construction) {
    const t = smoothstep(progress,0,1);
    const [startYaw,startTilt,startDistance] = views[index];
    const [endYaw,endTilt,endDistance] = views[index+1];
    let yaw = lerp(startYaw,endYaw,t);
    let tilt = lerp(startTilt,endTilt,t);
    let distance = lerp(startDistance,endDistance,t);
    target.set(0,56,0);
    if (index === 1) {
      tilt -= 9*Math.sin(t*Math.PI);
      distance -= 26*Math.sin(t*Math.PI);
    }

    // Slice at the left tower's 25th slab, separate that storey and
    // follow it into a close-up. Reverse the move before returning to wind.
    const section = index === 3 ? smoothstep(progress,0,.085)*(1-smoothstep(progress,.925,1)) : 0;
    const zoom = index === 3 ? smoothstep(progress,.085,.27)*(1-smoothstep(progress,.74,.925)) : 0;
    uniforms.cutHeight.value = lerp(180,89.65,section);
    if (index === 3) {
      floor.position.set(-25,90+zoom*110,-12);
      target.set(-26.75*zoom,lerp(56,201.7,zoom),-12*zoom);
      yaw = lerp(yaw,25-12*t,zoom);
      tilt = lerp(tilt,32+6*t,zoom);
      distance *= Math.pow(92/distance,zoom);
    }
    // Soften the edge of the receding streets while the section moves out.
    if (zoom > 0 && zoom < 1) {
      const edge = 46*(1-smoothstep(zoom,0,.065)+smoothstep(zoom,.82,1));
      canvas.style.maskImage = `radial-gradient(closest-side, black ${71+edge}%, transparent ${100+edge}%)`;
    } else if (canvas.style.maskImage) {
      canvas.style.removeProperty('mask-image');
    }
    const azimuth = degToRad(yaw + rotation);
    const elevation = degToRad(tilt);
    camera.position.setFromSphericalCoords(distance,Math.PI/2-elevation,azimuth).add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();

    const strength = smoothstep(progress,0,.095)*(1-smoothstep(progress,.91,1));
    uniforms.construction.value = construction;
    district.drawing.visible = construction < 3;
    city.visible = zoom < 1;
    uniforms.progress.value = progress;
    uniforms.heat.value = index === 1 ? strength : 0;
    uniforms.exposure.value = index === 2 ? strength : 0;
    const flow = index === 0 ? strength : 0;
    shade.material.opacity = smoothstep(construction,.55,2.56)*(1-.35*flow);
    wind.update(progress*6,flow);
    uniforms.sunPosition.value.copy(solar(progress,uniforms.exposure.value));
    daylight(progress,section === 1 ? strength : 0);
    renderer.render(scene,camera);
  }

  function dispose() {
    const resources = new Set();
    scene.traverse(node => {
      if (node.isInstancedMesh) resources.add(node);
      if (node.geometry) resources.add(node.geometry);
      const material = node.material;
      if (!material) return;
      resources.add(material);
      if (material.map) resources.add(material.map);
      for (const {value} of Object.values(material.uniforms || {})) {
        if (value?.isTexture) resources.add(value);
      }
    });
    for (const resource of resources) resource.dispose();
    renderer.dispose();
  }

  return {render,resize,dispose};
}
