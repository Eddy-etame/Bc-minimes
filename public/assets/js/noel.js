/* =====================================================================
   MINIMES · noel.js — les Offres de Noël 2026, et tout ce qui en dépend

   UNE constante décide de tout : NOEL_FIN. Elle est lue
     · au BUILD par les composants Astro (src/components/Noel*.astro) :
       un build lancé après cette heure ne publie plus rien de Noël ;
     · dans le NAVIGATEUR par le script de tête (NoelTete.astro), qui
       pose html[data-noel] tant que l'heure n'est pas passée : le CSS ne
       montre [data-noel-seul] que sous cet attribut. Le 31/12 à
       23 h 59 min 59 s, heure de Paris, tout s'efface sans nouveau build ;
     · par ce module, pour la roulette, la barre, le menu et le panneau.
   scripts/garde-noel.mjs fait tomber le build si la date est recopiée
   ailleurs avec une autre valeur.

   LES FAITS viennent de la boutique (/offre-noel et /api/products, relus
   le 14/12/2026) : noel-6-mois 149 € (le comptant 6 mois est à 250 €),
   noel-3-mois 99 € (le comptant 3 mois est à 150 €), badge et frais
   d'inscription compris, aucun prélèvement ensuite. Le prix barré est
   donc un vrai prix : celui qu'on paie le reste de l'année.
   ===================================================================== */

export const NOEL_FIN = "2026-12-31T23:59:59+01:00";
const FIN = Date.parse(NOEL_FIN);

/** Vrai tant que l'offre court. `t` permet de tester une autre heure. */
export const noelActif = (t = Date.now()) => t < FIN;

/* Le texte du bouton est imposé, mot pour mot, sur tout le réseau. */
export const BOUTON_NOEL = "JE PROFITE DES OFFRES DE NOËL";
export const INCLUS = "Badge et frais d’inscription inclus";

/* UTM : la source dit le site, le support dit l'endroit du clic. Le
   contenu dit, quand il y en a un, « pour moi » ou « cadeau ». */
const PAGE = "https://boutique.boxingcenter.fr/offre-noel";
export function lienNoel(support, contenu = "") {
  const q = new URLSearchParams({ utm_source: "boxe-toulouse.com", utm_medium: support, utm_campaign: "noel-2026" });
  if (contenu) q.set("utm_content", contenu);
  return `${PAGE}?${q}`;
}

/* Les deux formules, dans l'ordre imposé : six mois, puis trois. */
export const OFFRES_NOEL = [
  { cle: "noel-6", duree: "6 mois", prix: 149, barre: 250, eco: "101 € économisés, moins de 25 € par mois", mois: "moins de 25 € par mois" },
  { cle: "noel-3", duree: "3 mois", prix: 99, barre: 150, eco: "51 € économisés", mois: "33 € par mois" },
];

/** Le prix tel qu'on le voit (149, « € » collé, 250 barré) et tel qu'on
    l'entend : un lecteur d'écran dit « 149 euros au lieu de 250 euros ». */
/** L'économie qui saute aux yeux (Eddy, 15/12) : un tampon rouge « −101 € », l'équivalent mensuel en italique. */
export const ecoNoel = (o) => `<span class="noel-eco" aria-hidden="true"><b>−${o.barre - o.prix} €</b><i>${o.mois}</i></span>`;

export function prixNoel(o) {
  return `<span class="noel-prix"><span class="noel-prix__vu" aria-hidden="true"><b>${o.prix}</b><i>€</i><s>${o.barre} €</s></span><span class="sr-only">${o.prix} euros au lieu de ${o.barre} euros</span></span>`;
}

/* ---------------- le compte à rebours, au calendrier de Paris ------------
   « J-17 » le 14 décembre, « dernier jour » le 31. Le jour se lit à
   l'heure de Paris, pas à celle du téléphone : un visiteur à Montréal ne
   doit pas lire « J-1 » le 31 au soir. */
const JOUR_PARIS = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });
export function joursRestants(t = Date.now()) {
  const [j, m, a] = JOUR_PARIS.format(new Date(t)).split("/").map(Number);
  return Math.round((Date.UTC(2026, 11, 31) - Date.UTC(a, m - 1, j)) / 864e5);
}
export function compte(t = Date.now()) {
  const n = joursRestants(t);
  if (n <= 0) return { court: "dernier jour", long: "Dernier jour : l’offre s’arrête ce soir à minuit" };
  /* même base que « J-16 » et que la pendule : le 15 au soir, « 16 jours », pas 17 */
  return { court: `J-${n}`, long: n === 1 ? "Plus qu’un jour : demain soir, minuit" : `Plus que ${n} jours pour en profiter` };
}

/* Pages où rien ne s'ouvre tout seul : on y vient chercher une adresse,
   un horaire, un formulaire ou un texte légal. */
const PAGES_CALMES = new Set(["contact", "plannings", "mentions-legales"]);

/* LE BANDEAU DU HAUT : son HTML vient du build (NoelBandeau.astro), sa
   croix et son compte des jours du script de tête (NoelTete.astro), pour
   marcher aussi sur les pages qui ne chargent aucun module. */

/* ===================== LE PANNEAU DE LA ROULETTE =====================
   La roulette flottante reste le rappel discret de toujours. Ce qui
   change à Noël : une fois par 24 h, quand le visiteur a montré qu'il
   lit (45 % de la page, ou 12 s), ou qu'il s'apprête à partir (souris
   qui file vers la barre d'onglets, sur ordinateur), elle s'ouvre en
   grand — un panneau en bas d'écran sur téléphone (40 % au plus), une
   carte au centre sur ordinateur. Jamais au premier affichage, jamais
   sur une page de contact, de planning ou de mentions.
   <dialog> + showModal() : le reste de la page devient inerte (le focus
   ne peut pas en sortir), Échap ferme, le focus revient où il était. */
const CLE_PANNEAU = "bcm-noel-panneau";
const JOUR = 864e5;

function dejaVu() {
  try {
    const t = Number(localStorage.getItem(CLE_PANNEAU) || 0);
    return Date.now() - t < JOUR;
  } catch (e) {
    return true; /* sans mémoire, on ne peut pas promettre « une fois par jour » : on s'abstient */
  }
}
function marquerVu() {
  try { localStorage.setItem(CLE_PANNEAU, String(Date.now())); } catch (e) { /* rien */ }
}

/* l'échéancier 3x aux vraies dates (noel-saison.js) ; sans lui, la règle écrite */
const troisFois = () => (window.NoelEcheancier ? window.NoelEcheancier(149).join(", ") : "49,68 € aujourd’hui, puis 49,66 € à 30 et 60 jours");

function panneauHTML() {
  const c = compte();
  const lignes = OFFRES_NOEL.map((o) => `
      <li class="noel-pop__offre">
        <span class="noel-pop__duree">${o.duree}</span>
        ${prixNoel(o)}
        ${ecoNoel(o)}
      </li>`).join("");
  return `
    <button class="noel-pop__x" type="button" data-noel-fermer aria-label="Fermer les offres de Noël"><span aria-hidden="true">✕</span></button>
    <div class="noel-pop__visuel"><img src="/assets/img/noel/ring-sapin-640.webp" srcset="/assets/img/noel/ring-sapin-640.webp 640w, /assets/img/noel/ring-sapin-1200.webp 1200w" sizes="(max-width: 760px) 100vw, 1200px" width="1200" height="622" alt="" decoding="async" /></div>
    <div class="noel-pop__boite">
      <p class="noel-pop__kicker"><span aria-hidden="true">★</span> Offres de Noël · ${c.court}</p>
      <h2 class="noel-pop__titre" id="noel-pop-titre" data-pour-moi="Six mois de ring sous le sapin." data-cadeau="Offre-lui six mois de ring.">Six mois de ring sous le sapin.</h2>
      <div class="noel-pop__pour" role="radiogroup" aria-label="Pour qui ?">
        <button type="button" role="radio" aria-checked="true" data-pour="pour-moi">C’est pour moi</button>
        <button type="button" role="radio" aria-checked="false" data-pour="cadeau">Je l’offre</button>
      </div>
      <ul class="noel-pop__offres">${lignes}</ul>
      <p class="noel-pop__inclus">${INCLUS} · <span data-pour-moi="aucun prélèvement ensuite" data-cadeau="son badge l’attend à l’accueil">aucun prélèvement ensuite</span></p>
      <p class="noel-pop__3x">En 3x par carte, les 6 mois : ${troisFois()}</p>
      <a class="btn btn--lg btn--noel noel-pop__go" href="${lienNoel("popup", "pour-moi")}"><span>${BOUTON_NOEL}</span></a>
      <p class="noel-pop__pied">CB en une fois ou en 3x sans frais · PayPal en une fois, ou en 3x si ton compte est éligible.</p>
    </div>`;
}

function ouvrirPanneau(roulette) {
  if (document.querySelector("dialog.noel-pop")) return;
  const d = document.createElement("dialog");
  d.className = "noel-pop";
  /* la molette appartient au pop-up (17/12) : Lenis la laissait à la page, qui défilait derrière */
  d.setAttribute("data-lenis-prevent", "");
  d.setAttribute("aria-labelledby", "noel-pop-titre");
  d.setAttribute("aria-modal", "true");
  d.innerHTML = panneauHTML();
  document.body.appendChild(d);

  const go = d.querySelector(".noel-pop__go");
  const choisir = (pour) => {
    d.querySelectorAll("[data-pour]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.pour === pour)));
    const attr = pour === "cadeau" ? "data-cadeau" : "data-pour-moi";
    d.querySelectorAll("[data-cadeau]").forEach((el) => { el.textContent = el.getAttribute(attr); });
    go.setAttribute("href", lienNoel("popup", pour));
  };
  d.querySelectorAll("[data-pour]").forEach((b) => b.addEventListener("click", () => choisir(b.dataset.pour)));
  /* flèches gauche/droite dans le choix, comme tout groupe radio */
  d.querySelector(".noel-pop__pour").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const autre = d.querySelector('[data-pour][aria-checked="false"]');
    choisir(autre.dataset.pour); autre.focus(); e.preventDefault();
  });

  const fermer = () => { if (d.open) d.close(); };
  d.querySelector("[data-noel-fermer]").addEventListener("click", fermer);
  /* un clic hors de la boîte tombe sur le <dialog> lui-même (le voile) */
  d.addEventListener("click", (e) => { if (e.target === d) fermer(); });
  d.addEventListener("close", () => {
    window.BC?.lenis?.start();
    document.documentElement.classList.remove("noel-pop-ouvert");
    roulette?.classList.remove("is-hidden-noel");
    setTimeout(() => d.remove(), 400);
  });

  roulette?.classList.add("is-hidden-noel");
  /* noel-pop-vu : l'assistant ne se présente plus pendant cette visite */
  document.documentElement.classList.add("noel-pop-ouvert", "noel-pop-vu");
  window.BC?.lenis?.stop();
  d.showModal();
  /* le focus va au choix « pour qui », pas sur la croix : c'est la
     question qu'on pose ; la croix reste à un Tab arrière */
  d.querySelector('[data-pour="pour-moi"]')?.focus();
  marquerVu();
}

function armerPanneau(roulette) {
  const page = document.body.dataset.page || "";
  /* une page à formulaire reste calme — mais le formulaire de l'assistant ne compte pas : monté avant le
     pop-up, il l'empêchait de s'armer sur l'accueil, au hasard de l'ordre de chargement (17/12) */
  if (PAGES_CALMES.has(page) || [...document.querySelectorAll("form")].some((f) => !f.closest("#bcm-chat"))) return;
  if (dejaVu() || typeof HTMLDialogElement !== "function") return;

  let fait = false, minuterie = 0;
  /* un seul appel à la fois : ni par-dessus le menu, ni par-dessus
     l'assistant ou sa bulle, ni pendant qu'on tape */
  const occupe = () =>
    document.documentElement.classList.contains("is-menu-open") ||
    document.querySelector("#bcm-chat:not([hidden]), .bc-amorce") ||
    (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
  const declencher = () => {
    if (fait || !noelActif()) return;
    if (occupe()) return;             /* on retentera au prochain signal */
    fait = true;
    clearTimeout(minuterie);
    removeEventListener("scroll", auDefilement);
    document.removeEventListener("mouseout", alaSortie);
    ouvrirPanneau(roulette);
  };
  const auDefilement = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    if (h > 0 && scrollY / h >= 0.45) declencher();
  };
  const alaSortie = (e) => { if (!e.relatedTarget && e.clientY <= 0) declencher(); };

  minuterie = setTimeout(declencher, 12000);
  addEventListener("scroll", auDefilement, { passive: true });
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) document.addEventListener("mouseout", alaSortie);
}

/* ================== LA ROULETTE PASSE EN TENUE DE NOËL ===============
   Appelée par site.js : renvoie les offres de la roulette, Noël d'abord.
   Les deux abonnements de tous les jours suivent, dans leur ordre. */
export function offresRoulette(quotidiennes) {
  if (!noelActif()) return quotidiennes;
  const noel = OFFRES_NOEL.map((o) => ({
    price: `${o.prix}€`,
    barre: `${o.barre} €`,
    tag: o.duree.toUpperCase(),
    ruban: `Noël · ${o.duree}`,
    name: `Noël · ${o.duree}`,
    detail: `${o.barre} € d’habitude · badge inclus`,
    href: lienNoel("piege", o.cle),
    cta: "J’en profite",
    noel: true,
  }));
  /* Noël seul (Eddy, 15/12) : étudiant et adulte reviennent sur la roulette à minuit le 31 */
  return noel;
}

/** L'entrée de Noël dans la barre (un lien de plus, doré) et dans le menu
    (le bouton maison, en or) : rien après l'heure. */
/** LE BOUTON DE NOËL DES PAGES (17/12) : là où « Je m’inscris · 44,99€ » vendait l'adulte
    (cartes des activités, coachs, pied de page), le texte imposé et la page de Noël. */
export const ctaNoel = (contenu, cls = "") =>
  `<a class="btn btn--noel${cls ? " " + cls : ""}" data-noel-seul data-magnetic href="${lienNoel("cta", contenu)}"><span>${BOUTON_NOEL}</span></a>`;

export function boutonNav(ou) {
  if (!noelActif()) return "";
  /* la pilule de la barre : à Noël, elle remplace « Je m’inscris » (Eddy, 15/12) */
  if (ou === "action") return `<a class="btn btn--noel" href="${lienNoel("nav", "barre-action")}"><span>★ Noël · 6 mois 149 €</span></a>`;
  if (ou === "cta") return `<a class="btn nav__cta noel-pilule" href="${lienNoel("nav", "pilule")}" aria-label="Offre de Noël : 6 mois à 149 € au lieu de 250 €, 101 € de moins"><span class="noel-pilule__k" aria-hidden="true">★ Noël · 6 mois</span><b>149 €</b><em>−101 €</em></a>`;
  return ou === "menu"
    ? `<a class="btn btn--noel" href="${lienNoel("nav", "menu")}"><span>★ Offres de Noël</span></a>`
    : `<a class="nav__noel" href="${lienNoel("nav", "barre")}" aria-label="Offres de Noël"><span class="noel-nav__etoile" aria-hidden="true">★</span>Noël</a>`;
}

/* LA GARANTIE DU LETTRAGE (Eddy, 15/12, capture) : la carte de Noël allonge le
   texte du héros ; sur un téléphone court, « BOXING CENTER MINIMES » passait
   sous « Club de boxe à Toulouse ». On mesure, à chaque taille : le lettrage
   se cale entre la barre et le texte, et rapetisse s'il n'y tient pas. */
function caleLettrage() {
  const knock = document.querySelector(".hero-a__knock");
  const mot = knock && knock.querySelector(".hero__word");
  const texte = document.querySelector(".hero__kicker");
  const barre = document.querySelector(".nav");
  if (!knock || !mot || !texte) return;
  mot.style.scale = ""; mot.style.translate = "";
  /* le haut du texte SANS ses animations d'entrée (elles le décalent de 26 px pendant 2 s) */
  let haut0 = 0;
  for (let e = texte; e; e = e.offsetParent) haut0 += e.offsetTop;
  const m = mot.getBoundingClientRect();
  const haut = (barre ? barre.getBoundingClientRect().bottom : 0) + 10, bas = haut0 - scrollY - 14;
  if (m.bottom <= bas && m.top >= haut) return;
  /* le placement du lettrage change selon l'écran (centré au bureau, calé au tiers au téléphone) :
     on ne touche pas à sa mise en page, on le déplace et on le réduit par-dessus (translate, scale) */
  const k = Math.min(1, (bas - haut) / m.height);
  if (k < 1) mot.style.scale = String(Math.max(0.5, k));
  const m2 = mot.getBoundingClientRect();
  const dy = m2.bottom > bas ? bas - m2.bottom : m2.top < haut ? haut - m2.top : 0;
  if (dy) mot.style.translate = "0 " + Math.round(dy) + "px";
}

/** Point d'entrée, appelé par site.js une fois la roulette posée. */

/* FAQ (Eddy, 17/12 : « 2. yes ») — dans une réponse qui donne un prix courant (abonnement ou badge),
   l'offre de Noël passe devant : sa phrase se pose juste avant la phrase du prix, la réponse reste
   entière, et la phrase s'efface d'elle-même à minuit le 31 ([data-noel-seul]). */
const PHRASE_FAQ = `Jusqu’au 31 décembre, le gong de Noël sonne avant : <a class="noel-lien" href="${lienNoel("faq")}" target="_blank" rel="noopener"><strong>149 € pour six mois</strong></a> au lieu de 250 €, <a class="noel-lien" href="${lienNoel("faq")}" target="_blank" rel="noopener"><strong>99 € pour trois</strong></a> au lieu de 150 €, réglés une fois, badge d’accès et inscription dedans.`;
function faqNoel() {
  const PRIX = /(36|44|34)[,.]99/;
  const poser = () => document.querySelectorAll(".faq details, .dp-faq details, details.faq, .faq > section, .faq__item").forEach((d) => {
    if (d.querySelector(".noel-faq")) return;
    const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement && n.parentElement.closest("summary, h3, .faq__q") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const m = PRIX.exec(n.data);
      if (!m) continue;
      /* le début de la phrase du prix ; si elle renvoie à la précédente (« Elle ouvre le tarif… »), on remonte
         d'une phrase : la phrase de Noël ne coupe jamais un pronom de ce qu'il désigne */
      const bord = (x) => Math.max(x.lastIndexOf(". "), x.lastIndexOf("? "), x.lastIndexOf("! "));
      let k = bord(n.data.slice(0, m.index));
      while (k >= 0 && /^(?:(?:Elles?|Ils?|Celle|Celui|Ceux|Cela|Ce)\b|C[’'])/.test(n.data.slice(k + 2))) k = bord(n.data.slice(0, k));
      const suite = k < 0 ? n : n.splitText(k + 2);
      const s = document.createElement("span");
      s.className = "noel-phrase noel-faq";
      s.setAttribute("data-noel-seul", "");
      s.innerHTML = PHRASE_FAQ + " ";
      suite.parentNode.insertBefore(s, suite);
      break;
    }
  });
  poser();
  addEventListener("load", poser);
  document.querySelectorAll(".faq, .dp-faq").forEach((z) => new MutationObserver(poser).observe(z, { childList: true, subtree: true }));
}
export function monterNoel({ roulette } = {}) {
  if (!noelActif()) {
    document.documentElement.removeAttribute("data-noel");
    return;
  }
  armerPanneau(roulette);
  faqNoel();
  caleLettrage();
  addEventListener("resize", caleLettrage);
  addEventListener("load", () => { caleLettrage(); setTimeout(caleLettrage, 2600); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(caleLettrage);
  const inner = document.querySelector(".hero__inner");
  if (inner && "ResizeObserver" in window) new ResizeObserver(caleLettrage).observe(inner);
  /* une offre à la fois sous les yeux : la roue flottante cède la place tant que la carte de Noël du héros est à l'écran
     (sur un petit téléphone, elle couvrait son bouton) */
  const carte = document.querySelector(".noel-hero");
  if (carte && "IntersectionObserver" in window) {
    new IntersectionObserver((es) => {
      /* un drapeau sur <html> : la roue peut se monter APRÈS ce premier constat, la règle la rattrape */
      document.documentElement.toggleAttribute("data-noel-carte-vue", es.some((e) => e.isIntersecting));
    }, { threshold: 0.2 }).observe(carte);
  }
  /* la nuit tombe sur le 31 pendant que la page est ouverte : on éteint */
  const reste = FIN - Date.now();
  if (reste < 2 ** 31 - 1) setTimeout(() => {
    document.documentElement.removeAttribute("data-noel");
    document.documentElement.setAttribute("data-noel-fini", "");
  }, reste + 1000);
}

/* ===================== LES GRILLES DE PRIX : NOËL D'ABORD ==============
   /tarifs/ (tarifs.js), l'accueil (home.js) et la cuisson du build
   (cuire-pages.mjs) prennent ces deux cartes en tête, devant l'étudiant
   et l'adulte. Chaque carte mène à la page de Noël de la boutique. */
export const CARTES_NOEL = [
  { ...OFFRES_NOEL[0], nom: "Noël · 6 mois", accroche: "Six mois de ring, réglés une fois, sans rien derrière", items: ["Cours illimités, toutes disciplines", "Les 5 salles du réseau", "Badge et frais d’inscription inclus", "Aucun prélèvement ensuite"] },
  { ...OFFRES_NOEL[1], nom: "Noël · 3 mois", accroche: "Trois mois pour savoir si le ring te tient", items: ["Cours illimités, toutes disciplines", "Les 5 salles du réseau", "Badge et frais d’inscription inclus", "Aucun prélèvement ensuite"] },
];
export const cartesNoel = () => (noelActif() ? CARTES_NOEL : []);
/* LA VITRINE DES DEUX AFFICHES (Eddy, 17/12 au soir : « now applicable to all the websites ») — au-dessus du
   bouton de l'assistant, le bloc du prix de l'affiche (le talon) grandit en affiche entière, six mois puis trois,
   et redevient talon ; jamais pendant que l'assistant est ouvert (public/assets/js/noel-vitrine.js). */
if (typeof document !== "undefined" && noelActif()) {
  window.NOEL_VITRINE = { fin: NOEL_FIN, source: "boxe-toulouse.com", images: "/assets/img/noel/vitrine/", ancre: ".promo-wheel:not(.promo-wheel--inline)", efface: ".promo-wheel:not(.promo-wheel--inline)", talon: false, chat: "#bcm-chat:not([hidden]), .bc-amorce",
    muet: () => !!(window.NOEL_SAISON && window.NOEL_SAISON.muet && window.NOEL_SAISON.muet()) };
  if (!document.querySelector('link[href*="noel-vitrine.css"]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/assets/css/noel-vitrine.css?v=3"; document.head.appendChild(l); }
  if (!document.querySelector('script[src*="noel-vitrine.js"]')) { const s = document.createElement("script"); s.src = "/assets/js/noel-vitrine.js?v=3"; s.defer = true; document.head.appendChild(s); }
}
