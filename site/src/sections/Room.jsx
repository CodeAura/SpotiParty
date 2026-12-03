// "Zo werkt het in je woonkamer": a small 3D living room (three.js, loaded only when the section comes near) with
// SpotiParty on the TV, a floor lamp that takes the colour of the cover like the Hub's Home Assistant lights, a sofa
// and a phone on the table. The steps below it switch what the TV shows; the lamp dims on a pause and flashes for
// the winner, as the real Hub does.
import { useEffect, useRef, useState } from "react";
import Pic from "../components/Pic.jsx";
import { reducedMotion as reduced } from "../lib/motion.js";

const STEPS = [
  { img: "screen", title: "Het nummer speelt", text: "Groot op je tv, met de songtekst in de maat. De lamp neemt de kleur van de hoes over." },
  { img: "next", title: "Het volgende nummer", text: "Begint er een ander nummer, dan wisselt het scherm naar de nieuwe hoes en schuift Hierna door. De lamp gaat in een paar seconden over naar de nieuwe kleur." },
  { img: "quiz", title: "Raad het nummer", text: "Titel en hoes blijven even geheim. Je gasten raden op hun telefoon, en de lamp kleurt mee." },
  { img: "notice", title: "Een melding", text: "“De pizza's zijn er!” groot op elk scherm, met één tik in het dashboard." },
  { img: "next", mode: "pause", title: "Pauze", text: "Pauzeer je de muziek of start je een korte pauze, dan dimmen de lampen mee." },
  { img: "winner", mode: "flash", title: "De winnaar van de avond", text: "Quiz, bingo en stemmen tellen op. Bij de winnaar knipperen de lampen." },
];
const STEP_MS = 5500;

export function Room() {
  const box = useRef(null), canvas = useRef(null), scene = useRef(null);
  const [step, setStep] = useState(0);
  const stepNow = useRef(0);
  stepNow.current = step;
  const [auto, setAuto] = useState(true);
  const [failed, setFailed] = useState(false);

  // Build the room once the section comes near; stop drawing while it is off screen.
  useEffect(() => {
    let stop = null, alive = true;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !stop) {
        import("three").then((THREE) => {
          if (!alive) return;
          try { stop = build(THREE, canvas.current, box.current, scene); scene.current.show(STEPS[stepNow.current]); }
          catch { setFailed(true); }
        });
      }
      if (scene.current) scene.current.visible = e.isIntersecting;
    }, { rootMargin: "300px" });
    io.observe(box.current);
    return () => { alive = false; io.disconnect(); stop && stop(); };
  }, []);

  useEffect(() => { scene.current?.show(STEPS[step]); }, [step]);
  useEffect(() => {
    if (!auto || reduced()) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => clearTimeout(t);
  }, [step, auto]);

  return (
    <section id="woonkamer" className="room">
      <div className="wrap center sec-head">
        <span className="eyebrow">Zo werkt het</span>
        <h2>Jouw woonkamer, maar dan feest</h2>
        <p className="lead">De tv toont wat er speelt, je gasten doen mee vanaf de bank, en met Home Assistant kleurt de lamp mee met de muziek.</p>
      </div>
      <div className="wrap">
        <div ref={box} className="room-stage">
          {failed
            ? <Pic name={STEPS[step].img} width="1600" height="900" alt="Het SpotiParty-scherm op de tv" />
            : <canvas ref={canvas} aria-label={`Een woonkamer met een bank, een staande lamp en SpotiParty op de tv: ${STEPS[step].title}`} role="img" />}
        </div>
        <div className="room-steps" role="tablist" aria-label="Wat er op de tv gebeurt">
          {STEPS.map((s, i) => (
            <button key={s.title} role="tab" aria-selected={i === step} className={i === step ? "on" : ""}
              onClick={() => { setAuto(false); setStep(i); }}>
              <span className="n">{i + 1}</span>{s.title}
            </button>
          ))}
        </div>
        <p className="room-text" aria-live="polite">{STEPS[step].text}</p>
      </div>
    </section>
  );
}

// The colour the screens give the cover (web/party.js): its average hue, at least 55% saturated, 58% light.
function coverColor(THREE, img) {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0, 1, 1);
  const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
  const max = Math.max(r, gr, b) / 255, min = Math.min(r, gr, b) / 255;
  let h = 0;
  if (max !== min) {
    const d = max - min, R = r / 255, G = gr / 255, B = b / 255;
    h = (max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4) * 60;
  }
  const s = Math.max(max === 0 ? 0 : (max - min) / max, 0.55);
  return new THREE.Color().setHSL(((h + 360) % 360) / 360, s, 0.58);
}

function build(THREE, canvas, box, api) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b0f0c");
  scene.fog = new THREE.Fog("#0b0f0c", 7, 14);
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 50);
  const look = new THREE.Vector3(0.35, 0.95, -2.0);

  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
  const add = (geo, m, x, y, z, o = {}) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = o.cast ?? true;
    mesh.receiveShadow = true;
    if (o.ry) mesh.rotation.y = o.ry;
    scene.add(mesh);
    return mesh;
  };
  const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // The room: a wooden floor, two walls, a rug.
  const floor = add(new THREE.PlaneGeometry(12, 12), mat("#7a5d42", { roughness: 0.7 }), 0, 0, 0, { cast: false });
  floor.rotation.x = -Math.PI / 2;
  add(boxG(12, 6, 0.1), mat("#3d4641"), 0, 3, -3.05, { cast: false });
  add(boxG(0.1, 6, 12), mat("#353d39"), -4, 3, 0, { cast: false });
  const rug = add(new THREE.PlaneGeometry(3.4, 2.4), mat("#3f4a44", { roughness: 1 }), 0, 0.006, -0.4, { cast: false });
  rug.rotation.x = -Math.PI / 2;

  // The TV on a low cabinet, with SpotiParty on its screen.
  const wood = mat("#3b2c20", { roughness: 0.6 });
  add(boxG(2.6, 0.5, 0.45), wood, 0, 0.25, -2.75);
  add(boxG(2, 1.16, 0.06), mat("#0a0a0a", { roughness: 0.3 }), 0, 1.33, -2.9);
  const screenMat = new THREE.MeshBasicMaterial({ color: "#000" });
  add(new THREE.PlaneGeometry(1.94, 1.09), screenMat, 0, 1.33, -2.866, { cast: false });
  const tvGlow = new THREE.PointLight("#ffffff", 0, 6, 2);
  tvGlow.position.set(0, 1.3, -2.3);
  scene.add(tvGlow);

  // The floor lamp, right of the TV: the light that follows the music.
  const metal = mat("#1c1c1c", { roughness: 0.4, metalness: 0.6 });
  add(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 32), metal, 2.0, 0.02, -2.45);
  add(new THREE.CylinderGeometry(0.018, 0.018, 1.62, 12), metal, 2.0, 0.83, -2.45);
  const shadeMat = new THREE.MeshStandardMaterial({ color: "#e8e2d6", emissive: "#ffffff", emissiveIntensity: 0.6,
    side: THREE.DoubleSide, roughness: 1, transparent: true, opacity: 0.92 });
  add(new THREE.CylinderGeometry(0.17, 0.3, 0.36, 40, 1, true), shadeMat, 2.0, 1.78, -2.45, { cast: false });
  const bulbMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  add(new THREE.SphereGeometry(0.06, 16, 12), bulbMat, 2.0, 1.7, -2.45, { cast: false });
  const lamp = new THREE.PointLight("#ffffff", 0, 12, 1.6);
  lamp.position.set(2.0, 1.62, -2.45);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(512, 512);
  lamp.shadow.bias = -0.004;
  scene.add(lamp);

  // The sofa, facing the TV.
  const fabric = mat("#46525a", { roughness: 1 }), cushion = mat("#55626b", { roughness: 1 });
  add(boxG(2.7, 0.42, 1.0), fabric, 0, 0.23, 1.35);
  add(boxG(1.22, 0.16, 0.84), cushion, -0.62, 0.52, 1.3);
  add(boxG(1.22, 0.16, 0.84), cushion, 0.62, 0.52, 1.3);
  add(boxG(2.7, 0.62, 0.24), fabric, 0, 0.75, 1.77);
  add(boxG(0.24, 0.66, 1.02), fabric, -1.27, 0.33, 1.35);
  add(boxG(0.24, 0.66, 1.02), fabric, 1.27, 0.33, 1.35);
  add(boxG(0.42, 0.38, 0.14), mat("#a1cca5", { roughness: 1 }), -0.95, 0.78, 1.6, { ry: 0.25 });

  // A coffee table with a phone on it, showing the guest page.
  add(boxG(1.2, 0.06, 0.62), wood, 0, 0.42, -0.3);
  for (const [x, z] of [[-0.54, -0.55], [0.54, -0.55], [-0.54, -0.05], [0.54, -0.05]]) add(boxG(0.05, 0.4, 0.05), wood, x, 0.2, z);
  add(boxG(0.09, 0.012, 0.18), mat("#111", { roughness: 0.3 }), 0.25, 0.457, -0.25, { ry: -0.4 });
  const phoneMat = new THREE.MeshBasicMaterial({ color: "#fff" });
  const phone = add(new THREE.PlaneGeometry(0.08, 0.17), phoneMat, 0.25, 0.4645, -0.25, { cast: false });
  phone.rotation.set(-Math.PI / 2, 0, -0.4);

  // A plant in the corner.
  add(new THREE.CylinderGeometry(0.2, 0.15, 0.42, 24), mat("#c9b9a3"), -2.9, 0.21, -2.4);
  const leaf = mat("#3f6b45", { roughness: 0.9 });
  for (const [x, y, z, r] of [[-2.9, 0.75, -2.4, 0.32], [-2.75, 1.0, -2.35, 0.24], [-3.05, 0.95, -2.5, 0.22], [-2.9, 1.2, -2.45, 0.18]])
    add(new THREE.IcosahedronGeometry(r, 1), leaf, x, y, z);

  scene.add(new THREE.HemisphereLight("#b8c7d6", "#3a2c20", 0.9));

  // What the TV shows, and the cover colour of each picture.
  const loader = new THREE.TextureLoader(), tex = {};
  const load = (name) => tex[name] || (tex[name] = new Promise((ok) => loader.load(`/assets/${name}.jpg`, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    ok({ t, color: coverColor(THREE, t.image) });
  })));
  load("guest").then(({ t }) => { phoneMat.map = t; phoneMat.needsUpdate = true; t.center.set(0.5, 0.5); t.repeat.set(0.5, 1); });

  const want = { color: new THREE.Color("#ffffff"), level: 1, flash: 0, fade: 0 };
  const cur = { color: new THREE.Color("#ffffff"), level: 0, fade: 0 };
  let token = 0;
  api.current = {
    visible: true,
    async show(step) {
      const me = ++token;
      want.fade = 0;   // dip the screen while the next picture loads
      const { t, color } = await load(step.img);
      if (me !== token) return;
      screenMat.map = t;
      screenMat.needsUpdate = true;
      want.color.copy(color);
      want.level = step.mode === "pause" ? 0.22 : 1;
      want.screen = step.mode === "pause" ? 0.35 : 1;
      want.flash = step.mode === "flash" ? performance.now() : 0;
      want.fade = 1;
    },
  };

  // The camera sways a little with the mouse.
  const mouse = { x: 0, y: 0 };
  const onMove = (e) => {
    const r = box.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
  };
  const still = reduced();
  if (!still) window.addEventListener("pointermove", onMove, { passive: true });

  let tall = false;   // a phone: the camera higher and further back, over the sofa
  const resize = () => {
    const w = box.clientWidth, h = box.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    tall = w / h < 1.2;
    camera.fov = tall ? 56 : 42;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(box);
  resize();

  let last = performance.now(), raf = 0;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    if (!api.current.visible) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const k = still ? 1 : 1 - Math.exp(-dt * 1.6);
    cur.color.lerp(want.color, k);
    cur.level += (want.level - cur.level) * k;
    cur.fade += (want.fade * (want.screen ?? 1) - cur.fade) * (still ? 1 : 1 - Math.exp(-dt * 5));

    // The winner: the lamp flashes for three seconds, as light.turn_on with flash does.
    let level = cur.level;
    const since = (now - want.flash) / 1000;
    if (want.flash && since < 3 && !still) level *= Math.sin(since * Math.PI * 4) > 0 ? 1.6 : 0.15;

    lamp.color.copy(cur.color);
    lamp.intensity = 22 * level;
    bulbMat.color.copy(cur.color).multiplyScalar(0.4 + level);
    shadeMat.emissive.copy(cur.color);
    shadeMat.emissiveIntensity = 0.15 + 0.55 * level;
    screenMat.color.setScalar(cur.fade);
    tvGlow.color.copy(cur.color);
    tvGlow.intensity = 4 * cur.fade;

    const t = still ? 0 : now / 1000;
    const sway = mouse.x * 0.35 + Math.sin(t * 0.25) * 0.15;
    if (tall) camera.position.set(-0.3 + sway, 2.8, 4.3);
    else camera.position.set(-2.3 + sway, 2.2 - mouse.y * 0.15, 3.4);
    camera.lookAt(look);
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    window.removeEventListener("pointermove", onMove);
    renderer.dispose();
  };
}
