/* Seasonal decoration for the screen and the guest page: "kerst" (snow, a string of lights, a Santa hat on the logo)
   and "oudnieuw" (fireworks, gold lights, a party hat). The Hub decides which one (dashboard: Feest > Decoratie, or
   automatically in the holiday weeks) and the pages call Decor.set(name); "" removes it again.
   ?kerst or ?oudnieuw in the address forces one, for a preview. */
const Decor = (() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const forced = (location.search.match(/[?&](kerst|oudnieuw)\b/) || [])[1] || null;
  let now = "", raf = 0;

  document.head.insertAdjacentHTML("beforeend", `<style>
    #decor-lights { position: fixed; inset: 0 0 auto 0; height: 9vmin; z-index: 9000; pointer-events: none; }
    #decor-lights .b { animation: decor-twinkle 1.6s ease-in-out infinite alternate; }
    #decor-lights .b:nth-child(3n) { animation-delay: -.5s; } #decor-lights .b:nth-child(3n+1) { animation-delay: -1.1s; }
    @keyframes decor-twinkle { from { opacity: .35; filter: none; } to { opacity: 1; filter: drop-shadow(0 0 .6vmin currentColor); } }
    #decor-sky { position: fixed; inset: 0; z-index: 8999; pointer-events: none; }
    .decor-host { position: relative; display: inline-block; }
    .decor-hat { position: absolute; width: 46%; left: 52%; top: -26%; transform: rotate(18deg); pointer-events: none; }
    .decor-hat.party { width: 34%; left: 58%; top: -34%; }
    @media (prefers-reduced-motion: reduce) { #decor-lights .b { animation: none; } }
  </style>`);

  const THEMES = {
    kerst: {
      bulbs: ["#ff4d4d", "#ffd166", "#57cc99", "#f8f9fa"],
      hat: `<svg class="decor-hat" viewBox="0 0 100 80"><path d="M8 62 C30 20 60 0 86 14 C74 22 70 40 74 60 Z" fill="#d62828"/>`
        + `<rect x="2" y="56" width="80" height="16" rx="8" fill="#fff"/><circle cx="88" cy="14" r="10" fill="#fff"/></svg>`,
    },
    oudnieuw: {
      bulbs: ["#ffd166", "#f8f9fa", "#e9c46a", "#cdb4db"],
      hat: `<svg class="decor-hat party" viewBox="0 0 60 90"><path d="M30 6 L54 82 H6 Z" fill="#ffd166"/>`
        + `<path d="M18 44 L42 44 L46 58 L14 58 Z M10 70 L50 70 L54 82 L6 82 Z" fill="#8338ec"/>`
        + `<circle cx="30" cy="6" r="6" fill="#ff006e"/></svg>`,
    },
  };

  function lights(colors) {
    const n = 22;
    let bulbs = "", wire = "M0 18";
    for (let i = 0; i < n; i++) {
      const x = (i + .5) * (1000 / n), y = 18 + 22 * Math.sin(Math.PI * ((x % 250) / 250));
      bulbs += `<g class="b" style="color:${colors[i % colors.length]}"><rect x="${x - 3}" y="${y - 2}" width="6" height="6" rx="1" fill="#2b2b2b"/>`
        + `<ellipse cx="${x}" cy="${y + 12}" rx="6" ry="10" fill="currentColor"/></g>`;
    }
    for (let x = 0; x < 1000; x += 250) wire += ` Q${x + 125} 62 ${x + 250} 18`;
    return `<svg id="decor-lights" viewBox="0 0 1000 80" preserveAspectRatio="none"><path d="${wire}" fill="none" stroke="#1d2b1f" stroke-width="2.5"/>${bulbs}</svg>`;
  }

  // Snow: soft flakes falling. Fireworks: now and then a burst of sparks that fall and fade.
  function sky(kind) {
    const cv = document.createElement("canvas");
    cv.id = "decor-sky";
    document.body.append(cv);
    const g = cv.getContext("2d");
    let W, H, flakes, sparks = [], next = 0;
    const size = () => {
      W = cv.width = innerWidth; H = cv.height = innerHeight;
      const count = Math.round(Math.min(140, W * H / 14000));
      flakes = Array.from({ length: count }, () => ({ x: Math.random() * W, y: Math.random() * H,
        r: 1 + Math.random() * 3, s: .3 + Math.random() * .9, d: Math.random() * 6.28 }));
    };
    size();
    addEventListener("resize", size);
    const burst = () => {
      const x = W * (.15 + Math.random() * .7), y = H * (.12 + Math.random() * .35);
      const hue = [45, 330, 200, 280, 0][Math.floor(Math.random() * 5)], n = 50 + Math.floor(Math.random() * 30);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.28, v = (2 + Math.random() * 3) * Math.min(W, H) / 700;
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, hue });
      }
    };
    const draw = (t) => {
      g.clearRect(0, 0, W, H);
      if (kind === "kerst") {
        g.fillStyle = "rgba(255,255,255,.8)";
        g.beginPath();
        for (const f of flakes) {
          if (!calm) {
            f.y += f.s; f.d += .01; f.x += Math.sin(f.d) * .4;
            if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
          }
          g.moveTo(f.x + f.r, f.y);
          g.arc(f.x, f.y, f.r, 0, 6.28);
        }
        g.fill();
      } else {
        if (!calm && t > next) { burst(); next = t + 900 + Math.random() * 1600; }
        g.globalCompositeOperation = "lighter";
        for (const s of sparks) {
          s.x += s.vx; s.y += s.vy; s.vy += .03; s.vx *= .985; s.vy *= .985; s.life -= .009;
          const r = (1.2 + 2 * s.life) * Math.min(W, H) / 700;
          g.fillStyle = `hsla(${s.hue} 100% 70% / ${Math.max(0, s.life)})`;
          g.beginPath(); g.arc(s.x, s.y, r, 0, 6.28); g.fill();
        }
        g.globalCompositeOperation = "source-over";
        sparks = sparks.filter((s) => s.life > 0);
      }
      if (!calm) raf = requestAnimationFrame(draw);
    };
    if (calm && kind !== "kerst") { next = Infinity; burst(); burst(); for (let i = 0; i < 40; i++) draw(0); } else draw(0);
    return () => removeEventListener("resize", size);
  }

  let unsky = null;
  function clear() {
    cancelAnimationFrame(raf);
    if (unsky) unsky();
    unsky = null;
    document.querySelectorAll("#decor-lights, #decor-sky, .decor-hat").forEach((e) => e.remove());
    document.body.classList.remove("decor-kerst", "decor-oudnieuw");
  }

  function set(name) {
    name = forced || (THEMES[name] ? name : "");
    if (name === now) return;
    now = name;
    clear();
    if (!name) return;
    const th = THEMES[name];
    document.body.classList.add("decor-" + name);
    document.body.insertAdjacentHTML("beforeend", lights(th.bulbs));
    // A hat on the logo of the splash (screen and guest page).
    for (const logo of document.querySelectorAll("#splash svg.logo, #splash svg.mark")) {
      let host = logo.parentElement;
      if (!host.classList.contains("decor-host")) {
        host = document.createElement("span");
        host.className = "decor-host";
        logo.replaceWith(host);
        host.append(logo);
      }
      host.insertAdjacentHTML("beforeend", th.hat);
    }
    unsky = sky(name);
  }

  if (forced) set(forced);
  return { set };
})();
