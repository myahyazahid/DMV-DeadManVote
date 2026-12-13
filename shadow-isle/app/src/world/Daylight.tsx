import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as T from "three";
import {useLightMode,presets,chooseQuality} from "./quality";
import { Phase, type CaseState } from "../game/types";
import type { SetDef } from "../cutscene/sets";
import { playerPos, type LocationId } from "./store";
import type { LocationDef } from "./places/kit";
import { random } from "./toon/geo";
import { cloud } from "./toon/props";
import { windTime, pane, lamp, gustStrength } from "./toon/breeze";

const glassDay = new T.Color("#c1dce0"),
  glassNight = new T.Color("#ffb955");
const lampDay = new T.Color("#d4c69f"),
  lampNight = new T.Color("#fff0a5");

export {useLightMode};
export function LightSwitch(){
 const quality=useLightMode(s=>s.quality);
 return <div className="quality" role="group" aria-label="Graphics quality">
 {presets.map(q=><button key={q} className={q===quality?"":"ghost"} aria-pressed={quality===q} onClick={()=>chooseQuality(q)}>{q}</button>)}
 </div>
}

export function period(cs: CaseState | null) {
  switch (cs?.phase) {
    case Phase.Digging:
      return cs.duelRound ? "sunset" : "day";
    case Phase.Nights:
      return cs.nightsDone ? "night" : "sunset";
    case Phase.Finale:
      return "morning";
    case Phase.Voted:
    case Phase.Revealed:
      return "sunset";
    default:
      return "morning";
  }
}
type Time = ReturnType<typeof period>;
type Lighting = Pick<SetDef, "sky" | "fog" | "sun" | "sunPower" | "ambient">;
export function palette(at: LocationId, d: LocationDef, time: Time, night: number): Lighting {
  const tint = { dusty: "#ffd09a", mine: "#ffb477", valley: "#ffe9af", pier: "#ffdbbd" }[at];
  const mix = (a: string, b: string, k: number) => "#" + new T.Color(a).lerp(new T.Color(b), k).getHexString();
  if (time === "night")
    return {
      sky: ["#101b42", ["#585380", "#425681", "#674d77"][night - 1] ?? "#505580"],
      fog: [23, 110],
      sun: "#a4bfff",
      sunPower: 0.82,
      ambient: 0.36,
    };
  if (time === "sunset")
    return {
      sky: [mix(d.sky[0], "#805697", 0.72), mix(tint, "#ff8756", 0.55)],
      fog: d.fog,
      sun: "#ffb779",
      sunPower: 2.4,
      ambient: 0.62,
    };
  if (time === "morning")
    return { sky: [d.sky[0], mix(d.sky[1], tint, 0.62)], fog: d.fog, sun: mix(tint, d.sun, 0.4), sunPower: 2.2, ambient: 0.55 };
  return { sky: d.sky, fog: d.fog, sun: d.sun, sunPower: 2.3, ambient: 0.48 };
}

// Satu gradasi langit, termasuk cakram matahari/bulan dan pijar di sekitarnya.
const skyShader = {
  vertexShader: `varying vec3 ray;
  void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 ray;
  uniform vec3 topSky, horizon, source;
  uniform float disc, dark, dusk;
  void main(){
    vec3 dir=normalize(ray);
    float d=distance(dir,normalize(source));
    vec3 c=mix(horizon,topSky,smoothstep(.01, mix(.64,.31,dusk),dir.y));
    vec3 light=mix(vec3(1.,.92,.62),vec3(.8,.9,1.),dark);
    c=mix(c,light,disc*(1.-smoothstep(.047,.05,d)));
    c+=light*disc*(.3-.22*dark)*exp(-8.*d);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`,
};

export function Daylight({ env, time, film, lite }: { env: Lighting; time: Time; film: boolean; lite: boolean }) {
  const light = useRef<T.DirectionalLight>(null);
  const fill = useRef<T.HemisphereLight>(null);
  const sky = useRef<T.Group>(null);
  const stars = useRef<T.PointsMaterial>(null);
  const clouds = useRef<T.Group>(null);
  const night = time === "night";
  const target = useMemo(
    () => ({
      top: new T.Color(env.sky[0]),
      bottom: new T.Color(env.sky[1]),
      sun: new T.Color(env.sun),
      dir: film && time === "sunset" ? new T.Vector3(8, 5, -26) : film ? new T.Vector3(12, 18, 8) : new T.Vector3(18, time === "sunset" ? 8 : time === "morning" ? 14 : 23, -14),
      bounce: new T.Color(night ? "#868ac8" : "#fff4e0"),
      ground: new T.Color(night ? "#574974" : "#c99a6a"),
    }),
    [env, time, film, night],
  );
  const state = useMemo(
    () => ({
      at: new T.Vector3(),
      right: new T.Vector3(),
      up: new T.Vector3(),
      u: {
        topSky: { value: target.top.clone() },
        horizon: { value: target.bottom.clone() },
        source: { value: target.dir.clone() },
        dark: { value: +night },
        disc: { value: +!film },
        dusk: { value: 0 },
      },
    }),
    [],
  );
  const { u, at, right, up } = state;
  const [bank, points] = useMemo(() => {
    const g = new T.Group(),
      rand = random(214),
      p = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      cloud(
        g,
        [Math.sin(a) * (52 + (i % 3) * 9), 17 + (i % 4) * 5, Math.cos(a) * (52 + (i % 3) * 9)],
        2.2 + (i % 3) * 0.7,
        i + 2,
      );
    }
    for (let i = 0; i < 600; i++) {
      const a = rand() * Math.PI * 2,
        y = 0.08 + rand() * 0.91,
        r = Math.sqrt(1 - y * y);
      p.push(205 * r * Math.sin(a), 205 * y, 205 * r * Math.cos(a));
    }
    return [g, new Float32Array(p)] as const;
  }, []);
  const quality=useLightMode(s=>s.quality);
  const size = lite ? 512 : quality==="Medium"?1024:2048;
  const previous = useRef<boolean | null>(null);
  useFrame(({ camera, scene, clock }, dt) => {
    windTime.value = clock.elapsedTime;
    gustStrength.value = Math.max(0, Math.sin(clock.elapsedTime * .33)) ** 4;
    const l = light.current!,
      h = fill.current!;
    const k = film || previous.current !== film ? 1 : 1 - Math.exp(-dt * 1.65);
    previous.current = film;
    u.topSky.value.lerp(target.top, k);
    u.horizon.value.lerp(target.bottom, k);
    u.source.value.lerp(target.dir, k);
    u.dark.value += (+night - u.dark.value) * k;
    u.dusk.value = +(film && time === "sunset");
    u.disc.value = +!film;
    const on = time === "sunset" ? 0.65 : u.dark.value;
    pane.color.copy(glassDay).lerp(glassNight, on);
    lamp.color.copy(lampDay).lerp(lampNight, on);
    scene.fog?.color.copy(u.horizon.value);
    scene.environmentIntensity += ((night ? 0.16 : 0.5) - scene.environmentIntensity) * k;
    h.color.lerp(target.bounce, k);
    h.groundColor.lerp(target.ground, k);
    h.intensity += (env.ambient - h.intensity) * k;
    l.color.lerp(target.sun, k);
    l.intensity += (env.sunPower - l.intensity) * k;
    sky.current!.position.copy(camera.position);
    clouds.current!.rotation.y += dt * 0.004;
    clouds.current!.visible = u.dark.value < 0.55;
    stars.current!.opacity = film ? 0 : u.dark.value;
    // Geser pusat bayangan dalam kelipatan satu texel agar stabil saat kamera bergerak.
    const dir = u.source.value,
      step = 44 / size;
    right.set(0, 1, 0).cross(dir).normalize();
    up.crossVectors(dir, right).normalize();
    if (film) at.set(0, 0, 0);
    else at.set(playerPos.x, playerPos.y, playerPos.z);
    for (const axis of [right, up]) {
      const a = at.dot(axis);
      at.addScaledVector(axis, Math.round(a / step) * step - a);
    }
    l.target.position.copy(at);
    l.target.updateMatrixWorld();
    l.position.copy(at).add(dir);
  });
  return (
    <>
      <group ref={sky}>
        <mesh renderOrder={-2}>
          <sphereGeometry args={[264, 32, 20]} />
          <shaderMaterial {...skyShader} uniforms={u} side={T.BackSide} depthWrite={false} toneMapped={false} />
        </mesh>
        <points>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[points, 3]} />
          </bufferGeometry>
          <pointsMaterial ref={stars} size={1.55} sizeAttenuation={false} fog={false} transparent depthWrite={false} />
        </points>
        <group ref={clouds} scale={2.2}>
          <primitive object={bank} dispose={null} />
        </group>
      </group>
      <hemisphereLight ref={fill} />
      <directionalLight
        key={size}
        ref={light}
        castShadow={!lite}
        shadow-normalBias={lite ? 0.065 : 0.04}
        shadow-bias={-0.0004}
        shadow-radius={lite ? 2.5 : 5}
        shadow-mapSize={[size, size]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
      />
    </>
  );
}
