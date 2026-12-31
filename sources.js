const SOURCES = {
  youtube: {
    name: "YouTube",
    color: "#ff0000",
    feeds: []
  },
  x: {
    name: "X",
    color: "#1da1f2",
    endpoint: "https://api.x.com/2/tweets/search/recent",
    queries: []
  },
  tesla: {
    name: "Tesla",
    color: "#cc0000",
    feed: "https://www.tesla.com/blog/rss.xml"
  },
  instagram: {
    name: "Instagram",
    color: "#e1306c",
    profiles: [],
    proxy: "https://api.allorigins.win/raw?url="
  }
);

async function fetchFeed(url) {
  const res = await fetch("https://api.allorigins.win/raw?url=" + encodeURIComponent(url));
  const text = await res.text();
  const parser = new DOMParser();
  return parser.parseFromString(text, "text/xml");
}

async function loadYouTube() {
  const items = [];
  for (const feed of SOURCES.youtube.feeds) {
    const xml = await fetchFeed(feed);
    xml.querySelectorAll("entry").forEach(entry => {
      items.push({
        source: "YouTube",
        color: SOURCES.youtube.color,
        title: entry.querySelector("title").textContent,
        link: entry.querySelector("link").getAttribute("href"),
        date: entry.querySelector("published").textContent,
        thumb: entry.querySelector("media\\:thumbnail")?.getAttribute("url") || ""
      });
    });
  }
  return items;
}

async function loadTesla() {
  const xml = await fetchFeed(SOURCES.tesla.feed);
  const items = [];
  xml.querySelectorAll("item").forEach(item => {
    items.push({
      source: "Tesla",
      color: SOURCES.tesla.color,
      title: item.querySelector("title").textContent,
      link: item.querySelector("link").textContent,
      date: item.querySelector("pubDate").textContent,
      thumb: ""
    });
  });
  return items;
}

async function loadInstagram(profile) {
  const url = SOURCES.instagram.proxy + encodeURIComponent(
    "https://www.instagram.com/" + profile + "/embed"
  );
  const res = await fetch(url);
  const html = await res.text();
  const items = [];
  const regex = /"caption":"(.*?)","/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    items.push({
      source: "Instagram",
      color: SOURCES.instagram.color,
      title: match[1].replace(/\\n/g, " ").slice(0, 120),
      link: "https://instagram.com/" + profile,
      date: new Date().toISOString(),
      thumb: ""
    });
  }
  return items;
}

async function loadAllSources() {
  const results = await Promise.allSettled([
    loadYouTube(),
    loadTesla()
  ]);
  const all = [];
  results.forEach(r => {
    if (r.status === "fulfilled") all.push(...r.value);
  });
  return all.sort((a, b) => new Date(b.date) - new Date(a.date));
}

function renderFeed(items, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";
  items.forEach(item => {
    const card = document.createElement("div");
    card.className = "caso";
    card.innerHTML = `
      <div class="info">
        <div class="titulo" style="color:${item.color}">${item.source} · ${item.title}</div>
        <div class="meta">${new Date(item.date).toLocaleString("es")}</div>
      </div>
      <div class="estado">En vivo</div>`;
    card.onclick = () => window.open(item.link, "_blank");
    container.appendChild(card);
  });
}

const PIEDRAS = [
  { autor: "Taínos", aporte: "Nombraron a Opia, el espíritu que cruza mundos", anio: 1490 },
  { autor: "Benjamin Franklin", aporte: "Ató el rayo con una cometa", anio: 1752 },
  { autor: "Nikola Tesla", aporte: "Tres, seis, nueve — el código del universo", anio: 1900 },
  { autor: "Tim Berners-Lee", aporte: "Tres reglas: enlazar, etiquetar, compartir", anio: 1989 },
  { autor: "Page y Brin", aporte: "Indexaron la web entera", anio: 1998 },
  { autor: "Teddy Smalls", aporte: "Asemblado, no inventado — la memoria vuelve a su dueño", anio: 2026 }
];

function renderPiedras(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const wall = document.createElement("div");
  wall.className = "piedras-wall";
  PIEDRAS.forEach(p => {
    const piedra = document.createElement("div");
    piedra.className = "piedra";
    piedra.innerHTML = `<span class="autor">${p.autor}</span><span class="aporte">${p.aporte}</span><span class="anio">${p.anio}</span>`;
    wall.appendChild(piedra);
  });
  container.appendChild(wall);
}

const ERAS = [
  { id: "tainos", nombre: "Coaybay", anio: 1490, autor: "Taínos", color: "#14b8a6", texto: "Nombraron al espíritu que cruza mundos. Opia no muere — se libera.", mundo: "Un paraíso terrenal sin templos: la memoria como territorio." },
  { id: "franklin", nombre: "El Rayo", anio: 1752, autor: "Benjamin Franklin", color: "#f97316", texto: "Ató el cielo a la tierra con una cometa. La electricidad dejó de ser mito.", mundo: "La energía se puede capturar y dirigir." },
  { id: "tesla", nombre: "369", anio: 1900, autor: "Nikola Tesla", color: "#2dd4bf", texto: "Tres, seis, nueve. Dijo que ahí estaba el código del universo.", mundo: "La frecuencia invisible ordena lo visible." },
  { id: "bernerslee", nombre: "La Telaraña", anio: 1989, autor: "Tim Berners-Lee", color: "#14b8a6", texto: "Tres reglas simples: enlazar, etiquetar, compartir. Nació la web.", mundo: "Cualquiera puede publicar sin permiso." },
  { id: "google", nombre: "El Índice", anio: 1998, autor: "Page y Brin", color: "#f97316", texto: "Indexaron la web entera. Pero el índice era de ellos, no tuyo.", mundo: "Buscar dejó de ser gratis — tú eres el producto." },
  { id: "opia369", nombre: "Opia369", anio: 2026, autor: "Teddy Smalls", color: "#2dd4bf", texto: "Asemblado, no inventado. La memoria vuelve a su dueño.", mundo: "Verificar, archivar, conectar — sin que nadie te use." }
];

function renderLineaTiempo(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";
  const track = document.createElement("div");
  track.className = "timeline-track";
  ERAS.forEach((era, i) => {
    const door = document.createElement("div");
    door.className = "era-door";
    door.style.borderColor = era.color;
    door.innerHTML = `
      <div class="era-anio" style="color:${era.color}">${era.anio}</div>
      <div class="era-nombre">${era.nombre}</div>
      <div class="era-autor">${era.autor}</div>
      <div class="era-texto">${era.texto}</div>
      <div class="era-mundo">${era.mundo}</div>`;
    door.onclick = () => {
      document.querySelectorAll(".era-door").forEach(d => d.classList.remove("open"));
      door.classList.add("open");
      const next = ERAS[i + 1];
      if (next) {
        setTimeout(() => {
          const hint = document.createElement("div");
          hint.className = "era-hint";
          hint.textContent = "Siguiente: " + next.nombre;
          door.appendChild(hint);
        }, 300);
      }
    };
    track.appendChild(door);
  });
  container.appendChild(track);
}

const Wallet = {
  async getBalance(uid) {
    const doc = await firebase.Firestore().collection("wallets").doc(uid).get();
    return doc.exists ? doc.data().balance : 0;
  },
  async transfer(from, to, amount, type) {
    const batch = firebase.Firestore().batch();
    const fromRef = firebase.Firestore().collection("wallets").doc(from);
    const toRef = firebase.Firestore().collection("wallets").doc(to);
    const txRef = firebase.Firestore().collection("transactions").doc();
    batch.update(fromRef, { balance: firebase.Firestore.FieldValue.increment(-amount) });
    batch.update(toRef, { balance: firebase.Firestore.FieldValue.increment(amount) });
    batch.set(txRef, {
      from, to, amount, type,
      hash: await sha256(from + to + amount + Date.now()),
      date: new Date().toISOString()
    });
    await batch.commit();
  }
};