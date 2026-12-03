// "Zo werkt het in je woonkamer": a small 3D living room (three.js, loaded only when the section comes near) with
// SpotiParty on the TV, a floor lamp that takes the colour of the cover like the Hub's Home Assistant lights, a sofa
// and a phone on the table. Pinned like "Wat je ziet": scrolling walks through the steps beside it; the lamp dims on a pause and flashes for
// the winner, as the real Hub does.
import { useEffect, useRef, useState } from "react";
import Pic from "../components/Pic.jsx";
import { gsap, useGSAP, reducedMotion as reduced } from "../lib/motion.js";
import { onSmoothScroll } from "../lib/useSmoothScroll.js";

const STEPS = [
  { img: "screen", title: "Het nummer speelt", text: "Groot op je tv, met de songtekst in de maat. De lamp neemt de kleur van de hoes over." },
  { img: "next", title: "Het volgende nummer", text: "Begint er een ander nummer, dan wisselt het scherm naar de nieuwe hoes en schuift Hierna door. De lamp gaat in een paar seconden over naar de nieuwe kleur." },
  { img: "quiz", title: "Raad het nummer", text: "Titel en hoes blijven even geheim. Je gasten raden op hun telefoon, en de lamp kleurt mee." },
  { img: "notice", title: "Een melding", text: "“De pizza's zijn er!” groot op elk scherm, met één tik in het dashboard." },
  { img: "next", mode: "pause", title: "Pauze", text: "Pauzeer je de muziek of start je een korte pauze, dan dimmen de lampen mee." },
  { img: "winner", mode: "flash", title: "De winnaar van de avond", text: "Quiz, bingo en stemmen tellen op. Bij de winnaar knipperen de lampen." },
];
export function Room() {
  const root = useRef(null), box = useRef(null), canvas = useRef(null), scene = useRef(null);
  const [step, setStep] = useState(0);
  const stepNow = useRef(0);
  stepNow.current = step;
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

  // Like "Wat je ziet": the room stays put while you scroll, and the scroll walks through the steps beside it.
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const items = gsap.utils.toArray(".room-item");
      const dots = gsap.utils.toArray(".room-dots i");
      const tl = gsap.timeline({
        defaults: { ease: "power2.out", duration: 0.5 },
        scrollTrigger: {
          trigger: ".room-pin", start: "top top", end: () => "+=" + window.innerHeight * (STEPS.length - 1) * 0.8,
          pin: true, scrub: 0.8,
          onUpdate: (self) => {
            const on = Math.min(STEPS.length - 1, Math.floor(self.progress * STEPS.length));
            dots.forEach((d, i) => d.classList.toggle("on", i === on));
            if (on !== stepNow.current) setStep(on);
          },
        },
      });
      items.forEach((item, i) => {
        if (i > 0) tl.to(items[i - 1], { opacity: 0, y: -24 }, `s${i}`);
        // The first step is there before the pin starts; the others come in as you scroll.
        if (i) tl.fromTo(item, { opacity: 0, y: 30 }, { opacity: 1, y: 0 }, `s${i}+=0.25`);
        else gsap.set(item, { opacity: 1 });
        tl.to({}, { duration: 0.6 });
      });
    });
    mm.add("(prefers-reduced-motion: reduce)", () => {
      gsap.set(".room-item", { position: "static", opacity: 1, marginBottom: 24 });
    });
  }, { scope: root });

  return (
    <section ref={root} id="woonkamer" className="room" aria-labelledby="room-title">
      <div className="room-pin">
        <div className="wrap room-grid">
          <div ref={box} className="room-stage">
            {failed
              ? <Pic name={STEPS[step].img} width="1600" height="900" alt="Het SpotiParty-scherm op de tv" />
              : <canvas ref={canvas} aria-label={`Een woonkamer met een bank, een staande lamp en SpotiParty op de tv: ${STEPS[step].title}`} role="img" />}
          </div>
          <div>
            <span className="eyebrow" id="room-title">Zo werkt het in je woonkamer</span>
            <div className="room-items">
              {STEPS.map((s, i) => (
                <div key={i} className="explain-item room-item">
                  <span className="num">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              ))}
            </div>
            <div className="explain-dots room-dots" aria-hidden="true">{STEPS.map((_, i) => <i key={i} className={i ? "" : "on"} />)}</div>
          </div>
        </div>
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

  // Everything that moves is tweened by GSAP; the scene is drawn on GSAP's ticker (the same one Lenis runs on).
  const still = reduced();
  const dur = (sec) => (still ? 0 : sec);
  const cur = { color: new THREE.Color("#ffffff"), level: 0, fade: 0, flash: 1, dolly: still ? 1 : 0 };
  let token = 0;
  api.current = {
    visible: true,
    async show(step) {
      const me = ++token;
      gsap.to(cur, { fade: 0, duration: dur(0.25), ease: "power2.in", overwrite: "auto" });   // the screen dips while switching
      const { t, color } = await load(step.img);
      if (me !== token) return;
      screenMat.map = t;
      screenMat.needsUpdate = true;
      const pause = step.mode === "pause";
      // Like Home Assistant's transition: the lamp fades to the colour of the new cover in about three seconds.
      gsap.to(cur.color, { r: color.r, g: color.g, b: color.b, duration: dur(3), ease: "sine.inOut", overwrite: true });
      gsap.to(cur, { level: pause ? 0.22 : 1, fade: pause ? 0.35 : 1, duration: dur(pause ? 1.6 : 0.6), ease: "power2.out",
        overwrite: "auto" });
      // The winner: the lamp flashes for three seconds, as light.turn_on with flash: "long" does.
      gsap.killTweensOf(cur, "flash");
      cur.flash = 1;
      if (step.mode === "flash" && !still)
        gsap.fromTo(cur, { flash: 1.6 }, { flash: 0.15, duration: 0.125, ease: "steps(1)", repeat: 23, yoyo: true,
          onComplete: () => { cur.flash = 1; } });
    },
  };

  // Scrolling in, the camera comes down from the doorway to behind the sofa. Lenis already smooths the scroll, so
  // the camera follows it one to one (scrub: true) instead of lagging behind a second time.
  // The camera comes in while the room scrolls up, and is close by the time it pins.
  const dolly = still ? null : gsap.to(cur, { dolly: 1, ease: "none",
    scrollTrigger: { trigger: box.closest(".room"), start: "top bottom", end: "top top", scrub: true } });

  // Lenis' scroll speed moves the camera too: it lifts and tilts a little while you scroll, and settles when you stop.
  const swing = { v: 0 };
  const sv = gsap.quickTo(swing, "v", { duration: 0.8, ease: "power3" });
  const offScroll = onSmoothScroll((l) => sv(gsap.utils.clamp(-1, 1, l.velocity / 45)));

  // The camera sways a little with the mouse, eased by quickTo.
  const mouse = { x: 0, y: 0 };
  const mx = gsap.quickTo(mouse, "x", { duration: 1.2, ease: "power3" });
  const my = gsap.quickTo(mouse, "y", { duration: 1.2, ease: "power3" });
  const onMove = (e) => {
    const r = box.getBoundingClientRect();
    mx(((e.clientX - r.left) / r.width) * 2 - 1);
    my(((e.clientY - r.top) / r.height) * 2 - 1);
  };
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

  const far = new THREE.Vector3(), near = new THREE.Vector3();
  const frame = (time) => {
    if (!api.current.visible) return;
    const level = cur.level * cur.flash;
    lamp.color.copy(cur.color);
    lamp.intensity = 22 * level;
    bulbMat.color.copy(cur.color).multiplyScalar(0.4 + level);
    shadeMat.emissive.copy(cur.color);
    shadeMat.emissiveIntensity = 0.15 + 0.55 * level;
    screenMat.color.setScalar(cur.fade);
    tvGlow.color.copy(cur.color);
    tvGlow.intensity = 4 * cur.fade;

    const sway = mouse.x * 0.35 + (still ? 0 : Math.sin(time * 0.25) * 0.15);
    if (tall) { far.set(-0.3, 3.9, 6.6); near.set(-0.3 + sway, 2.8, 4.3); }
    else { far.set(-3.6, 3.5, 6.4); near.set(-2.3 + sway, 2.2 - mouse.y * 0.15, 3.4); }
    camera.position.lerpVectors(far, near, gsap.parseEase("power2.out")(cur.dolly));
    camera.position.y -= swing.v * 0.35;
    camera.lookAt(look);
    camera.rotateZ(swing.v * 0.035);
    renderer.render(scene, camera);
  };
  gsap.ticker.add(frame);

  return () => {
    gsap.ticker.remove(frame);
    dolly?.scrollTrigger?.kill();
    offScroll();
    gsap.killTweensOf([cur, cur.color, mouse, swing]);
    ro.disconnect();
    window.removeEventListener("pointermove", onMove);
    renderer.dispose();
  };
}
