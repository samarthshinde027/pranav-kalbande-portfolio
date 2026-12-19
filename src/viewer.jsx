import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RotateCcw,ZoomIn,ZoomOut,ArrowLeft,ArrowRight} from 'lucide-react';
export default function Viewer({mode='model'}){
 const mount=useRef(null),actions=useRef({}),explosion=useRef(0),[spread,setSpread]=useState(0),[error,setError]=useState('');
 useEffect(()=>{
  const el=mount.current;let renderer,frame,observer,controls;
  const scene=new THREE.Scene();scene.background=new THREE.Color(mode==='model'?0x25292b:0xcbb99f);
  const camera=new THREE.PerspectiveCamera(50,1,.1,100);
  const materials=[],geometries=[],parts=[];
  function box(x,y,z,w,h,d,color){const g=new THREE.BoxGeometry(w,h,d),m=new THREE.MeshStandardMaterial({color,roughness:.75});geometries.push(g);materials.push(m);const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);scene.add(mesh);parts.push({mesh,y});return mesh}
  const light=new THREE.HemisphereLight(0xffffff,0x544639,2.0);scene.add(light);const sun=new THREE.DirectionalLight(0xffe4bd,2.0);sun.position.set(7,10,6);scene.add(sun);
  if(mode==='model'){
   box(0,-.18,0,11,.35,10,0x626b58);box(0,.07,0,8,.2,6,0xbab0a0);
   box(-1.7,1.15,0,3.2,2.2,4.5,0xa79a82);box(1.9,1.15,0,3.7,2.2,4.5,0x665b4d);
   box(-1.2,3.05,-.25,4.2,1.7,4,0xd2c3ac);box(0,2.32,0,8.5,.25,5.3,0x393a37);box(-1.2,4.05,-.25,4.7,.3,4.5,0x363733);
   for(let i=0;i<4;i++){box(-2.8+i*.75,1.15,2.28,.62,1.55,.06,0x7eaeae);box(-2.9+i*.86,3.05,1.79,.72,1.25,.05,0x8ab3bf)}
   for(let i=0;i<3;i++)box(.6+i,1.15,2.28,.78,1.65,.06,0x88afbd);
   box(0,.01,3.5,4,.1,1.7,0x6698a4);box(4.4,.45,-2,.6,.9,.6,0x466046);
   camera.position.set(10,7,11);camera.lookAt(0,1.5,0);
  }else{
   box(0,-.13,0,10,.25,8,0xb1a28e);box(0,3.5,0,10,.12,8,0xe6dbc8);
   box(0,1.7,-4,10,3.5,.15,0xb7a58e);box(-5,1.7,0,.15,3.5,8,0xe5d8c2);box(5,1.7,0,.15,3.5,8,0xc7b4a0);box(0,1.7,4,10,3.5,.15,0xb6aa91);
   for(let i=0;i<4;i++)box(-3.5+i*2.1,1.7,-3.90,1.8,2.5,.07,0x82a7b3);
   box(-2,.42,-1.8,3,.8,1.3,0x837768);box(-2,.94,-2.35,3.2,.7,.32,0x7b7062);box(-3.5,.7,-1.8,.35,.7,1.5,0x82776b);
   box(-1.3,.35,.1,2,.15,1.25,0x594b3d);for(const x of [-2.1,-.5])for(const z of [-.4,.6])box(x,.18,z,.10,.35,.10,0x504637);
   box(2,.45,2,3.2,.9,.6,0x8c775e);box(2,1.8,3.89,3,1.3,.08,0x292a2b);box(3.7,1.2,-2.5,.55,2.4,.55,0x796447);
   camera.position.set(0,1.6,0);camera.lookAt(0,1.6,-1);
  }
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;el.appendChild(renderer.domElement)}catch{setError('3D rendering is unavailable on this device. Enable WebGL or view the illustrative render instead.');return}
  let yaw=0,pitch=0,down=false,lastX=0,lastY=0;
  function orient(){camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0)}
  const pointerDown=e=>{down=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)};
  const pointerMove=e=>{if(!down)return;yaw-=(e.clientX-lastX)*.005;pitch=Math.max(-1.4,Math.min(1.4,pitch-(e.clientY-lastY)*.005));lastX=e.clientX;lastY=e.clientY;orient()};
  const pointerUp=()=>{down=false};
  if(mode==='model'){controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,1.5,0);controls.enableDamping=true;controls.minDistance=4;controls.maxDistance=24;controls.saveState()}
  else{renderer.domElement.addEventListener('pointerdown',pointerDown);renderer.domElement.addEventListener('pointermove',pointerMove);renderer.domElement.addEventListener('pointerup',pointerUp);renderer.domElement.addEventListener('pointercancel',pointerUp)}
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(h,1);camera.updateProjectionMatrix()};observer=new ResizeObserver(resize);observer.observe(el);resize();
  actions.current={reset:()=>{if(controls)controls.reset();else{yaw=0;pitch=0;camera.fov=50;camera.updateProjectionMatrix();orient()}},left:()=>{if(controls){const v=camera.position.clone().sub(controls.target);v.applyAxisAngle(new THREE.Vector3(0,1,0),.35);camera.position.copy(controls.target).add(v);controls.update()}else{yaw+=Math.PI/6;orient()}},right:()=>{if(controls){const v=camera.position.clone().sub(controls.target);v.applyAxisAngle(new THREE.Vector3(0,1,0),-.35);camera.position.copy(controls.target).add(v);controls.update()}else{yaw-=Math.PI/6;orient()}},zoom:(direction)=>{if(controls){const v=camera.position.clone().sub(controls.target);const distance=THREE.MathUtils.clamp(v.length()*direction,4,24);camera.position.copy(controls.target).add(v.setLength(distance));controls.update()}else{camera.fov=THREE.MathUtils.clamp(camera.fov*direction,30,75);camera.updateProjectionMatrix()}}};
  function render(){frame=requestAnimationFrame(render);if(mode==='model')for(const p of parts){const layer=p.y>3.8?3:p.y>2.5?2:p.y>2?1:0;p.mesh.position.y=p.y+explosion.current*layer*1.1;}controls?.update();renderer.render(scene,camera)}render();
  return()=>{cancelAnimationFrame(frame);observer.disconnect();controls?.dispose();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();};
 },[mode]);
 return <div className="viewer-wrap"><div className="viewer-stage" ref={mount} aria-label={mode==='model'?'Interactive sample architectural massing model':'Interactive 360 degree sample room'}>{error&&<div className="viewer-error"><p>{error}</p><img src="/images/hero.webp" alt="Illustrative exterior"/></div>}</div><div className="viewer-toolbar"><button className="outline-pill" onClick={()=>actions.current.left?.()} aria-label="Rotate left"><ArrowLeft size={16}/></button><button className="outline-pill" onClick={()=>actions.current.right?.()} aria-label="Rotate right"><ArrowRight size={16}/></button><button className="outline-pill" onClick={()=>actions.current.zoom?.(.8)} aria-label="Zoom in"><ZoomIn size={16}/></button><button className="outline-pill" onClick={()=>actions.current.zoom?.(1.25)} aria-label="Zoom out"><ZoomOut size={16}/></button><button className="outline-pill" onClick={()=>{actions.current.reset?.();explosion.current=0;setSpread(0)}}><RotateCcw size={15}/> Reset</button></div>{mode==='model'&&<label className="exploded-control">Exploded view <input type="range" min="0" max="1" step=".05" value={spread} onChange={e=>{setSpread(+e.target.value);explosion.current=+e.target.value}} aria-label="Exploded model separation"/><small>{Math.round(spread*100)}%</small></label>}<p className="work-footnote">{mode==='model'?'Drag to orbit and scroll to zoom.':'Drag to look around an entire 360° procedural room.'} Illustrative demo, not Pranav’s actual design.</p></div>
}
