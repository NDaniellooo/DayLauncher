/* DAYLAUNCHER — versiones en vivo desde GitHub Releases.
   Cada Release que publiques en GitHub aparece aquí solo, con el nombre
   que le pongas (campo "Release title"; si lo dejas vacío, usa el tag). */
(() => {
  "use strict";
  const REPO = "NDaniellooo/DayLauncher";
  const API = `https://api.github.com/repos/${REPO}/releases?per_page=30`;
  const CACHE_KEY = "daylauncher_releases_v1";
  const CACHE_MS = 5 * 60 * 1000;

  const list = document.getElementById("release-list");
  const mainBtn = document.getElementById("dl-main");
  const exeTag = document.getElementById("dl-exe-tag");

  const nameOf = r => (r.name && r.name.trim()) || r.tag_name;
  const fmtSize = b => (b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB");
  const fmtDate = iso => { try { return new Date(iso).toLocaleDateString("es-UY", { year: "numeric", month: "short", day: "numeric" }); } catch { return ""; } };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  async function load() {
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
      if (c && Date.now() - c.t < CACHE_MS) return c.d;
    } catch {}
    const res = await fetch(API, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error("GitHub " + res.status);
    const data = await res.json();
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d: data })); } catch {}
    return data;
  }

  function render(releases) {
    const rels = releases.filter(r => !r.draft);
    if (!rels.length) { list.replaceChildren(el("p", "release-empty", "Aún no hay versiones publicadas.")); return; }
    const latest = rels.find(r => !r.prerelease) || rels[0];

    document.querySelectorAll("[data-release-version]").forEach(n => { n.textContent = nameOf(latest); });

    const best = (latest.assets || []).find(a => /\.exe$/i.test(a.name)) || (latest.assets || [])[0];
    if (mainBtn) mainBtn.href = best ? best.browser_download_url : latest.html_url;
    if (exeTag && (latest.assets || []).some(a => /\.exe$/i.test(a.name))) {
      exeTag.textContent = "Instalador .exe disponible";
      exeTag.className = "tag cyan";
    }

    const frag = document.createDocumentFragment();
    rels.forEach(r => {
      const item = el("div", "release-item" + (r === latest ? " is-latest" : ""));
      const head = el("div", "release-head");
      head.append(el("strong", "", nameOf(r) + (r === latest ? " · última" : "") + (r.prerelease ? " · pre-release" : "")), el("small", "", fmtDate(r.published_at)));
      item.append(head);
      const notes = (r.body || "").trim();
      if (notes) item.append(el("p", "release-notes", notes.length > 220 ? notes.slice(0, 220) + "…" : notes));
      const assets = el("div", "release-assets");
      (r.assets || []).forEach(a => {
        const link = el("a", "", `${a.name} (${fmtSize(a.size)})`);
        link.href = a.browser_download_url; link.rel = "noopener";
        assets.append(link);
      });
      const src = el("a", "", "Código fuente (.zip)");
      src.href = r.zipball_url || r.html_url; src.rel = "noopener";
      assets.append(src);
      item.append(assets);
      frag.append(item);
    });
    list.replaceChildren(frag);
  }

  if (!list) return;
  load().then(render).catch(() => {
    const a = el("a", "", "Ver versiones en GitHub");
    a.href = `https://github.com/${REPO}/releases`; a.rel = "noopener";
    list.replaceChildren(el("p", "release-empty", "No se pudieron cargar las versiones ahora. "), a);
  });
})();
