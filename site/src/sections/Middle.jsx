// "Wat je ziet" (the screen, explained while pinned), the features and the Hub.
import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "../lib/motion.js";
import SpotlightCard from "../components/reactbits/SpotlightCard/SpotlightCard.jsx";
import ScrollReveal from "../components/reactbits/ScrollReveal/ScrollReveal.jsx";
import ShinyText from "../components/reactbits/ShinyText/ShinyText.jsx";
import Pic from "../components/Pic.jsx";
import { MicVocal, QrCode, Sunset, ListMusic, PartyPopper, Lock, Music, MessageSquareText, Coffee, Wifi, Users, Server,
  Compass, Images, Lightbulb, AudioWaveform, CalendarHeart,
  SlidersHorizontal, Gamepad2, ThumbsDown, Gauge, RefreshCw } from "lucide-react";

const SPOTS = [
  { box: [3.9, 5.4, 25.9, 58.3], title: "Wat er speelt",
    text: "De hoes, titel en artiest, groot in beeld. De hoes kleurt de hele achtergrond, en bij elk nieuw nummer draait hij zo in beeld." },
  { box: [32.3, 26.9, 39, 29.6], title: "De songtekst, in de maat",
    text: "De regel die nu gezongen wordt staat groot in het midden. Teksten komen van lrclib.net: gratis, zonder account." },
  { box: [3.9, 66.6, 25.9, 27.6], title: "Hierna",
    text: "Onder de balk, als glas over de hoes: één nummer als pil, of de komende 3 met hun hoes in een rondje. Begint het volgende nummer, dan schuift de lijst door. Loopt er een stemming, dan staat hier de stemkaart, en speelt er muziekbingo, dan een pil met de stand." },
  { box: [62.8, 76.4, 34.6, 21.1], title: "Eén QR-code voor iedereen",
    text: "Vrienden scannen en doen mee met de Jam. Staan de feestspellen aan, dan zegt de kaart precies wat scannen doet." },
];

export function Explain() {
  const root = useRef(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const spots = gsap.utils.toArray(".hotspot");
      const items = gsap.utils.toArray(".explain-item");
      const dots = gsap.utils.toArray(".explain-dots i");
      const tl = gsap.timeline({
        defaults: { ease: "power2.out", duration: 0.5 },
        scrollTrigger: {
          trigger: ".explain-pin", start: "top top", end: () => "+=" + window.innerHeight * 3, pin: true, scrub: 0.8,
          // The dots follow the scroll position directly (not the eased timeline), so they never disagree.
          onUpdate: (self) => {
            const on = Math.min(spots.length - 1, Math.floor(self.progress * spots.length));
            dots.forEach((d, i) => d.classList.toggle("on", i === on));
          },
        },
      });
      spots.forEach((spot, i) => {
        if (i > 0) {
          tl.to(spots[i - 1], { opacity: 0 }, `s${i}`)
            .to(items[i - 1], { opacity: 0, y: -24 }, `s${i}`);
        }
        tl.fromTo(spot, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1 }, i ? `s${i}+=0.2` : 0)
          .fromTo(items[i], { opacity: 0, y: 30 }, { opacity: 1, y: 0 }, i ? `s${i}+=0.25` : 0.05)
          .to({}, { duration: 0.6 });
      });
    });
    mm.add("(prefers-reduced-motion: reduce)", () => {
      gsap.set(".explain-item", { position: "static", opacity: 1, marginBottom: 24 });
    });
  }, { scope: root });

  return (
    <section ref={root} className="explain" aria-labelledby="explain-title">
      <div className="explain-pin">
        <div className="wrap explain-grid">
          <div className="shot">
            <Pic name="screen" width="1600" height="900" alt="" />
            {SPOTS.map((s, i) => (
              <div key={i} className="hotspot" style={{ left: `${s.box[0]}%`, top: `${s.box[1]}%`, width: `${s.box[2]}%`, height: `${s.box[3]}%` }}>
                <b>{i + 1}</b>
              </div>
            ))}
          </div>
          <div>
            <span className="eyebrow" id="explain-title">Wat je ziet</span>
            <div className="explain-items">
              {SPOTS.map((s, i) => (
                <div key={i} className="explain-item">
                  <span className="num">0{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              ))}
            </div>
            <div className="explain-dots" aria-hidden="true">{SPOTS.map((_, i) => <i key={i} />)}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

const FEATURES = [
  [MicVocal, "Meezingen", "De songtekst loopt regel voor regel mee. De regel die nu gezongen wordt staat groot in beeld."],
  [QrCode, "Jam-QR voor iedereen", "Vrienden scannen de code en zetten hun nummers in de wachtrij. Overslaan of het volume veranderen kunnen ze niet."],
  [Sunset, "Sfeer uit de hoes", "De hoes kleurt het hele scherm. Meldingen, de pauze en Hierna liggen er als glas overheen, in dezelfde kleuren."],
  [ListMusic, "Hierna in de wachtrij", "Iedereen ziet welke nummers eraan komen: één of drie, zoals jij wilt."],
  [PartyPopper, "Feestspellen", "Gasten kiezen het volgende nummer, spelen muziekbingo en Raad het nummer op hun telefoon, en sturen foto's naar het scherm. Aan het eind: de winnaar van de avond."],
  [AudioWaveform, "Golven zonder songtekst", "Heeft een nummer geen songtekst, dan bewegen er golven in de kleur van de hoes over het scherm."],
  [CalendarHeart, "Versiering voor elke feestdag", "Slingers en iets in de lucht voor kerst, oud & nieuw, Koningsdag, carnaval, Halloween en verjaardagen. Op oudejaarsavond telt elk scherm af naar middernacht, met vuurwerk."],
  [Lightbulb, "Je lampen doen mee", "Met Home Assistant krijgen je lampen de kleur van de hoes. Ze dimmen bij een pauze en knipperen bij bingo, de winnaar en middernacht."],
  [Lock, "Privé", "Geen account bij ons en geen tracking. Alles draait in je eigen netwerk, op je eigen Hub."],
];

export function Features() {
  const root = useRef(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.set(".feature-wrap", { opacity: 0, y: 50 });
      ScrollTrigger.batch(".feature-wrap", {
        start: "top 88%",
        onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.09, overwrite: true }),
      });
      gsap.from(".features-head > *", { y: 30, opacity: 0, stagger: 0.1, duration: 0.9, ease: "power3.out",
        scrollTrigger: { trigger: ".features-head", start: "top 85%" } });
    });
  }, { scope: root });

  return (
    <section ref={root} id="functies">
      <div className="wrap center sec-head features-head">
        <span className="eyebrow">Functies</span>
        <h2>Alles wat een feest nodig heeft</h2>
        <p className="lead">Geen telefoon die rondgaat. Iedereen ziet wat er speelt, zingt mee en kiest zelf het volgende nummer.</p>
      </div>
      <div className="wrap features">
        {FEATURES.map(([Icon, title, text]) => (
          <div key={title} className="feature-wrap">
            <SpotlightCard className="feature" spotlightColor="rgba(255, 78, 138, 0.22)" theme="dark">
              <div className="icon" aria-hidden="true"><Icon size={30} strokeWidth={1.75} /></div>
              <h3>{title}</h3>
              <p>{text}</p>
            </SpotlightCard>
          </div>
        ))}
      </div>
    </section>
  );
}

// The Hub's dashboard, in the groups the dashboard itself has.
const HUB = [
  ["Muziek en schermen", [
    [Music, "Muziek bedienen", "Vorige, pauze, volgende en het volume, op welk apparaat je Spotify ook speelt. Koppel tot vijf accounts en kies met één tik wie de muziek levert."],
    [Users, "Eén Jam-link", "Eén keer plakken, en elk scherm in huis toont dezelfde QR-code. Werkt de link niet meer, dan haalt de Hub hem weg."],
    [MessageSquareText, "Meldingen", "“De pizza's zijn er!” groot op de schermen die je kiest, zo lang als jij wilt."],
    [SlidersHorizontal, "Scherm & songtekst", "Hoeveel nummers Hierna toont, songteksten aan of uit, en later tonen als ze voorlopen op je speakers."],
  ]],
  ["Het feest", [
    [Gamepad2, "Spellen", "Raad het nummer, Stem het volgende nummer en Muziekbingo, met een tussenstand en de winnaar van de avond."],
    [Images, "Berichten & foto's", "Gasten sturen een berichtje met foto. Jij keurt het goed, en het fotoalbum zet je als slideshow op de schermen."],
    [ThumbsDown, "Skip-stemmen", "Gasten stemmen een nummer weg: bij een vast aantal stemmen, of als meer dan de helft van je gasten het wil."],
    [Coffee, "Korte pauze", "Een aftelklok op alle schermen voor de speech of het eten. De muziek pauzeert en gaat daarna vanzelf verder."],
  ]],
  ["Sfeer in huis", [
    [CalendarHeart, "Decoratie", "Versiering voor kerst, oud & nieuw met aftellen, Koningsdag, carnaval, Halloween en verjaardagen. Vanzelf, of zelf gekozen."],
    [Lightbulb, "Lampen via Home Assistant", "Je lampen in de kleur van de hoes. Ze dimmen bij een pauze, knipperen bij de winnaar en staan na Uit weer zoals ervoor."],
    [Wifi, "Gasten-wifi", "Een QR-code op de schermen: één scan en je gasten zitten op je gastennetwerk."],
  ]],
  ["Beheer", [
    [Gauge, "De avond in één oogopslag", "Bovenaan: wat er speelt, hoeveel schermen en gasten er zijn, en berichten en foto's die wachten."],
    [Compass, "Uitleg en eigen PIN", "Een rondleiding langs alles, Aan de slag tot alles klaarstaat, en een PIN die alleen jij kent."],
    [RefreshCw, "Updates", "Op een server meldt de Hub zelf dat er een nieuwe versie is: één klik op Bijwerken, en wat er nieuw is zie je meteen."],
    [Server, "Ook op een server", <>Een Linux-server (systemd of Docker) of Proxmox, met één commando. Elke browser of tv opent het scherm op <code>/scherm/</code>.</>],
  ]],
];

export function Hub() {
  const root = useRef(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // The dashboard scrolls inside its browser window while the page scrolls past it.
      const view = root.current.querySelector(".browser-view");
      const pic = view.querySelector("picture");
      gsap.fromTo(pic, { y: 0 }, {
        y: () => Math.min(0, view.clientHeight - pic.offsetHeight), ease: "none",
        scrollTrigger: { trigger: ".hub-list", start: "top 60%", end: "bottom 80%", scrub: 1, invalidateOnRefresh: true },
      });
      gsap.from(".browser", { y: 80, rotate: -2, opacity: 0, duration: 1.2, ease: "power3.out",
        scrollTrigger: { trigger: ".hub-grid", start: "top 80%" } });
      gsap.set(".hub-group > *", { opacity: 0, x: 40 });
      ScrollTrigger.batch(".hub-group > *", { start: "top 88%",
        onEnter: (els) => gsap.to(els, { opacity: 1, x: 0, duration: 0.7, ease: "power3.out", stagger: 0.08, overwrite: true }) });
      gsap.from(".notice-shot .frame", { scale: 0.88, opacity: 0, y: 60, duration: 1.1, ease: "power3.out",
        scrollTrigger: { trigger: ".notice-shot", start: "top 85%" } });
    });
  }, { scope: root });

  return (
    <section ref={root} id="hub" className="hub">
      <div className="wrap">
        <div className="center"><span className="eyebrow"><ShinyText text="De SpotiParty Hub" color="#a9bfab" shineColor="#ffffff" speed={3} /></span></div>
        <ScrollReveal baseOpacity={0.12} enableBlur blurStrength={6} baseRotation={2}>
          Eén dashboard op je telefoon voor het hele feest: de muziek en al je schermen, de spellen, berichten van je gasten, en de sfeer in huis tot je lampen aan toe.
        </ScrollReveal>
        <div className="hub-grid">
          <div className="browser">
            <div className="browser-bar"><i /><i /><i /><span>192.168.1.20:8770</span></div>
            <div className="browser-view">
              <Pic name="dashboard" width="1600" height="2800"
                alt="Het SpotiParty Hub-dashboard met wat er speelt, de schermen, Muziek bedienen en de Spotify Jam" />
            </div>
          </div>
          <div className="hub-list">
            {HUB.map(([group, items]) => (
              <div key={group} className="hub-group">
                <h3>{group}</h3>
                {items.map(([Icon, title, text]) => (
                  <div key={title} className="hub-item">
                    <span className="icon" aria-hidden="true"><Icon size={22} strokeWidth={1.75} /></span>
                    <div><b>{title}</b><span>{text}</span></div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <figure className="notice-shot">
          <div className="frame"><Pic name="notice" width="1600" height="900"
            alt="Een melding op het feestscherm: “De pizza's zijn er!” op een glazen kaart over de wazige hoes van het nummer" /></div>
          <figcaption>Eén tik in het dashboard, en de melding staat groot op elk scherm: als glas over de hoes die speelt.</figcaption>
        </figure>
      </div>
    </section>
  );
}
