import * as T from "three";
import { cfg } from "./config";
import { mix, seeded } from "./world";
const TAU = 2 * Math.PI;
export function tree(host: HTMLElement, low: boolean) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: !low });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: !low,
  });
  host.append(canvas);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 40),
    root = new T.Group();
  scene.add(root);
  camera.position.z = 11;
  const rnd = seeded(),
    positions: number[] = [],
    colors: number[] = [],
    bulbs: number[] = [],
    accents: number[] = [];
  const green = new T.Color(cfg.colors.pine);
  function at(a: number, r: number, y: number) {
    return new T.Vector3(r * Math.sin(a), y, r * Math.cos(a));
  }
  function spray(p: T.Vector3, q: T.Vector3, tone: number) {
    const dir = q.clone().sub(p),
      count = low ? 7 : 11;
    for (let j = 0; j < count; j++) {
      const t = rnd(),
        a = rnd() * TAU,
        d = (0.04 + 0.105 * rnd()) * (1 - 0.48 * t);
      const v = p.clone().addScaledVector(dir, t),
        tip = v
          .clone()
          .addScaledVector(dir, 0.19)
          .add(at(a, d, d * (rnd() - 0.18)));
      const shade = tone * (0.29 + rnd()),
        f = rnd() < 0.045 ? 3 : 1;
      positions.push(
        ...v.toArray(),
        ...tip.toArray(),
        v.x + 0.022,
        v.y + 0.014,
        v.z + 0.008,
      );
      for (let k of [0.32, 1.8, 0.57])
        colors.push(
          green.r * shade * k * f,
          green.g * shade * k * f,
          green.b * shade * k * f,
        );
    }
  }
  const balls: { p: T.Vector3; r: number; color: string }[] = [];
  for (let l = 0; l < 25; l++) {
    const h = l / 25,
      r = (1 - h) * 1.49 + 0.09,
      n = Math.ceil(8 + 22 * (1 - h));
    for (let i = 0; i < n; i++) {
      const a = ((i + rnd() * 0.62) * TAU) / n + l * 1.7,
        len = r * (0.8 + 0.22 * rnd()),
        Y = h * 4.25 - 1.74 + rnd() * 0.14;
      const branch = (t: number) =>
        at(
          a + 0.043 * Math.sin(t * 6),
          len * t,
          Y - 0.45 * t + 0.25 * t ** 5 + 0.28 * h * t,
        );
      for (let j = 0; j < 10; j++) {
        const t = 0.21 + j * 0.08,
          p = branch(t);
        for (let side of [-1, 1]) {
          const end = p
            .clone()
            .add(
              at(
                a + side * (0.42 + 0.57 * rnd()),
                (0.12 + 0.25 * (1 - t)) * (1.1 - 0.46 * h),
                rnd() * 0.22 - 0.04,
              ),
            );
          spray(p, end, 0.24 + t * 0.7);
          if (j > 4)
            spray(
              p.clone().lerp(end, 0.54),
              end.clone().add(at(a, 0.1, 0.105)),
              1.24,
            );
        }
      }
      if (l % 2 === 0 && i % 2 === 0 && h < 0.96) {
        const p = branch(0.97);
        p.y -= l === 0 ? -0.08 : 0.03;
        p.x *= 1.05;
        p.z *= 1.05;
        balls.push({
          p,
          r: (0.061 + rnd() * 0.061) * (1 - h * 0.39),
          color: ["#ffbc42", "#d90820", "#ffde87", "#ac0518"][
            Math.floor(rnd() * 4)
          ],
        });
      }
      for (let j = 0; j < 2; j++) {
        let p = branch(0.89 + rnd() * 0.24);
        p.y += rnd() * 0.21;
        bulbs.push(...p.toArray());
      }
    }
  }
  function geo(points: number[]) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    return g;
  }
  const foliage = geo(positions);
  foliage.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  root.add(new T.Mesh(foliage, mat));
  const light = { value: 0 };
  function rise(m: T.Material) {
    m.onBeforeCompile = (s) => {
      s.uniforms.level = light;
      s.vertexShader =
        "varying float height;\n" +
        s.vertexShader.replace(
          "#include <project_vertex>",
          `#include <project_vertex>
#ifdef USE_INSTANCING
height=instanceMatrix[3].y;
#else
height=position.y;
#endif`,
        );
      s.fragmentShader =
        "uniform float level; varying float height;\n" +
        s.fragmentShader.replace(
          "#include <opaque_fragment>",
          "outgoingLight*=.031+smoothstep(-.38,.38,level-height);\n#include <opaque_fragment>",
        );
    };
  }
  rise(mat);
  const ornaments = new T.MeshPhongMaterial({
    shininess: 55,
    specular: 0xffe1a1,
  });
  rise(ornaments);
  const baubles = new T.InstancedMesh(
    new T.SphereGeometry(1, 20, 14),
    ornaments,
    balls.length,
  );
  balls.forEach(({ p, r, color }, i) => {
    baubles.setMatrixAt(i, new T.Matrix4().makeScale(r, r, r).setPosition(p));
    baubles.setColorAt(i, new T.Color(color));
  });
  root.add(baubles);
  scene.add(new T.HemisphereLight(0xffefdb, 0xb27336, 1.12));
  for (const [x, y, z] of [
    [3, 6, 4],
    [-4, 3, 2],
    [2, -1, -4],
  ]) {
    let l = new T.DirectionalLight(0xffe5ad, 2);
    l.position.set(x, y, z);
    scene.add(l);
  }
  // Scalloped golden braid with a fine line of bulbs on its lower edge.
  const ribbon: number[] = [];
  for (let i = 0; i <= 880; i++) {
    let f = i / 880,
      a = f * TAU * 7.7,
      y = -1.94 + f * 4.38 + 0.122 * Math.cos(4 * a),
      r = 1.73 - 1.57 * f + 0.036 * Math.sin(a * 5);
    const p = at(a, r, y);
    if (i % 3 === 0) accents.push(...p.toArray());
    ribbon.push(
      ...p.toArray(),
      ...at(a, r - 0.014, y + 0.028 + 0.014 * Math.sin(a * 3)).toArray(),
    );
  }
  const band = geo(ribbon),
    indices = [];
  for (let i = 0; i < 1760; i += 2)
    indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  band.setIndex(indices);
  band.computeVertexNormals();
  const gold = new T.MeshPhongMaterial({
    color: 0xe39a36,
    side: T.DoubleSide,
    specular: 0xffdda0,
  });
  rise(gold);
  root.add(new T.Mesh(band, gold));
  const clock = { value: 0 },
    scale = { value: 1 };
  function lights(points: number[], size: number) {
    root.add(
      new T.Points(
        geo(points),
        new T.ShaderMaterial({
          uniforms: { level: light, clock, scale, size: { value: size } },
          transparent: true,
          depthWrite: false,
          blending: T.CustomBlending,
          blendSrc: T.SrcAlphaFactor,
          blendDst: T.OneFactor,
          blendSrcAlpha: T.OneFactor,
          blendDstAlpha: T.OneMinusSrcAlphaFactor,
          vertexShader: `uniform float scale,size,clock,level;varying float power;
void main(){
vec4 p=modelViewMatrix*vec4(position,1.);
power=smoothstep(-.26,.25,level-position.y)*(.84+.16*sin(clock*1.9+position.x*78.+position.z*19.));
gl_Position=projectionMatrix*p;gl_PointSize=scale*size*(.78+.29*sin(position.y*174.))/-p.z;}`,
          fragmentShader: `varying float power;void main(){
float r=length(gl_PointCoord-.5)*2.;
vec3 c=vec3(1.,.44,.065)*(.47*exp(-4.6*r)+.7*exp(-12.*r))+vec3(1.,.95,.61)*(1.-smoothstep(.05,.14,r));
float alpha=min(1.,c.r);gl_FragColor=vec4(c/max(.001,alpha),alpha*power);}`,
        }),
      ),
    );
  }
  lights(bulbs, 0.59);
  lights(accents, 0.31);
  const starPos: number[] = [],
    starColors: number[] = [];
  for (let i = 0; i < 10; i++) {
    const point = (j: number) => {
      let a = (j * TAU) / 10,
        r = j % 2 ? 0.149 : 0.34;
      return [Math.sin(a) * r, Math.cos(a) * r, 0];
    };
    for (let s of [-1, 1]) {
      starPos.push(0, 0, 0.13 * s, ...point(i), ...point(i + 1));
      starColors.push(
        1,
        0.89,
        0.43,
        ...(i % 2
          ? [0.84, 0.35, 0.04, 1, 0.69, 0.2]
          : [1, 0.91, 0.54, 1, 0.72, 0.22]),
      );
    }
  }
  const sg = geo(starPos);
  sg.setAttribute("color", new T.Float32BufferAttribute(starColors, 3));
  const sm = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  });
  const star = new T.Mesh(sg, sm);
  star.position.y = 2.76;
  scene.add(star);
  return (
    height: number,
    dpr: number,
    time: number,
    t: number,
    angle: number,
    lit: number,
  ) => {
    const sz = Math.round(height * dpr);
    if (canvas.width !== sz) renderer.setSize(sz, sz, false);
    scale.value = sz / Math.tan((16 * Math.PI) / 180) / 2;
    light.value =
      -2.8 +
      5.92 *
        mix((t - cfg.time.lights) / (cfg.time.endLights - cfg.time.lights));
    root.rotation.y = angle;
    clock.value = time;
    sm.color.setScalar(0.07 + lit * 1.64);
    renderer.render(scene, camera);
  };
}
