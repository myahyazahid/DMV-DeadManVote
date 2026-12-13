import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { InstancedMesh, Object3D, PointLight } from "three";
import { Flock, type FlockDef } from "../world/Critter";
import { useLightMode } from "../world/quality";
import { random } from "../world/toon/geo";
import type { backdrop } from "./mode";
import { preferences } from "./preferences";

type View = ReturnType<typeof backdrop>;

// Keep wings above the campaign banner and behind the ship's mast.
const gulls: FlockDef = { kind: "flyingGull", n: 5, x: -1, z: -4, y: 6.1, r: 7, speed: .32, call: "gull" };
const pair = { ...gulls, n: 2 };

// One draw call for each layer. Reuse the transform and seed positions across frames.
function Drifts({ view, water, count }: { view: View; water: boolean; count: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const transform = useMemo(() => new Object3D(), []);
  const seeds = useMemo(() => {
    const rand = random(421);
    return Array.from({length:count}, () => [rand(),rand(),rand(),rand()*Math.PI*2]);
  }, [count]);
  useFrame(({clock}) => {
    const t = clock.elapsedTime;
    for (let i=0; i<count; i++) {
      const [a,b,c,phase] = seeds[i];
      const wave = Math.sin(phase + t * (.7+c));
      if (water) {
        transform.position.set((i%5 ? 1 : -1) * (1.6+a*4) + .22*wave, -.263, 2+11*b);
        transform.rotation.x = -Math.PI/2;
        transform.scale.set((.1+.68*c)*(.58+.42*wave), .025+.046*b, 1);
      } else {
        const inside = view === "office";
        const x = inside ? a*7-4 : ((a*15+t*.34)%15)-8;
        transform.position.set(x+.21*wave, .28+4*b+.19*Math.sin(t*.55+phase), inside ? c*3-.6 : c*8+2);
        transform.scale.setScalar((inside ? .016 : .029)*(.65+.35*wave));
      }
      transform.updateMatrix();
      mesh.current!.setMatrixAt(i,transform.matrix);
    }
    mesh.current!.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[undefined,undefined,count]} frustumCulled={false}>
    {water ? <planeGeometry/> : <circleGeometry args={[.5,6]}/>}
    <meshBasicMaterial color={water ? "#ffdd90" : "#fff2bf"} transparent opacity={water ? .78 : .66}
      depthWrite={false} toneMapped={false}/>
  </instancedMesh>;
}

export function MenuWeather({ view }: { view: View }) {
  const quality = useLightMode(s => s.quality);
  const reduced = preferences(s => s.reduced);
  const lamp = useRef<PointLight>(null);
  const low = quality === "Low";
  const scale = low ? 1 : quality === "Medium" ? 2 : 3;
  useFrame(({clock}) => {
    const t = clock.elapsedTime;
    if (lamp.current) lamp.current.intensity = 7 + (reduced ? 0 : .36*Math.sin(t*3.3)+.18*Math.sin(t*7.2));
  });
  return <>
    {view !== "office" && <mesh position={[4.5, 7.05, -12]}>
      <planeGeometry args={[13,13]}/>
      <shaderMaterial transparent depthWrite={false} toneMapped={false}
        vertexShader={`varying vec2 v;
          void main() { v=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
        fragmentShader={`varying vec2 v;
          void main() {
            float r=length(v);
            float disk=1.-smoothstep(.116,.119,r);
            float halo=.66*exp(-8.*r)*(1.-smoothstep(.35,.5,r));
            gl_FragColor=vec4(mix(vec3(1.,.53,.12),vec3(1.,.94,.65),disk),min(1.,disk+halo));
            #include <colorspace_fragment>
          }`}/>
    </mesh>}
    <directionalLight position={[-5,6,8]} color="#ffdfc2" intensity={view === "office" ? 1.05 : .76}/>
    {view === "office" && <pointLight ref={lamp} position={[-1.45,1.78,1.45]} distance={6} color="#ffae52"/>}
    {!reduced && <>
      {view === "pier" && <>
        <Flock f={low ? pair : gulls}/>
        <Drifts view={view} count={24*scale} water/>
      </>}
      <Drifts view={view} count={16*scale} water={false}/>
    </>}
  </>;
}
