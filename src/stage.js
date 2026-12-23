import * as THREE from 'three';
import { BONES } from './routine.js';
import { normalizeAvatar } from './avatar.js';

export function createStage(container) {
  let appearance=normalizeAvatar(),view='body';
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#151220', .055);
  const camera = new THREE.PerspectiveCamera(33, 1, .1, 60);
  camera.position.set(0, 1.75, 6.7);
  camera.lookAt(0, 1.35, 0);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Animated 3D dance instructor');
  scene.add(new THREE.HemisphereLight('#eee2ff', '#221a45', 2.4));
  const key = new THREE.DirectionalLight('#fff0e4', 4);
  key.position.set(-2, 5, 4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); scene.add(key);
  const rim = new THREE.PointLight('#bd9aff', 12, 12); rim.position.set(2, 3, -1); scene.add(rim);
  const cyan = new THREE.PointLight('#a3ffff', 8, 10); cyan.position.set(-3, 1.5, 1); scene.add(cyan);
  const mat = (color, roughness = .55) => new THREE.MeshStandardMaterial({ color, roughness });
  const lilac = mat('#b19aff'), skin = mat('#f3c5a5'), dark = mat('#252236'), white = mat('#f9f5ff');
  const hair = mat('#30273f'), pink = mat('#f2a4d5');
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 20);
  function mesh(geo, material, scale, parent = scene) {
    const m = new THREE.Mesh(geo, material); m.scale.set(...scale); m.castShadow = true; parent.add(m); return m;
  }
  const dancer = new THREE.Group(); scene.add(dancer);
  const limbs = new Map();
  for (const [a, b] of BONES.filter(([a,b]) => !(a === 11 && b === 12) && !(a === 11 && b === 23) && !(a === 12 && b === 24) && !(a === 23 && b === 24))) {
    const leg = a >= 23;
    const sleeve = a === 11 || a === 12;
    limbs.set(`${a}-${b}`, mesh(cylinder, leg ? dark : sleeve ? lilac : skin, [leg ? .105 : sleeve ? .095 : .067, 1, leg ? .105 : .075], dancer));
  }
  const joints = {};
  for (const id of [13,14,15,16,25,26]) joints[id] = mesh(sphere, id >= 25 ? dark : skin, [id >= 25 ? .105 : .072, id >= 25 ? .105 : .072, id >= 25 ? .105 : .072], dancer);
  const topGeometry={crop:new THREE.CylinderGeometry(.3,.245,.62,24),tee:new THREE.CylinderGeometry(.31,.28,.84,24),jacket:new THREE.CylinderGeometry(.32,.29,.8,24)};
  const torso = mesh(topGeometry.crop, lilac, [1,1,.65], dancer);
  const waist = mesh(new THREE.CylinderGeometry(.22,.24,.22,24), skin, [1,1,.65], dancer);
  const hips = mesh(sphere, dark, [.3,.22,.19], dancer);
  const belt = mesh(new THREE.TorusGeometry(.24,.025,8,32), pink, [1,.75,1], dancer); belt.rotation.x = Math.PI / 2;
  const neck = mesh(cylinder, skin, [.075,.15,.075], dancer);
  const head = new THREE.Group(); dancer.add(head);
  const faceGeometry=new THREE.SphereGeometry(1,32,24);
  const vertices=faceGeometry.attributes.position;
  for(let i=0;i<vertices.count;i++){const y=vertices.getY(i);if(y<0)vertices.setX(i,vertices.getX(i)*(1+y*.2));}
  faceGeometry.computeVertexNormals();
  mesh(faceGeometry,skin,[.185,.255,.16],head);
  const cap = mesh(sphere, hair, [.195,.14,.17], head); cap.position.set(0,.17,-.035);
  const fringe = mesh(sphere, hair, [.18,.065,.045], head); fringe.position.set(0,.17,.12); fringe.rotation.z = -.17;
  const pony = mesh(sphere, hair, [.12,.3,.11], head); pony.position.set(.2,.04,-.15); pony.rotation.z = .35;
  const tie = mesh(sphere, pink, [.08,.065,.07], head); tie.position.set(.18,.22,-.13);
  const leftPony=mesh(sphere,hair,[.12,.3,.11],head);leftPony.position.set(-.23,.02,-.13);leftPony.rotation.z=-.3;
  const leftTie=mesh(sphere,pink,[.065,.055,.06],head);leftTie.position.set(-.2,.19,-.12);
  const backHair=mesh(sphere,hair,[.225,.4,.15],head);backHair.position.set(0,-.15,-.13);
  const eyeMat=mat('#30273f'),eyeWhite=mat('#fff9f3'),blushMat=mat('#f2a4d5'),lipMat=mat('#d9789e'),shadowMat=mat('#aa8cc9');
  for(const material of [blushMat,lipMat,shadowMat])material.transparent=true;
  const eyes=[],cheeks=[],shadows=[],brows=[],lashMat=mat('#251c29');
  const almond=new THREE.Shape();almond.moveTo(-.043,0);almond.quadraticCurveTo(-.02,.027,0,.024);almond.quadraticCurveTo(.025,.027,.043,.004);almond.quadraticCurveTo(.022,-.019,0,-.018);almond.quadraticCurveTo(-.025,-.018,-.043,0);
  const almondGeometry=new THREE.ShapeGeometry(almond);
  for(const x of [-.075,.075]){
    const eye=new THREE.Group();head.add(eye);eye.position.set(x,.03,.151);eye.rotation.z=x<0?-.09:.09;eyes.push(eye);
    mesh(almondGeometry,eyeWhite,[1,1,1],eye);
    const iris=mesh(sphere,eyeMat,[.017,.022,.005],eye);iris.position.z=.006;
    const pupil=mesh(sphere,lashMat,[.008,.015,.003],eye);pupil.position.z=.011;
    const gleam=mesh(sphere,eyeWhite,[.004,.006,.003],eye);gleam.position.set(-.005,.008,.016);
    const eyeliner=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.043,0,.004),new THREE.Vector3(0,.046,.004),new THREE.Vector3(.043,.004,.004));
    mesh(new THREE.TubeGeometry(eyeliner,20,.0025,6,false),lashMat,[1,1,1],eye);
    for(let i=0;i<3;i++){const side=x<0?-1:1,curve=new THREE.LineCurve3(new THREE.Vector3(side*(.028+i*.005),.018-i*.003,.004),new THREE.Vector3(side*(.04+i*.007),.037-i*.003,.004));mesh(new THREE.TubeGeometry(curve,1,.0018,5,false),lashMat,[1,1,1],eye);}
    const cheek=mesh(sphere,blushMat,[.035,.014,.005],head);cheek.position.set(x*1.3,-.043,.142);cheeks.push(cheek);
    const shadow=mesh(sphere,shadowMat,[.045,.015,.005],head);shadow.position.set(x,.061,.145);shadows.push(shadow);
    const browCurve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.034,0,0),new THREE.Vector3(0,.015,0),new THREE.Vector3(.034,.003,0));
    const brow=mesh(new THREE.TubeGeometry(browCurve,16,.0038,6,false),hair,[1,1,1],head);brow.position.set(x,.086,.14);brows.push(brow);
  }
  const nose=mesh(sphere,skin,[.012,.022,.013],head);nose.position.set(0,-.003,.166);
  const lips=new THREE.Group();head.add(lips);lips.position.set(0,-.077,.15);
  const lowerLip=mesh(sphere,lipMat,[.034,.009,.005],lips);lowerLip.position.y=-.006;
  for(const side of [-1,1]){const upper=mesh(sphere,lipMat,[.018,.008,.005],lips);upper.position.set(side*.013,.003,.001);upper.rotation.z=side*.15;}
  const smileCurve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.031,0,.006),new THREE.Vector3(0,-.009,.008),new THREE.Vector3(.031,0,.006));
  const smile=mesh(new THREE.TubeGeometry(smileCurve,20,.0015,6,false),lashMat,[1,1,1],lips);
  const accessories={};
  const gold=mat('#f6d46b'),black=mat('#191824');
  for(const name of ['headphones','crown','glasses']){accessories[name]=new THREE.Group();head.add(accessories[name]);accessories[name].visible=false;}
  const band=mesh(new THREE.TorusGeometry(.24,.025,8,32,Math.PI),pink,[1,1,1],accessories.headphones);band.position.set(0,.06,0);
  for(const x of [-.22,.22]){const cup=mesh(sphere,pink,[.065,.095,.07],accessories.headphones);cup.position.set(x,.03,0);}
  const crownBase=mesh(new THREE.CylinderGeometry(.16,.18,.07,24),gold,[1,1,1],accessories.crown);crownBase.position.y=.32;
  for(const x of [-.12,0,.12]){const point=mesh(new THREE.ConeGeometry(.045,.15,4),gold,[1,1,1],accessories.crown);point.position.set(x,.41,.035);}
  for(const x of [-.08,.08]){const frame=mesh(new THREE.TorusGeometry(.058,.012,8,24),black,[1,.85,1],accessories.glasses);frame.position.set(x,.015,.194);}
  const bridge=mesh(new THREE.BoxGeometry(.05,.013,.012),black,[1,1,1],accessories.glasses);bridge.position.set(0,.015,.204);
  const logo = mesh(new THREE.OctahedronGeometry(.075), white, [1,1,.3], dancer);
  const zipper=mesh(new THREE.BoxGeometry(.018,.68,.014),white,[1,1,1],dancer);
  const shorts=[0,1].map(()=>mesh(cylinder,dark,[.13,.3,.12],dancer));
  const shoes = [27,28].map(() => mesh(new THREE.BoxGeometry(.23,.14,.36), white, [1,1,1], dancer));
  const bootShafts=[0,1].map(()=>mesh(new THREE.CylinderGeometry(.105,.12,.3,18),white,[1,1,1],dancer));
  const soles=[0,1].map(()=>mesh(new THREE.BoxGeometry(.24,.065,.37),pink,[1,1,1],dancer));
  const platform = mesh(new THREE.CylinderGeometry(1.55,1.65,.09,80), mat('#343047'), [1,1,1]); platform.position.y = -.05; platform.receiveShadow = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.53,.014,8,100), new THREE.MeshBasicMaterial({color:'#b9a2ff'})); ring.rotation.x = Math.PI/2; ring.position.y=.003; scene.add(ring);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200,200), mat('#17141f')); floor.rotation.x=-Math.PI/2; floor.position.y=-.1; floor.receiveShadow=true; scene.add(floor);
  const grid = new THREE.GridHelper(16, 20, '#423654', '#272031'); grid.position.y=-.095; scene.add(grid);
  const stars = new THREE.Group(); scene.add(stars);
  for (let i=0;i<35;i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(.012 + (i%3)*.008), new THREE.MeshBasicMaterial({color: i%2 ? '#b7a3ef' : '#f1daff'}));
    s.position.set(Math.sin(i*12.1)*3.3, .6 + ((i*17)%31)/9, -1-Math.abs(Math.cos(i*2))*2); stars.add(s);
  }
  const axis = new THREE.Vector3(0,1,0);
  let lastPose=null,lastTime=0;
  function update(pose, time) {
    lastPose=pose;lastTime=time;
    for (const [ids, limb] of limbs) {
      const [a,b] = ids.split('-').map(Number);
      const start = new THREE.Vector3(...pose[a]), end = new THREE.Vector3(...pose[b]);
      limb.position.copy(start).add(end).multiplyScalar(.5);
      const direction = end.sub(start);
      limb.scale.y = direction.length(); limb.quaternion.setFromUnitVectors(axis, direction.normalize());
    }
    for (const [id,joint] of Object.entries(joints)) joint.position.set(...pose[id]);
    const hipCenter=new THREE.Vector3(...pose[23]).add(new THREE.Vector3(...pose[24])).multiplyScalar(.5);
    const chestCenter=new THREE.Vector3(...pose[11]).add(new THREE.Vector3(...pose[12])).multiplyScalar(.5);
    const lean=-Math.atan2(chestCenter.x-hipCenter.x,chestCenter.y-hipCenter.y);
    const yaw=-Math.atan2(pose[12][2]-pose[11][2],pose[12][0]-pose[11][0]);
    torso.position.copy(hipCenter).lerp(chestCenter,appearance.topStyle==='crop'?.65:.52);torso.rotation.set(0,yaw,lean);
    waist.position.copy(hipCenter).lerp(chestCenter,.22);waist.rotation.z=lean*.6;
    hips.position.copy(hipCenter);hips.rotation.z=-lean*.25;
    belt.position.copy(hipCenter).lerp(chestCenter,.15);
    neck.position.copy(chestCenter).add(new THREE.Vector3(0,.055,0));neck.rotation.z=lean;
    head.position.set(...pose.head);head.rotation.z=lean*.45;
    logo.position.copy(torso.position).add(new THREE.Vector3(0,0,.2).applyQuaternion(torso.quaternion));logo.rotation.set(0,yaw,lean);
    zipper.position.copy(torso.position).add(new THREE.Vector3(0,0,.205).applyQuaternion(torso.quaternion));zipper.rotation.copy(torso.rotation);
    shorts.forEach((s,i)=>{const a=new THREE.Vector3(...pose[i?24:23]),b=new THREE.Vector3(...pose[i?26:25]);s.position.copy(a).lerp(b,.35);const delta=b.sub(a);s.scale.y=delta.length()*.7;s.quaternion.setFromUnitVectors(axis,delta.normalize());});
    shoes.forEach((s,i) => {
      const p=pose[i===0?27:28],platformShoe=appearance.shoeStyle==='platform';
      s.position.set(p[0],p[1]-.015+(platformShoe?.04:0),p[2]+.07);s.rotation.y=i===0?-.12:.12;
      bootShafts[i].position.set(p[0],p[1]+.12,p[2]);
      soles[i].position.set(p[0],p[1]-.052,p[2]+.07);soles[i].rotation.y=s.rotation.y;
    });
    if(view==='face'){camera.position.set(pose.head[0],pose.head[1]+.025,pose.head[2]+1.65);camera.lookAt(pose.head[0],pose.head[1]+.015,pose.head[2]);}
    stars.rotation.y=Math.sin(time*.15)*.03;
    renderer.render(scene,camera);
  }
  const observer = new ResizeObserver(() => {
    const {width,height} = container.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width,height); camera.aspect=width/height;
    if(view==='body'){camera.position.set(0,1.75,camera.aspect<.85?8.5:6.7);camera.lookAt(0,1.35,0);}
    camera.updateProjectionMatrix();
    // Resizing clears WebGL's drawing buffer. The avatar editor renders on
    // changes rather than every frame, so redraw its last pose immediately.
    if(lastPose)update(lastPose,lastTime);
  }); observer.observe(container);
  function setAvatar(value){
    const avatar=normalizeAvatar(value);appearance=avatar;
    for(const [material,key] of [[lilac,'top'],[dark,'pants'],[skin,'skin'],[hair,'hair'],[white,'shoes'],[pink,'accent']])material.color.set(avatar[key]);
    // Keep eyes and smile readable when the trousers change color.
    head.traverse(object=>{if(object.isMesh&&object.material===dark)object.material=black;});
    pony.visible=['pony','bun','twin'].includes(avatar.hairstyle);tie.visible=pony.visible;
    pony.scale.set(.12,avatar.hairstyle==='bun'?.12:.3,.11);
    pony.position.set(avatar.hairstyle==='bun'?.12:.2,avatar.hairstyle==='bun'?.29:.04,-.15);
    tie.position.set(avatar.hairstyle==='bun'?.12:.18,.22,-.13);
    leftPony.visible=leftTie.visible=avatar.hairstyle==='twin';
    backHair.visible=['long','bob'].includes(avatar.hairstyle);backHair.scale.y=avatar.hairstyle==='bob'?.27:.45;backHair.position.y=avatar.hairstyle==='bob'?-.04:-.2;
    fringe.visible=avatar.bangs!=='none';fringe.rotation.z=avatar.bangs==='straight'?0:-.17;
    head.scale.x=avatar.faceWidth;eyeMat.color.set(avatar.eyeColor);lipMat.color.set(avatar.lipColor);blushMat.color.set(avatar.blushColor);shadowMat.color.set(avatar.shadowColor);
    blushMat.opacity=avatar.blush;lipMat.opacity=avatar.lip;shadowMat.opacity=avatar.eyeShadow*.8;
    eyes.forEach((eye,i)=>{eye.position.x=(i===0?-.075:.075)*avatar.eyeSpacing;eye.scale.setScalar(avatar.eyeSize);shadows[i].position.x=brows[i].position.x=eye.position.x;});
    nose.scale.set(.012*avatar.noseSize,.022*avatar.noseSize,.013*avatar.noseSize);lips.scale.x=avatar.mouthWidth;
    accessories.glasses.scale.x=avatar.eyeSpacing;
    torso.geometry=topGeometry[avatar.topStyle];zipper.visible=avatar.topStyle==='jacket';logo.visible=!zipper.visible;
    for(const [ids,limb] of limbs){
      const [a]=ids.split('-').map(Number);
      if(a>=23){limb.material=avatar.pantsStyle==='shorts'?skin:dark;limb.scale.x=avatar.pantsStyle==='wide'?.145:.105;limb.scale.z=avatar.pantsStyle==='wide'?.13:.105;}
      else if(a===13||a===14)limb.material=avatar.topStyle==='jacket'?lilac:skin;
    }
    for(const id of [25,26])joints[id].material=avatar.pantsStyle==='shorts'?skin:dark;
    shorts.forEach(s=>s.visible=avatar.pantsStyle==='shorts');bootShafts.forEach(s=>s.visible=avatar.shoeStyle==='boots');soles.forEach(s=>s.visible=avatar.shoeStyle==='platform');shoes.forEach(s=>s.scale.y=avatar.shoeStyle==='platform'?1.6:1);
    for(const [name,group] of Object.entries(accessories))group.visible=avatar.accessory===name;
    if(lastPose)update(lastPose,lastTime);
  }
  function setView(next){view=next==='face'?'face':'body';if(view==='body'){camera.position.set(0,1.75,camera.aspect<.85?8.5:6.7);camera.lookAt(0,1.35,0);}if(lastPose)update(lastPose,lastTime);}
  return { update,setAvatar,setView };
}
