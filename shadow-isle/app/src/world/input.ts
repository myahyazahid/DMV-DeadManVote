// Keyboard state global sederhana (tanpa library).
const down = new Set<string>();
let attached = false;

export function attachKeys() {
  if (attached) return;
  attached = true;
  addEventListener("keydown", (e) => {
    if ((e.target as HTMLElement)?.closest?.("input,textarea")) return;
    down.add(e.code);
  });
  addEventListener("keyup", (e) => down.delete(e.code));
  addEventListener("blur", () => down.clear());
}

export const isDown = (code: string) => down.has(code);
