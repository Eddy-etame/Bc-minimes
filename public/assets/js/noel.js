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
  { cle: "noel-6", duree: "6 mois", prix: 149, barre: 250, eco: "101 € économisés, moins de 25 € par mois" },
  { cle: "noel-3", duree: "3 mois", prix: 99, barre: 150, eco: "51 € économisés" },
];

/** Le prix tel qu'on le voit (149, « € » collé, 250 barré) et tel qu'on
    l'entend : un lecteur d'écran dit « 149 euros au lieu de 250 euros ». */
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
        <span class="noel-pop__eco">${o.eco}</span>
      </li>`).join("");
  return `
    <button class="noel-pop__x" type="button" data-noel-fermer aria-label="Fermer les offres de Noël"><span aria-hidden="true">✕</span></button>
    <div class="noel-pop__visuel"><img src="/assets/img/noel/ring-sapin-640.webp" srcset="/assets/img/noel/ring-sapin-640.webp 640w, /assets/img/noel/ring-sapin-1200.webp 1200w" sizes="540px" width="640" height="332" alt="" decoding="async" /></div>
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
      <p class="noel-pop__pied">CB en une fois ou en 3x sans frais · PayPal en une fois, ou en 3x si ton compte est éligible. <a href="/tarifs/">Sans engagement : étudiant 36,99 €, adulte 44,99 €</a></p>
    </div>`;
}

function ouvrirPanneau(roulette) {
  if (document.querySelector("dialog.noel-pop")) return;
  const d = document.createElement("dialog");
  d.className = "noel-pop";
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
    document.documentElement.classList.remove("noel-pop-ouvert");
    roulette?.classList.remove("is-hidden-noel");
    setTimeout(() => d.remove(), 400);
  });

  roulette?.classList.add("is-hidden-noel");
  /* noel-pop-vu : l'assistant ne se présente plus pendant cette visite */
  document.documentElement.classList.add("noel-pop-ouvert", "noel-pop-vu");
  d.showModal();
  /* le focus va au choix « pour qui », pas sur la croix : c'est la
     question qu'on pose ; la croix reste à un Tab arrière */
  d.querySelector('[data-pour="pour-moi"]')?.focus();
  marquerVu();
}

function armerPanneau(roulette) {
  const page = document.body.dataset.page || "";
  if (PAGES_CALMES.has(page) || document.querySelector("form")) return;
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
  return noel.concat(quotidiennes);
}

/** L'entrée de Noël dans la barre (un lien de plus, doré) et dans le menu
    (le bouton maison, en or) : rien après l'heure. */
export function boutonNav(ou) {
  if (!noelActif()) return "";
  return ou === "menu"
    ? `<a class="btn btn--noel" href="${lienNoel("nav", "menu")}"><span>★ Offres de Noël</span></a>`
    : `<a class="nav__noel" href="${lienNoel("nav", "barre")}" aria-label="Offres de Noël"><span class="noel-nav__etoile" aria-hidden="true">★</span>Noël</a>`;
}

/** Point d'entrée, appelé par site.js une fois la roulette posée. */
/* ======================= LA CLOCHE DU DERNIER ROUND =======================
   Le berceau a trois rings ; au-dessus de l'accueil, sa cloche de ring pend
   aux cordes enrubannées (le cadre de noel-saison.js), nouée d'un ruban
   rouge et d'une étoile d'or. On la frappe : elle se balance et sonne (une
   cloche de bronze synthétisée, rien à télécharger). Trois coups, c'est le
   gong du round : « Dernier round ! » — les étoiles jaillissent et les
   offres de Noël s'ouvrent. Un vrai bouton : clavier, lecteur d'écran. */
function monterCloche(roulette) {
  const hero = document.querySelector(".hero[data-hero]");
  if (!hero || hero.querySelector(".bm-cloche")) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "noel-objet bm-cloche";
  b.setAttribute("data-noel-seul", "");
  b.setAttribute("aria-label", "Sonner la cloche du dernier round — trois coups ouvrent les offres de Noël");
  b.innerHTML = `<span class="bm-cloche__fil" aria-hidden="true"></span>
    <svg class="bm-cloche__svg" viewBox="0 0 64 72" aria-hidden="true">
      <defs><radialGradient id="bmLaiton" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#fff1c2"/><stop offset=".3" stop-color="#e9b84f"/><stop offset=".72" stop-color="#a8701f"/><stop offset="1" stop-color="#5e3a0c"/></radialGradient></defs>
      <path d="M32 11C22 3 13 8 19 13c4 3 9 0 13-2 4 2 9 5 13 2 6-5-3-10-13-2z" fill="#e8001c"/>
      <path d="M30 12l-5 11 3-1 3-9zm4 0l5 11-3-1-3-9z" fill="#a80014"/>
      <path d="M10 54c0-22 10-34 22-34s22 12 22 34z" fill="url(#bmLaiton)"/>
      <rect x="6" y="54" width="52" height="6" rx="3" fill="#7a4d12"/>
      <ellipse cx="23" cy="33" rx="4.5" ry="9" fill="#fff6d8" opacity=".5" transform="rotate(-20 23 33)"/>
      <circle class="bm-cloche__battant" cx="32" cy="64" r="5" fill="#26262b"/>
      <path d="M32 1.5l1.6 3.6 3.9.4-2.9 2.6.8 3.9-3.4-2-3.4 2 .8-3.9-2.9-2.6 3.9-.4z" fill="#f2b24a"/>
    </svg>
    <span class="bm-cloche__bulle" aria-hidden="true">Frappe-moi</span>`;
  hero.appendChild(b);
  const place = () => {
    const nav = document.querySelector(".nav");
    if (!nav) return;
    const haut = nav.getBoundingClientRect().bottom + 13 - hero.getBoundingClientRect().top;
    b.style.top = `${Math.max(0, Math.round(haut))}px`;
  };
  place();
  addEventListener("resize", place);
  let coups = 0, minuterie = 0;
  b.addEventListener("click", () => {
    coups++;
    clearTimeout(minuterie);
    minuterie = setTimeout(() => { coups = 0; b.classList.remove("is-pret"); }, 3200);
    b.classList.remove("is-frappe"); void b.offsetWidth; b.classList.add("is-frappe");
    const r = b.querySelector("svg").getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height * 0.7;
    if (coups < 3) {
      window.NoelSon?.cloche(1);
      window.NoelEclat?.(x, y, 10);
      b.querySelector(".bm-cloche__bulle").textContent = coups === 1 ? "Encore deux" : "Encore un";
      b.classList.add("is-pret");
      return;
    }
    coups = 0;
    window.NoelSon?.cloche(3);
    window.NoelEclat?.(x, y, 40);
    b.querySelector(".bm-cloche__bulle").textContent = "Dernier round !";
    b.classList.add("is-gong");
    setTimeout(() => { b.classList.remove("is-gong", "is-pret"); b.querySelector(".bm-cloche__bulle").textContent = "Frappe-moi"; ouvrirPanneau(roulette, true); }, 1100);
  });
}

export function monterNoel({ roulette } = {}) {
  if (!noelActif()) {
    document.documentElement.removeAttribute("data-noel");
    return;
  }
  armerPanneau(roulette);
  monterCloche(roulette);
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
