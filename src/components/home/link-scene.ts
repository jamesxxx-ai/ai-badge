import {
  Color,
  Group,
  Mesh,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
} from "three";

export type Pose = {
  progress: number;
  angle: number;
  pitch: number;
  focusX: number;
  focusY: number;
  view: number;
  paused: boolean;
  reduced: boolean;
};

// Studio reflections live in world space. The fine grooves use analytic normals
// instead of tessellating hundreds of separate glass fins.
const vertexShader = `
  varying vec3 N;
  varying vec3 T;
  varying vec3 P;
  varying vec2 U;
  void main(){
    U = uv;
    float a = uv.x * 6.2831853;
    N = normalMatrix * normal;
    T = normalMatrix * vec3(-sin(a),cos(a),0.);
    vec4 viewPosition = modelViewMatrix * vec4(position,1.);
    P = viewPosition.xyz;
    gl_Position = projectionMatrix * viewPosition;
  }
`;
const fragmentShader = `
  varying vec3 N;
  varying vec3 T;
  varying vec3 P;
  varying vec2 U;
  uniform vec3 other;
  uniform vec3 axis;
  uniform float surface;
  uniform float night;
  float band(float x,float low,float high,float blur){
    return smoothstep(low-blur,low+blur,x)*(1.-smoothstep(high-blur,high+blur,x));
  }
  float lamp(vec3 r,vec3 l,float power){
    return pow(max(dot(r,normalize(l)),0.),power);
  }
  vec3 studio(vec3 r){
    float h = r.y + 0.17*r.x + 0.07*r.z;
    vec3 wall = mix(vec3(.10,.14,.15),vec3(.84,.91,.93),smoothstep(-.6,.85,h));
    wall = mix(wall,vec3(.95,.96,.92),smoothstep(.21,.97,-h));
    wall *= 1. - .95*band(h,-.35,-.095,.046);
    wall *= 1. - .84*band(r.x+.26*r.y,-.83,-.62,.08)*smoothstep(-.7,.1,r.z);
    wall *= 1. - .92*band(r.z+.34*r.y,-.72,-.45,.06);
    wall += vec3(.95,.98,1.)*band(h,.38,.61,.035);
    wall += vec3(1.,.97,.87)*band(r.x+.3*r.y,.32,.39,.025);
    wall += vec3(.42,.56,.57)*band(h,-.54,-.48,.02);
    wall += vec3(1.)*lamp(r,vec3(-.65,.72,.28),45.)*1.8;
    return wall*(1.-night*.3);
  }
  void main(){
    vec3 n = normalize(N);
    vec3 v = vec3(0.,0.,1.);
    float grooves = U.x*158.;
    float weight = 1.-smoothstep(.13,.53,fwidth(grooves));
    float rib = sin(6.2831853*grooves)*weight;
    float edge = pow(.5+.5*cos(6.2831853*grooves),6.)*weight;
    bool glass = surface < .5;
    if(glass) n = normalize(n + normalize(T)*(.165*rib));
    float facing = clamp(dot(n,v),0.,1.);
    float fres = pow(1.-facing,3.);
    vec3 reflected = reflect(-v,n);
    vec3 lighting = studio(reflected);
    vec3 c;
    if(glass){
      vec3 through = refract(-v,n,.68);
      vec3 inside = studio(normalize(through + normalize(N)*.85));
      float caustic = pow(.5+.5*cos(12.*facing+1.7*reflected.y),3.);
      vec3 core = mix(vec3(.002,.085,.053),vec3(.20,1.06,.60),clamp(.18+inside.g*.45+.36*caustic-.18*rib,0.,1.));
      core *= .35+.65*smoothstep(-.88,.92,n.y+.22);
      core += vec3(.015,.27,.13)*caustic;
      c = core*(.68+.32*lighting.g) + lighting*vec3(.06,.13,.09);
      c *= 1.-.40*edge;
      c += vec3(.46,.99,.75)*pow(max(0.,rib),5.)*(.18+lighting.r*.39);
      c = mix(c,lighting*vec3(.69,.98,.88),fres*.91);
      c += vec3(.92,1.,.97)*(.7*band(reflected.y+.18*reflected.x,.57,.61,.024)+.38*band(reflected.x,-.86,-.81,.04));
    } else {
      vec3 silver = mix(vec3(.76,.80,.82),vec3(1.,.985,.94),.5+.5*n.y);
      c = lighting*silver*(.69+.19*facing);
      c += vec3(.035,.036,.034);
      c += vec3(.00,.18,.092)*pow(max(0.,-reflected.x),3.);
      c += vec3(.48,.53,.55)*fres;
    }
    if(surface < 1.5){
      vec3 d = P - other;
      float z = dot(d,axis);
      float gap = length(vec2(length(d-z*axis)-1.,z))-.34;
      float proximity = exp(-4.8*max(0.,gap));
      c *= 1.-.76*proximity;
      if(!glass) c = mix(c,vec3(.018,.37,.208),proximity*.6);
    }
    c += vec3(1.)*lamp(reflected,vec3(.75,.62,.23),155.)*1.35;
    c = pow(max(c,vec3(.0)),vec3(.79));
    gl_FragColor = vec4(c,1.);
  }
`;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));

export function createLinkScene(canvas: HTMLCanvasElement, pose: Pose) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(new Color(0), 0);
  const camera = new OrthographicCamera(-2.45, 2.45, 2.45, -2.45, 0.1, 40);
  camera.position.z = 9;
  const world = new Scene();
  const rig = new Group();
  world.add(rig);
  const ring = new TorusGeometry(1, 0.355, 80, 320);
  const bead = new SphereGeometry(1, 48, 32);
  const materials = [0, 1, 2].map(
    (surface) =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          surface: { value: surface },
          night: { value: 0 },
          other: { value: new Vector3() },
          axis: { value: new Vector3() },
        },
      }),
  );
  const links = materials
    .slice(0, 2)
    .map((material) => new Mesh(ring, material));
  rig.add(...links);
  const satellites = [
    [-1.58, 1.18, 0.098],
    [1.52, -0.95, 0.164],
    [1.88, 0.98, 0.055],
  ].map(([x, y, r]) => {
    const orb = new Mesh(bead, materials[2]);
    orb.scale.setScalar(r);
    world.add(orb);
    return { orb, x, y };
  });
  let frame = 0,
    last = 0,
    seconds = 0,
    awake = true;
  let angle = 0,
    pitch = 0,
    progress = 0,
    view = 0,
    fx = 0,
    fy = 0;
  function render(t: number) {
    frame = 0;
    if (!awake || document.hidden) return;
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    const motion = !pose.reduced && !pose.paused;
    if (motion) seconds += dt;
    const damping = pose.reduced ? 1 : 1 - Math.exp(-dt * 10);
    angle += (pose.angle - angle) * damping;
    pitch += (pose.pitch - pitch) * damping;
    view += (pose.view - view) * (pose.reduced ? 1 : damping * 0.8);
    progress += (pose.progress - progress) * damping;
    fx += (pose.focusX - fx) * damping * 0.5;
    fy += (pose.focusY - fy) * damping * 0.5;
    const phase = (view * Math.PI * 2) / 3;
    const shift = ease(progress);
    const turn = progress * 1.2;
    const idle = Math.sin(seconds * 0.66);
    rig.rotation.set(
      0.07 +
        0.14 * Math.sin(seconds * 0.53) +
        pitch +
        fy * 0.14 +
        0.36 * Math.sin(phase) +
        0.35 * Math.sin(turn),
      -0.31 + 0.15 * idle + angle + fx * 0.23 + phase + turn,
      0.68 +
        0.075 * Math.sin(seconds * 0.41) +
        0.22 * Math.sin(phase) +
        0.43 * Math.sin(turn),
      "ZXY",
    );
    rig.position.y = 0.055 * Math.sin(seconds * 0.92);
    const scale = 1.035 + 0.12 * Math.sin(shift * Math.PI) - 0.065 * shift;
    rig.scale.setScalar(scale);
    links.forEach((mesh, i) => {
      const sign = i ? 1 : -1;
      mesh.position.x = sign * 0.595;
      mesh.rotation.x =
        (sign * Math.PI) / 4 +
        0.1 * Math.sin(seconds * 0.51) +
        0.42 * Math.sin(turn * 1.62);
    });
    rig.updateMatrixWorld();
    camera.updateMatrixWorld();
    links.forEach(({ material }, i) => {
      const other = links[1 - i];
      const u = material.uniforms;
      u.other.value
        .setFromMatrixPosition(other.matrixWorld)
        .applyMatrix4(camera.matrixWorldInverse);
      u.axis.value.set(0, 0, 1).transformDirection(other.matrixWorld);
    });
    materials.forEach((m) => {
      m.uniforms.night.value = shift;
    });
    satellites.forEach(({ orb, x, y }, i) => {
      const a = i * 2 + seconds * 0.63;
      orb.position.set(
        x + 0.085 * Math.cos(a) + 0.1 * fx,
        y + 0.105 * Math.sin(a) - 0.09 * fy,
        Math.sin(a),
      );
    });
    renderer.render(world, camera);
    const settling =
      Math.abs(view - pose.view) +
      Math.abs(progress - pose.progress) +
      Math.abs(angle - pose.angle) +
      Math.abs(pitch - pose.pitch);
    if (motion || settling > 0.001) request();
  }
  function request() {
    if (!frame && awake && !document.hidden)
      frame = requestAnimationFrame(render);
  }
  function resize() {
    const side = Math.min(
      1480,
      Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio, 1.75)),
    );
    if (side && canvas.width !== side) renderer.setSize(side, side, false);
    request();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => {
    awake = entry.isIntersecting;
    request();
  });
  visibility.observe(canvas);
  document.addEventListener("visibilitychange", request);
  resize();
  return {
    request,
    dispose() {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", request);
      resizeObserver.disconnect();
      visibility.disconnect();
      ring.dispose();
      bead.dispose();
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
