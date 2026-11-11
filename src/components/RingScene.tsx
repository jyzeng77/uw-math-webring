import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { CatmullRomCurve3, Vector3 } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { type Member, statusColors } from '../lib/members';

function Controls({ view }: {view: number}) {
  const {camera, gl, invalidate} = useThree();
  const controls = useRef<OrbitControls | null>(null);
  useEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement);
    orbit.enablePan = false; orbit.minDistance = 5; orbit.maxDistance = 17;
    const onChange = () => invalidate();
    orbit.addEventListener('change', onChange);
    controls.current = orbit;
    return () => { orbit.removeEventListener('change', onChange); orbit.dispose(); };
  }, [camera, gl, invalidate]);
  useEffect(() => { camera.position.set(7, 6, 9); camera.lookAt(0, 0, 0); controls.current?.update(); invalidate(); }, [view,camera,invalidate]);
  return null;
}
function Geometry({members,selected,onSelect}:{members:Member[];selected:string;onSelect:(id:string)=>void}) {
  const {points,curve} = useMemo(() => {
    // Visual placement is independent of the registry's explicit navigation order.
    const visual = [...members].sort((a,b)=>a.status.localeCompare(b.status) || a.id.localeCompare(b.id));
    const points = visual.map((member,index) => {
      const angle = index / Math.max(visual.length,1) * Math.PI * 2;
      const elevation = {undergraduate:-1.15,graduate:0.25,alumni:1.5}[member.status];
      return {member, position:new Vector3(3.3*Math.cos(angle),elevation + 0.2*Math.sin(angle*2),3.3*Math.sin(angle))};
    });
    const curve = points.length >= 3 ? new CatmullRomCurve3(points.map(p=>p.position),true,'centripetal') : null;
    return {points,curve};
  },[members]);
  return <>
    <ambientLight intensity={1.8}/><directionalLight position={[5,8,5]} intensity={3}/>
    <gridHelper args={[12,24,'#c8c5bd','#e3e0d8']} position={[0,-0.02,0]}/>
    {curve && <mesh><tubeGeometry args={[curve,180,0.035,8,true]}/><meshStandardMaterial color="#7b8276" roughness={0.7}/></mesh>}
    {points.map(({member,position})=><group key={member.id} position={position}>
      <mesh onClick={event=>{event.stopPropagation();onSelect(member.id);}} onPointerOver={()=>{document.body.style.cursor='pointer';}} onPointerOut={()=>{document.body.style.cursor='';}}>
        <sphereGeometry args={[selected===member.id ? 0.28 : 0.19,24,16]}/><meshStandardMaterial color={statusColors[member.status]} roughness={0.35} metalness={0.12}/>
      </mesh>
      {selected===member.id && <mesh rotation={[Math.PI/2,0,0]}><torusGeometry args={[0.43,0.025,8,40]}/><meshBasicMaterial color="#293a31"/></mesh>}
    </group>)}
  </>;
}
export default function RingScene(props:{members:Member[];selected:string;onSelect:(id:string)=>void;view:number}) {
  return <Canvas frameloop="demand" dpr={[1,1.5]} camera={{position:[7,6,9],fov:43}} gl={{antialias:true,alpha:true}} fallback={<p>3D is unavailable. Use the member directory below.</p>} aria-label="Interactive 3D member ring. Drag to rotate; scroll to zoom. Use the adjacent member selector for keyboard access.">
    <Controls view={props.view}/><Geometry {...props}/>
  </Canvas>;
}
