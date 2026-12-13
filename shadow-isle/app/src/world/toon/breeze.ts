import * as T from "three";

// Uniform bersama agar rumput instanced dan tajuk yang sudah di-bake tetap satu irama.
export const windTime = { value: 0 };
export const gustStrength = { value: 0 };
const materials = new Map<string, T.MeshStandardMaterial>();
export function breeze(color: string, grass = false) {
  const key = color + grass;
  let mat = materials.get(key);
  if (!mat) {
    mat = new T.MeshStandardMaterial({ color, roughness: 0.95 });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.windTime = windTime;
      shader.uniforms.gustStrength = gustStrength;
      shader.vertexShader =
        "uniform float windTime, gustStrength;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          float gust = sin(windTime*2.2 + instanceMatrix[3].x*.85 + instanceMatrix[3].z*.4);
          transformed.xz += vec2(instanceMatrix[0].x,instanceMatrix[2].x) * (gust + gustStrength) * position.y * position.y * .65;
        #else
          transformed.x += .057*sin(windTime*1.9 + position.z*.44 + position.x*.6) + .095*gustStrength;
        #endif
      `,
        );
    };
    materials.set(key, mat);
  }
  return mat;
}

// Material ini khusus bangunan. Warna lampu tidak mengubah penanda misi.
export const pane = new T.MeshBasicMaterial({ color: "#bed4d6", toneMapped: false });
export const lamp = new T.MeshBasicMaterial({ color: "#ccc5a0", toneMapped: false });
