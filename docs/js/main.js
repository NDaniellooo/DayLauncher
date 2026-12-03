/* ==========================================================================
   DAYLAUNCHER — Interactividad, Partículas Voxel, Galería, Tienda y FAQ
   ========================================================================== */
(function () {
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Fondo animado de partículas cuadradas estilo Minecraft
  const bgCanvas = document.getElementById("voxel-bg");
  if (bgCanvas && !reducedMotion) {
    const ctx = bgCanvas.getContext("2d");
    let w = 0, h = 0;
    const colors = ["rgba(168,85,247,", "rgba(192,132,252,", "rgba(56,189,248,", "rgba(52,211,153,"];
    const particles = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 3 + Math.floor(Math.random() * 6),
      vy: 0.00018 + Math.random() * 0.00045,
      vx: (Math.random() - 0.5) * 0.00016,
      phase: Math.random() * Math.PI * 2,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    function resize() {
      w = bgCanvas.width = window.innerWidth;
      h = bgCanvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    function drawBg(t) {
      ctx.clearRect(0, 0, w, h);
      particles.forEach(p => {
        p.y -= p.vy;
        p.x += p.vx;
        if (p.y < -0.04) { p.y = 1.04; p.x = Math.random(); }
        if (p.x < -0.02) p.x = 1.02;
        if (p.x > 1.02) p.x = -0.02;
        const alpha = 0.14 + 0.30 * (0.5 + 0.5 * Math.sin(t * 0.0016 + p.phase));
        ctx.fillStyle = p.color + alpha.toFixed(3) + ")";
        ctx.fillRect(Math.floor(p.x * w), Math.floor(p.y * h), p.size, p.size);
      });
      requestAnimationFrame(drawBg);
    }
    requestAnimationFrame(drawBg);
  }

  // 2. Navbar scroll + indicador de sección activa + menú móvil
  const navbar = document.getElementById("navbar");
  const navLinks = document.querySelectorAll(".nav-links a, .mobile-drawer a");
  const sections = Array.from(document.querySelectorAll("section[id]"));
  const menuBtn = document.getElementById("menu-toggle");
  const drawer = document.getElementById("mobile-drawer");

  if (menuBtn && drawer) {
    menuBtn.addEventListener("click", () => {
      const open = drawer.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    drawer.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
      drawer.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
    }));
  }

  function onScroll() {
    if (navbar) navbar.classList.toggle("scrolled", window.scrollY > 24);
    let current = "inicio";
    const offset = window.scrollY + 150;
    sections.forEach(sec => {
      if (sec.offsetTop <= offset) current = sec.id;
    });
    navLinks.forEach(a => {
      a.classList.toggle("active", a.getAttribute("href") === "#" + current);
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // 3. Scroll Reveal con IntersectionObserver
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add("visible");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add("visible"));
  }

  // 4. Parallax suave en el Hero
  const heroFrame = document.getElementById("hero-launcher-frame");
  if (heroFrame && !reducedMotion) {
    window.addEventListener("mousemove", e => {
      if (window.innerWidth < 1024 || window.scrollY > 700) return;
      const rx = ((e.clientY / window.innerHeight) - 0.5) * -5;
      const ry = ((e.clientX / window.innerWidth) - 0.5) * 6;
      heroFrame.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    }, { passive: true });
  }

  // 5. Selector interactivo de categorías reales de la Tienda
  const STORE_DATA = {
    mods: {
      badge: "Modrinth API v2 + CurseForge API v1 (opcional)",
      title: "Catálogo de Mods con verificación de compatibilidad",
      desc: "Busca mods en tiempo real, filtra por fuente (Todas, Modrinth o CurseForge), versión de Minecraft, loader (Forge, Fabric, NeoForge, Quilt) y categoría. Antes de instalar, el selector de instancias marca en verde las compatibles y avisa en rojo si hay incompatibilidad.",
      points: [
        "Instalación directa en la carpeta /mods de la instancia elegida",
        "Instalación automática de dependencias requeridas de Modrinth",
        "Verificación criptográfica SHA-512 / SHA-1 en descargas",
        "Traducción de descripciones al español con un clic"
      ]
    },
    modpacks: {
      badge: "Soporte nativo .mrpack",
      title: "Modpacks completos en instancias independientes",
      desc: "Explora modpacks con detalles completos, RAM recomendada detectada en la descripción, galería de capturas y videos showcase de YouTube en el encabezado. Al instalar un modpack .mrpack, DAYLAUNCHER crea automáticamente su instancia separada.",
      points: [
        "Creación automática de instancia independiente sin mezclar mods",
        "Descarga de archivos del índice modrinth.index.json y extracción de overrides",
        "Portada oficial del modpack asignada a la tarjeta de la instancia",
        "Seguimiento en vivo de velocidad (MB/s), progreso y tiempo estimado"
      ]
    },
    shaders: {
      badge: "Iris · OptiFine · Vanilla",
      title: "Shaders con vista panorámica y traducción segura",
      desc: "Descubre paquetes de shaders con filtros específicos para Iris, OptiFine o Vanilla, galería en pantalla grande e instalación directa en la carpeta /shaderpacks de la instancia seleccionada.",
      points: [
        "Vista previa destacada en tarjetas y galería con lightbox",
        "Advertencia automática si instalas un shader en un perfil Vanilla sin Iris/OptiFine",
        "Compatible con el traductor seguro de shaders (shaders/lang/*.lang sin tocar GLSL)",
        "Gestión de favoritos y carpetas personalizables por disco"
      ]
    }
  };

  function renderStoreTab(key) {
    const d = STORE_DATA[key];
    if (!d) return;
    document.getElementById("store-tab-badge").textContent = d.badge;
    document.getElementById("store-tab-title").textContent = d.title;
    document.getElementById("store-tab-desc").textContent = d.desc;
    const ul = document.getElementById("store-tab-points");
    ul.innerHTML = d.points.map(p => `<li>${p}</li>`).join("");
  }

  document.querySelectorAll("[data-store-cat]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-store-cat]").forEach(b => b.classList.toggle("active", b === btn));
      renderStoreTab(btn.dataset.storeCat);
    });
  });
  renderStoreTab("mods");

  // 6. Galería interactiva con capturas REALES + Lightbox
  const GALLERY = [
    {
      src: "assets/img/tienda-modpacks.jpg",
      title: "Tienda Integrada — Catálogo de Modpacks",
      caption: "Captura real: catálogo en tiempo real con filtros por fuente (Todas, Modrinth, CurseForge), versión de Minecraft, loader y categorías en estética Liquid Glass."
    },
    {
      src: "assets/img/skin-studio.jpg",
      title: "Skin Studio Profesional — Visor 3D y Mi Armario",
      caption: "Captura real: visor 3D interactivo con capas exteriores, selector visual Classic (Steve 4px) / Slim (Alex 3px), animaciones en vivo, editor de píxeles y aplicación directa al perfil."
    },
    {
      src: "assets/img/traductor-avanzado.jpg",
      title: "Traductor Avanzado de Minecraft — Liquid Glass",
      caption: "Captura real: traducción masiva sin API Key para descargas recientes, instancias, archivos y carpetas con modo Forzar traducción completa y exclusión de Minecraft Vanilla."
    }
  ];

  let galIdx = 0;
  const galImg = document.getElementById("gal-main-img");
  const galTitle = document.getElementById("gal-title");
  const galCaption = document.getElementById("gal-caption");
  const galCounter = document.getElementById("gal-counter");
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lb-img");
  const lbTitle = document.getElementById("lb-title");
  const lbCounter = document.getElementById("lb-counter");

  function syncGallery(idx) {
    galIdx = (idx + GALLERY.length) % GALLERY.length;
    const item = GALLERY[galIdx];
    if (galImg) {
      galImg.style.opacity = "0.25";
      setTimeout(() => {
        galImg.src = item.src;
        galImg.alt = item.title;
        galImg.style.opacity = "1";
      }, 90);
    }
    if (galTitle) galTitle.textContent = item.title;
    if (galCaption) galCaption.textContent = item.caption;
    if (galCounter) galCounter.textContent = `${galIdx + 1} / ${GALLERY.length}`;
    document.querySelectorAll("[data-gal-idx]").forEach(b => {
      b.classList.toggle("active", Number(b.dataset.galIdx) === galIdx);
    });
    if (lb && lb.classList.contains("open")) {
      lbImg.src = item.src;
      lbTitle.textContent = item.title;
      lbCounter.textContent = `${galIdx + 1} / ${GALLERY.length}`;
    }
  }

  document.querySelectorAll("[data-gal-idx]").forEach(b => {
    b.addEventListener("click", () => syncGallery(Number(b.dataset.galIdx)));
  });
  const btnPrev = document.getElementById("gal-prev");
  const btnNext = document.getElementById("gal-next");
  if (btnPrev) btnPrev.addEventListener("click", e => { e.stopPropagation(); syncGallery(galIdx - 1); });
  if (btnNext) btnNext.addEventListener("click", e => { e.stopPropagation(); syncGallery(galIdx + 1); });

  function openLightbox(idx) {
    if (typeof idx === "number") syncGallery(idx);
    const item = GALLERY[galIdx];
    lbImg.src = item.src;
    lbTitle.textContent = item.title;
    lbCounter.textContent = `${galIdx + 1} / ${GALLERY.length}`;
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeLightbox() {
    lb.classList.remove("open");
    document.body.style.overflow = "";
  }

  const galStage = document.getElementById("gal-stage");
  if (galStage) galStage.addEventListener("click", () => openLightbox(galIdx));
  const storePreview = document.getElementById("store-preview-trigger");
  if (storePreview) storePreview.addEventListener("click", () => openLightbox(0));
  const heroTrigger = document.getElementById("hero-launcher-frame");
  if (heroTrigger) heroTrigger.addEventListener("click", () => openLightbox(0));

  document.getElementById("lb-close").addEventListener("click", closeLightbox);
  document.getElementById("lb-prev").addEventListener("click", () => syncGallery(galIdx - 1));
  document.getElementById("lb-next").addEventListener("click", () => syncGallery(galIdx + 1));
  lb.addEventListener("click", e => { if (e.target === lb) closeLightbox(); });
  document.addEventListener("keydown", e => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") syncGallery(galIdx - 1);
    if (e.key === "ArrowRight") syncGallery(galIdx + 1);
  });

  // 7. Acordeón de Preguntas Frecuentes (FAQ)
  document.querySelectorAll(".faq-item").forEach(item => {
    const btn = item.querySelector(".faq-q");
    const panel = item.querySelector(".faq-a");
    btn.addEventListener("click", () => {
      const isOpen = item.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(isOpen));
      panel.style.maxHeight = isOpen ? panel.scrollHeight + "px" : "0px";
    });
  });

  // 8. Botones de copiar comandos de instalación
  document.querySelectorAll("[data-copy]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
        const orig = btn.textContent;
        btn.textContent = "Copiado ✓";
        setTimeout(() => { btn.textContent = orig; }, 1800);
      } catch {
        btn.textContent = "Selecciona y copia";
      }
    });
  });
})();
