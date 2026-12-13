import * as T from "three";
import { G, M, V, canvasTex, cylinder, extrude, flat, glow, lathe, metal, noCast, rrect, sphere, star, torus, tube, type P3 } from "./geo";
import { flower, lanternHead, rock, signBoard } from "./props";

const gold = "#f5ba4a", ink = "#234844";
const half = Math.PI / 2;

// Fit between the porch and the clock, above the sightline to the well.
export function townHallSign(parent: T.Object3D, name: string, front: number) {
  const g = G(parent, [0, 4.32, front + .09]);
  M(g, extrude(rrect(5.8, 1.78, .16), .09, .035), flat("#65371f"));
  M(g, extrude(rrect(5.65, 1.63, .11), .04, .022), metal(gold), [0, 0, .1]);
  const map = canvasTex(1320, 360, c => {
    c.fillStyle = "#123c39";
    c.fillRect(0, 0, 1320, 360);
    c.strokeStyle = gold;
    c.lineWidth = 5;
    c.strokeRect(18, 18, 1284, 324);
    c.textAlign = "center";
    c.font = "900 220px Georgia, serif";
    c.fillStyle = "#955022";
    c.fillText("ZAMA FHE", 660, 225, 1190);
    c.fillStyle = "#ffda79";
    c.fillText("ZAMA FHE", 660, 217, 1190);
    c.font = "bold 78px Georgia, serif";
    c.fillStyle = "#fff1ce";
    c.fillText(name, 660, 309, 610);
    c.fillStyle = gold;
    for (const x of [80, 990]) c.fillRect(x, 277, 250, 6);
  });
  noCast(M(g, new T.PlaneGeometry(5.5, 1.5), new T.MeshBasicMaterial({ map, toneMapped: false }), [0, 0, .17]));
}

// Western mint mark, shared by the fountain, coins and hat pin.
export function seal(parent: T.Object3D, at: P3, radius: number) {
  const g = G(parent, at);
  g.scale.setScalar(radius);
  M(g, cylinder(1, 1, .19, 32), metal("#dc8f22"), [0,0,0], [half,0,0]);
  for (const side of [0, Math.PI]) {
    const face = G(g, [0,0,0], [0,side,0]);
    M(face, cylinder(.92,.92,.05,32), flat(ink), [0,0,.1], [half,0,0]);
    M(face, torus(.88,.044), metal(gold), [0,0,.14]);
    const z = new T.Shape();
    z.moveTo(-.48,.54);
    for (const [x,y] of [[.49,.54],[.49,.34],[-.16,-.31],[.49,-.31],[.49,-.54],[-.49,-.54],[-.49,-.34],[.16,.31],[-.48,.31]]) z.lineTo(x,y);
    z.closePath();
    M(face, extrude(z,.075,.015), flat(gold), [0,0,.15]);
    for (const x of [-.67,.67]) M(face, sphere(.062,8,6), flat("#ffdf79"), [x,0,.14]);
  }
}

export function banner(parent: T.Object3D, at: P3, yaw = 0, size = 1) {
  const g = G(parent, at, [0,yaw,0]);
  g.scale.setScalar(size);
  M(g, cylinder(.04,.05,1.95,10), metal("#bc7621"), [0,-.74,0]);
  M(g, sphere(.105,10,8), metal(gold), [0,.27,0]);
  const cloth = new T.Shape();
  cloth.moveTo(0,0);
  cloth.bezierCurveTo(.7,.22,1,-.19,1.82,.02);
  cloth.lineTo(1.52,-.43);
  cloth.lineTo(1.82,-.91);
  cloth.bezierCurveTo(1,-1.12,.7,-.69,0,-.91);
  cloth.closePath();
  M(g, extrude(cloth,.026,.01), flat(gold));
  for (const side of [0,Math.PI]) {
    const q = G(g,[.8,-.45,.014],[0,side,0]);
    q.scale.y=1.72;
    signBoard(q,"ZAMA",1.18,[0,0,.10],{bg:ink,ink:gold,edge:ink});
  }
}

// A quiet spring beyond the east corral. Only the stone basin blocks movement.
export const spring = [28, 20] as const;
export const workshop = [-11.85, -7.4] as const;

export function springGarden(parent: T.Group) {
  const g = G(parent, [spring[0], 0, spring[1]], [0, -2.18, 0]);
  const brass = metal("#d7a455", .42);
  const glaze = flat("#347977", .38);
  const rim = flat("#f5d6a5");
  const water = flat("#63c5bd", .32);
  const ring = (radius: number, y: number, width: number, mat: T.Material) =>
    M(g, torus(radius, width, 6, 36), mat, [0,y,0], [half,0,0]);

  M(g, cylinder(1.29,1.44,.2,24), flat("#b77851"), [0,.1,0]);
  M(g, cylinder(1.25,1.16,.32,24), glaze, [0,.33,0]);
  ring(1.24,.49,.088,rim);
  ring(1.19,.23,.035,brass);
  M(g, cylinder(1.19,1.19,.04,32), water, [0,.444,0]);

  // Turned ceramic pedestal with a scalloped brass bowl.
  M(g, lathe([[0,.42],[.52,.45],[.49,.59],[.28,.76],[.22,1.11],
    [.36,1.23],[.69,1.41],[.73,1.52],[0,1.51]], {seg:32}), glaze);
  ring(.46,.6,.045,rim);
  ring(.275,1.16,.035,brass);
  ring(.72,1.5,.052,brass);
  M(g,cylinder(.69,.69,.035,32),water,[0,1.52,0]);
  M(g,lathe([[0,1.5],[.22,1.54],[.13,1.76],[.07,1.98],[0,2.06]]),brass);
  M(g,star(.42,.08),brass,[0,2.14,-.045]);
  seal(g,[0,2.14,.05],.216);
  signBoard(g,"ZAMA FHE",.93,[0,.315,1.25],{ink:"#ffe2a1",bg:ink,edge:"#b27542"});
  for(let i=0;i<5;i++) {
    const arm = G(g,[0,0,0],[0,(i+.5)*2*Math.PI/5,0]);
    M(arm,tube([V(0,1.53,.59),V(0,1.56,.79),V(0,1.24,.98),V(0,.46,1.06)],.032,false,14,6),flat("#a4e2d6",.25));
    M(arm,torus(.1,.013,5,14),glow("#defff1"),[0,.47,1.06],[half,0,0]);
  }

  // Low clusters leave the front and both sides open.
  for (const [x,z,scale] of [[-1.46,-.94,.8],[1.2,-1.21,1],[.45,-1.81,.54]]) {
    const garden = G(g,[x,0,z]);
    garden.scale.setScalar(scale);
    rock(garden,.21,-.17,.42,"#c58256");
    for (let i=0;i<9;i++) {
      const leaf=G(garden,[0,.05,0],[0,i*2.4,0]);
      M(leaf,sphere(1,8,6),flat(["#407b60","#669476","#88a663"][i%3]),
        [0,.24,.15],[.36+i*.102,0,0],[.09,.42-i*.018,.05]);
    }
    flower(garden,-.35,.17,"#f27855");
    flower(garden,.24,.32,"#ffe4a3");
  }
}

export function crystals(parent: T.Group) {
  for (const [x,z,s] of [[4.3,-10.1,.83],[-12,1,.54]]) {
    const g=G(parent,[x,.25,z]);
    g.scale.setScalar(s);
    for (const side of [-1,0,1]) {
      const gem=G(g,[side*.26,0,0],[.08,side*.37,-side*.41]);
      const h=side===0?1.84:1.22;
      M(gem,cylinder(.22,.16,h,6),flat("#d3853b",.32),[0,h/2,0]);
      M(gem,cylinder(0,.22,.43,6),flat("#ffd17b",.24),[0,h+.215,0]);
    }
  }
}

export function cargo(parent: T.Group) {
  const crate=G(parent,[-3.4,.45,0],[0,.2,0]);
  for (const yaw of [0,Math.PI]) seal(G(crate,[0,0,0],[0,yaw,0]),[0,0,.435],.14);
}

// Hang lights from existing eaves or pier ropes. No poles in the street.
export function festival(parent: T.Group, pier=false) {
  for (const side of [-1,1]) {
    const row=G(parent);
    const start = pier ? 3.3 : 5.25;
    const end = pier ? 9 : 10.75;
    const height = pier ? 4.18 : 3.42;
    const at = (u:number) => V(side*(start+(end-start)*u),
      height-(pier?1.4*u:0)-(pier ? .4 : .38)*4*u*(1-u), pier ? -1.6-1.8*u : -3.19);
    if (!pier) M(row,tube([at(0),at(.5),at(1)],.016,false,18,5),flat("#76452c"));
    for (const u of [.16,.5,.84]) {
      const p=at(u);
      lanternHead(row,[p.x,p.y-.27,p.z],.72,u===.5?"#ffac58":"#ffe4a0");
    }
  }
}
