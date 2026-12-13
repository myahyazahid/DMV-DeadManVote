import { useMemo, useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { LocationDef } from "./places/kit";
import type { LocationId } from "./store";
import type { period } from "./Daylight";
import { random } from "./toon/geo";

// Bayangan kontak murah di bawah bangunan, batang pohon, dan properti kota.
function Contacts({ def }: { def: LocationDef }) {
  const mesh = useRef<T.InstancedMesh>(null);
  const items = useMemo(
    () =>
      def.colliders.filter(
        (c) =>
          Math.max(Math.abs(c.x), Math.abs(c.z)) < 34 &&
          Math.min(c.w, c.d) > 0.3 &&
          Math.max(c.w, c.d) < 10 &&
          !def.water?.(c.x, c.z),
      ),
    [def],
  );
  useLayoutEffect(() => {
    const o = new T.Object3D();
    o.rotation.x = -Math.PI / 2;
    items.forEach((c, i) => {
      o.position.set(c.x, def.land.at(c.x, c.z) + 0.045, c.z);
      o.scale.set(c.w + 0.95, c.d + 0.95, 1);
      o.updateMatrix();
      mesh.current!.setMatrixAt(i, o.matrix);
    });
    mesh.current!.instanceMatrix.needsUpdate = true;
    mesh.current!.computeBoundingSphere();
  }, [def, items]);
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, items.length]}>
      <planeGeometry />
      <shaderMaterial
        transparent
        depthWrite={false}
        vertexShader="varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}"
        fragmentShader="varying vec2 v; void main(){vec2 q=abs(v-.5)*2.;float r=length(q*q);gl_FragColor=vec4(.12,.055,.04,.32*(1.-smoothstep(.25,1.,r)));}"
      />
    </instancedMesh>
  );
}

type Kind = "dust" | "leaf" | "smoke" | "wing" | "spark" | "ripple";
const colors = { dust: "#ffdfaf", leaf: "#ddb34c", smoke: "#f6eee7", wing: "#ffad54", spark: "#fff697", ripple: "#fff6d9" };
function Drift({ kind, n, center: [x, y, z] }: { kind: Kind; n: number; center: [number, number, number] }) {
  const ref = useRef<T.InstancedMesh>(null);
  const items = useMemo(() => {
    const r = random(781);
    return Array.from({ length: n }, () => [r(), r(), r()]);
  }, [n]);
  const obj = useMemo(() => new T.Object3D(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime,
      { sin, cos, PI } = Math;
    items.forEach(([a, b, c], i) => {
      const w = t + 35 * a,
        u = (a + t * (0.13 + b * 0.08)) % 1,
        f = sin(u * PI);
      obj.rotation.set(0, 0, 0);
      switch (kind) {
        case "dust":
          obj.position.set(x + u * 30 - 15, y + b * 0.75 + 0.12 * sin(w), z + c * 2 - 1);
          obj.scale.set(0.19 * f, 0.065 * f, 0.13 * f);
          break;
        case "smoke":
          obj.position.set(x + u * u * 1.7 + 0.16 * sin(w * 2), y + u * 3, z + c * 0.28);
          obj.scale.setScalar((0.12 + u * 0.48) * Math.min(1, 5 * (1 - u)));
          break;
        case "leaf":
          obj.position.set(x + b * 2 - 1 + sin(w * 2) + u, y * (1 - u), z + c * 2 - 1);
          obj.scale.set(0.115 * f, 0.024 * f, 0.056 * f);
          obj.rotation.set(w, w * 2, w * 0.8);
          break;
        case "spark":
          obj.position.set(x + sin(w) * 2 + b * 16 - 8, y + sin(w * 1.5) * 0.4 + c, z + cos(w) + c * 8 - 4);
          obj.scale.setScalar(0.023 + 0.018 * sin(w * 3));
          break;
        case "wing": {
          const side = i % 2 ? 1 : -1,
            phase = t + Math.floor(i / 2) * 2.4;
          obj.position.set(x + sin(phase) * 2 + side * 0.05, y + 0.28 * sin(phase * 3), z + cos(phase * 0.7) * 1.5);
          obj.rotation.z = side * (0.6 + 0.6 * sin(phase * 16));
          obj.scale.set(0.075, 0.017, 0.055);
          break;
        }
        case "ripple":
          obj.position.set(x + (b - 0.5) * 4 + 0.13 * sin(w), y, z + (c - 0.5) * 4 + 0.18 * cos(w));
          obj.scale.set(0.32 * f, 0.009, 0.034 * f);
          break;
      }
      obj.updateMatrix();
      ref.current!.setMatrixAt(i, obj.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 1]} />
      {kind === "leaf" || kind === "wing" ? (
        <meshStandardMaterial color={colors[kind]} />
      ) : (
        <meshBasicMaterial
          color={colors[kind]}
          transparent
          depthWrite={false}
          opacity={kind === "spark" ? 1 : kind === "dust" ? 0.18 : 0.38}
        />
      )}
    </instancedMesh>
  );
}

function Cloth({ flag = false }: { flag?: boolean }) {
  const ref = useRef<T.Group>(null);
  useFrame(({ clock }) =>
    ref.current!.children.forEach((o, i) => {
      const wave = Math.sin(clock.elapsedTime * 3 + i);
      if (flag) o.rotation.y = 0.18 * wave;
      else o.rotation.x = 0.22 + 0.19 * wave;
    }),
  );
  return (
    <group position={flag ? [3.6, 0, -7] : [-24, 0, 12]}>
      {(flag ? [0] : [0, 4]).map((x) => (
        <mesh key={x} position={[x, flag ? 2.7 : 1.1, 0]}>
          <cylinderGeometry args={[0.04, 0.06, flag ? 5.4 : 2.2, 6]} />
          <meshStandardMaterial color="#805132" />
        </mesh>
      ))}
      {!flag && (
        <mesh position={[2, 2, 0]}>
          <boxGeometry args={[4, 0.022, 0.022]} />
          <meshStandardMaterial color="#644131" />
        </mesh>
      )}
      <group ref={ref}>
        {(flag ? ["#bc463a"] : ["#f7e1b2", "#81bcb1", "#dd6554"]).map((color, i) => (
          <group key={color} position={flag ? [0, 5.3, 0] : [0.72 + i * 1.22, 2, 0]}>
            <mesh position={flag ? [0.75, -0.39, 0] : [0, -0.49, 0]}>
              <boxGeometry args={flag ? [1.5, 0.78, 0.03] : [0.84, 0.98, 0.03]} />
              <meshStandardMaterial color={color} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// Gabungkan pancaran dua lampu supaya tidak ada satu tersangka yang disorot.
const posts = { valley: [7, -3.4], mine: [0, 3.6], dusty: [0, -1.6], pier: [0, 0.7] };
export function Atmosphere({
  at,
  def,
  time,
  lite,
}: {
  at: LocationId;
  def: LocationDef;
  time: ReturnType<typeof period>;
  lite: boolean;
}) {
  const dark = time === "night",
    [x, z] = posts[at],
    valley = at === "valley",
    town = at === "dusty";
  const [cx, cy, cz] = valley ? [-22, 5, 10] : [9.6, 5.1, -6];
  return (
    <>
      {!lite && <Contacts def={def} />}
      {!lite && (
        <pointLight position={[x, 3.6, z]} color="#ffbc73" intensity={dark ? 12 : time === "sunset" ? 5 : 0} distance={8} />
      )}
      {(town || valley) && (
        <>
          <mesh position={[cx, cy - 1, cz]}>
            <boxGeometry args={[0.56, 2, 0.56]} />
            <meshStandardMaterial color="#97503c" />
          </mesh>
          <Drift kind="smoke" n={7} center={[cx, cy, cz]} />
          <Cloth flag={town} />
        </>
      )}
      {(town || at === "mine") && <Drift kind="dust" n={lite ? 14 : 42} center={[0, 0.16, town ? -1.5 : 4]} />}
      {valley && (
        <>
          <Drift kind="leaf" n={10} center={[-7.5, 3, 9]} />
          {dark ? <Drift kind="spark" n={36} center={[2, 1, 5]} /> : <Drift kind="wing" n={8} center={[-13, 1, 6]} />}
          <Drift kind="ripple" n={18} center={[21, 0.079, 4.5]} />
          {!dark &&
            !lite &&
            [-13, -7.5, 12.5].map((v, i) => (
              <mesh key={v} position={[v - 0.95, 1.85, [6, 9, 6.5][i] + 0.8]} rotation={[-0.55, 0, -0.65]}>
                <cylinderGeometry args={[0.11, 0.59, 4.8, 12, 1, true]} />
                <meshBasicMaterial color="#fff1b0" blending={T.AdditiveBlending} transparent depthWrite={false} opacity={0.059} />
              </mesh>
            ))}
        </>
      )}
      {at === "pier" && <Drift kind="ripple" n={24} center={[5, -0.18, 7]} />}
    </>
  );
}
