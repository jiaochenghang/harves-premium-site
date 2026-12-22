/* Harves Entertainment — v2
   One passive scroll listener + one rAF; everything else uses IntersectionObserver.
   No layout reads during scroll (section offsets are cached on resize). */
(() => {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const header = document.querySelector("[data-header]");
  const progressBar = document.querySelector(".progress span");
  const menuButton = document.querySelector(".menu-button");
  const navLinks = [...document.querySelectorAll(".site-nav a")];
  const themed = [...document.querySelectorAll("[data-theme]")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const conn = navigator.connection || {};
  const isSmall = () => window.innerWidth <= 900;
  const lowData = conn.saveData || /2g/.test(conn.effectiveType || "");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------------- i18n ---------------- */
  const zh = {
    "nav.home": "首页",
    "nav.brand": "品牌合作",
    "nav.athlete": "球员经纪",
    "nav.mall": "商业空间",
    "nav.about": "关于我们",
    "hero.eyebrow": "体育 · 零售 · 娱乐",
    "hero.title": "未来<br />在此<br />开场",
    "hero.sub": "连接全球体育娱乐资源与下一代消费人群。",
    "hero.scroll": "向下",
    "build.eyebrow": "核心业务",
    "build.title": "我们构建什么",
    "build.c1": "IP 合作伙伴",
    "build.c2": "球员经纪",
    "build.c3": "HAI Park 商业综合体",
    "brand.eyebrow": "IP 合作",
    "brand.title": "<span class=\"nw\">曼联、</span><span class=\"nw\">伯恩利</span>与<span class=\"nw\">皇家马德里</span> <span class=\"nw\">IP 合作伙伴</span>",
    "loc.label": "项目地点",
    "brand.theatre": "梦剧场",
    "brand.l1": "北京坊，前门 · 北京",
    "brand.l2": "北京环球度假区 · 北京",
    "brand.l3": "成都 · 中国",
    "brand.l4": "沈阳快闪 · 中国",
    "brand.l5": "深圳快闪 · 中国",
    "brand.f1t": "品牌矩阵",
    "brand.f1p": "围绕成熟球迷社群，打造标识墙、趋势产品、运动生活服饰与核心周边商品。",
    "brand.f2t": "零售执行",
    "brand.f2p": "标准化门店模型、快速复制、快闪店、商场业态与适配活动场景的线下零售系统。",
    "brand.f3t": "电商与运营",
    "brand.f3p": "全渠道电商运营、TP 合作执行、内容转化与官方店铺管理。",
    "athlete.eyebrow": "球员经纪",
    "athlete.title": "球员经纪",
    "athlete.copy": "从竞技天赋到商业价值。我们提供覆盖合同、商业赞助、品牌代言、中国行、亚太项目与长期权益开发的全周期球员管理服务。",
    "athlete.p1n": "张家铭",
    "athlete.p1r": "中国 U19 国家队前锋 · 伯恩利 U21 球员",
    "athlete.p2n": "徐彬",
    "athlete.p2r": "中国 U23 国家队队长 · 狼队球员",
    "athlete.p3n": "待定",
    "athlete.p3r": "敬请期待",
    "athlete.next": "下一位新星",
    "athlete.partners": "合作与授权",
    "athlete.m1t": "精英球员",
    "athlete.m1p": "竞技表现、媒体曝光与可商业化的赞助定位。",
    "athlete.m2t": "试训通道",
    "athlete.m2p": "面向俱乐部的评估、海外训练窗口与结构化推荐机会。",
    "spaces.eyebrow": "HAI Park",
    "spaces.title": "<span class=\"nw\">体育娱乐</span><span class=\"nw\">商业综合体</span>",
    "spaces.h": "体育、零售、餐饮、娱乐。",
    "spaces.p": "一站式目的地。我们采用轻资产模型，整合体育 IP、存量商业资源、优质运营方、餐饮伙伴与文旅平台，打造城市地标级体育娱乐空间。",
    "spaces.addr": "沈阳市沈河区哈尔滨路 168 号",
    "team.eyebrow": "关于我们",
    "team.title": "管理团队",
    "team.n1": "张博",
    "team.r1": "创始人",
    "team.d1": "A Dude.",
    "team.n2": "刘存",
    "team.r2": "副董事长",
    "team.d2": "负责战略、协调与关键决策。",
    "team.n3": "孙业博",
    "team.r3": "HAI Mall 董事总经理",
    "team.d3": "负责项目交付、运营与执行。",
    "team.n4": "孙婧",
    "team.r4": "品牌负责人",
    "team.d4": "热爱足球，也重视生意结果。",
    "team.n5": "宋涵",
    "team.r5": "球员管理负责人",
    "team.d5": "往返于俱乐部、球员、赞助商与项目之间，推动合作落地。",
    "footer.title": "<span class=\"nw\">共建下一代</span><span class=\"nw\">体育目的地。</span>",
    "footer.t1": "品牌运营",
    "footer.t2": "授权产品",
    "footer.t3": "零售",
    "footer.t4": "人才",
    "footer.t5": "赞助",
    "footer.t6": "商业综合体",
    "footer.cities": "香港 / 北京 / 上海"
  };

  const i18nNodes = [...document.querySelectorAll("[data-i18n], [data-i18n-html]")].map((node) => {
    const html = node.hasAttribute("data-i18n-html");
    const key = node.getAttribute(html ? "data-i18n-html" : "data-i18n");
    return { node, key, html, en: html ? node.innerHTML : node.textContent };
  });

  const applyLanguage = (lang) => {
    const isZh = lang === "zh";
    root.setAttribute("data-lang", isZh ? "zh" : "en");
    root.lang = isZh ? "zh-CN" : "en";
    document.title = isZh ? "哈维斯娱乐 Harves Entertainment" : "Harves Entertainment";
    i18nNodes.forEach(({ node, key, html, en }) => {
      const value = isZh && zh[key] != null ? zh[key] : en;
      if (html) node.innerHTML = value;
      else node.textContent = value;
    });
    const toggle = document.querySelector("[data-lang-toggle]");
    if (toggle) toggle.setAttribute("aria-label", isZh ? "Switch to English" : "切换到中文");
    try { localStorage.setItem("harves-language", isZh ? "zh" : "en"); } catch (e) {}
    // text length changes → section offsets change
    requestAnimationFrame(measure);
  };

  document.querySelector("[data-lang-toggle]")?.addEventListener("click", () => {
    applyLanguage(root.getAttribute("data-lang") === "zh" ? "en" : "zh");
  });

  /* ---------------- menu ---------------- */
  const setMenu = (open) => {
    body.classList.toggle("menu-open", open);
    menuButton?.setAttribute("aria-expanded", String(open));
    menuButton?.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  };
  menuButton?.addEventListener("click", () => setMenu(!body.classList.contains("menu-open")));
  navLinks.forEach((a) => a.addEventListener("click", () => setMenu(false)));
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  window.matchMedia("(min-width: 901px)").addEventListener?.("change", (e) => { if (e.matches) setMenu(false); });

  /* ---------------- hero ---------------- */
  const hero = document.querySelector(".hero");
  const heroMedia = hero?.querySelector(".hero-media");
  const heroShade = hero?.querySelector(".hero-shade");
  const heroContent = hero?.querySelector(".hero-content");
  const heroFade = hero?.querySelector(".hero-fade");
  const heroCue = hero?.querySelector(".scroll-cue");
  const introVideo = hero?.querySelector(".hero-video-intro");
  const loopVideo = hero?.querySelector(".hero-video-loop");
  const canvas = hero?.querySelector(".hero-canvas");
  const ctx = canvas?.getContext("2d", { alpha: false });

  const pickSrc = (video) => video.getAttribute(isSmall() || lowData ? "data-src-sm" : "data-src-lg");
  const safePlay = (video) => {
    const p = video.play();
    if (p && p.catch) p.catch(() => {});
    return p;
  };

  let loopStarted = false;
  const startLoop = () => {
    if (loopStarted || !loopVideo) return;
    loopStarted = true;
    if (!loopVideo.src) loopVideo.src = pickSrc(loopVideo);
    loopVideo.classList.add("is-visible");
    safePlay(loopVideo);
    setTimeout(() => introVideo?.classList.remove("is-visible"), 900);
  };

  if (introVideo && loopVideo) {
    introVideo.src = pickSrc(introVideo);
    introVideo.addEventListener("playing", () => {
      introVideo.classList.add("is-visible");
      // warm up the loop clip while the intro plays
      if (!loopVideo.src) { loopVideo.src = pickSrc(loopVideo); loopVideo.preload = "auto"; }
    }, { once: true });
    introVideo.addEventListener("ended", startLoop);
    introVideo.addEventListener("error", startLoop);
    const p = introVideo.play();
    if (p && p.catch) p.catch(startLoop); // autoplay blocked → try the loop (keeps poster if also blocked)
  }

  // Scroll-scrubbed frame sequence (drawn to canvas: far smoother than seeking a <video>)
  const FRAME_COUNT = 97;
  const frameStep = isSmall() || lowData ? 2 : 1;
  const frameDir = isSmall() || lowData ? "sm" : "lg";
  const frames = new Array(FRAME_COUNT);
  let framesRequested = false;
  let lastDrawn = -1;
  let canvasW = 0;
  let canvasH = 0;

  const loadFrames = () => {
    if (framesRequested || reduceMotion || !canvas) return;
    framesRequested = true;
    const order = [];
    // coarse → fine, so scrubbing works early and sharpens as more frames arrive
    [16, 8, 4, 2, 1].forEach((s) => {
      if (s < frameStep) return;
      for (let i = 0; i < FRAME_COUNT; i += s) if (!order.includes(i)) order.push(i);
    });
    let cursor = 0;
    let inflight = 0;
    const next = () => {
      while (inflight < 6 && cursor < order.length) {
        const i = order[cursor++];
        const img = new Image();
        img.decoding = "async";
        inflight++;
        img.onload = () => {
          inflight--;
          frames[i] = img;
          if (lastDrawn === -1 || Math.abs(i - targetFrame) < Math.abs(lastDrawn - targetFrame)) needsDraw = true;
          schedule();
          next();
        };
        img.onerror = () => { inflight--; next(); };
        img.src = `./assets/frames/${frameDir}/${String(i).padStart(3, "0")}.webp`;
      }
    };
    next();
  };

  const sizeCanvas = () => {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvasW = Math.round(canvas.clientWidth * dpr);
    canvasH = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== canvasW || canvas.height !== canvasH) {
      canvas.width = canvasW;
      canvas.height = canvasH;
      lastDrawn = -1;
      needsDraw = true;
    }
  };

  let targetFrame = 0;
  let needsDraw = false;
  const drawFrame = () => {
    if (!ctx || !canvasW) return;
    // nearest loaded frame to the target
    let idx = -1;
    for (let d = 0; d < FRAME_COUNT; d++) {
      if (frames[targetFrame - d]) { idx = targetFrame - d; break; }
      if (frames[targetFrame + d]) { idx = targetFrame + d; break; }
    }
    if (idx === -1 || (idx === lastDrawn && !needsDraw)) return;
    const img = frames[idx];
    const scale = Math.max(canvasW / img.naturalWidth, canvasH / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (canvasW - w) / 2, (canvasH - h) / 2, w, h);
    lastDrawn = idx;
    needsDraw = false;
  };

  /* ---------------- layout cache ---------------- */
  let vh = window.innerHeight;
  let docMax = 1;
  let heroTop = 0;
  let heroRange = 1;
  let heroBottom = 0;
  let headerH = 72;
  let sectionCache = [];

  const measure = () => {
    vh = window.innerHeight;
    headerH = header ? header.offsetHeight : 72;
    docMax = Math.max(1, document.documentElement.scrollHeight - vh);
    if (hero) {
      heroTop = hero.offsetTop;
      heroBottom = heroTop + hero.offsetHeight;
      heroRange = Math.max(1, hero.offsetHeight - vh);
    }
    sectionCache = themed.map((el) => {
      const r = el.getBoundingClientRect();
      const top = r.top + window.scrollY;
      return { top, bottom: top + r.height, theme: el.dataset.theme, nav: el.dataset.section };
    });
    sizeCanvas();
    schedule(true);
  };

  /* ---------------- scroll frame ---------------- */
  let ticking = false;
  let lastTheme = "";
  let lastNav = "";
  let lastScrolled = null;
  let heroWasActive = true;

  const update = () => {
    ticking = false;
    const y = window.scrollY;

    if (progressBar) progressBar.style.transform = `scaleX(${clamp(y / docMax).toFixed(4)})`;

    const scrolled = y > 8;
    if (scrolled !== lastScrolled) {
      header?.classList.toggle("is-scrolled", scrolled);
      lastScrolled = scrolled;
    }

    // which section sits under the header?
    const probe = y + headerH * 0.5;
    let current = sectionCache[0];
    for (const s of sectionCache) if (probe >= s.top && probe < s.bottom) { current = s; break; }
    // the hero is "dark" until its cream fade-out covers it
    let theme = current?.theme || "light";
    if (current && hero && current.top === heroTop && y > heroTop + heroRange * 0.9) theme = "light";
    if (theme !== lastTheme) {
      header?.setAttribute("data-on", theme);
      root.setAttribute("data-theme-current", theme);
      lastTheme = theme;
    }
    const nav = current?.nav || "";
    if (nav !== lastNav) {
      navLinks.forEach((a) => a.classList.toggle("is-active", a.dataset.nav === nav));
      lastNav = nav;
    }

    // hero scene (only while it is on screen, plus one final write after leaving)
    const heroActive = y < heroBottom;
    if (hero && (heroActive || heroWasActive)) {
      const p = reduceMotion ? 0 : clamp((y - heroTop) / heroRange);
      if (heroMedia) heroMedia.style.transform = `scale(${(1 + p * 0.08).toFixed(4)})`;
      if (heroContent) {
        heroContent.style.transform = `translate3d(0, ${(-p * 140).toFixed(1)}px, 0)`;
        heroContent.style.opacity = clamp(1 - p * 2.2).toFixed(3);
      }
      if (heroCue) heroCue.style.opacity = clamp(1 - p * 6).toFixed(3);
      if (heroShade) heroShade.style.opacity = clamp(1 - p * 0.72, 0.28, 1).toFixed(3);
      if (heroFade) heroFade.style.opacity = clamp((p - 0.8) / 0.2).toFixed(3);
      if (canvas && !reduceMotion) {
        const anyFrame = lastDrawn !== -1 || frames.some(Boolean);
        canvas.style.opacity = anyFrame ? clamp((p - 0.03) / 0.17).toFixed(3) : "0";
        targetFrame = Math.round(p * (FRAME_COUNT - 1));
        drawFrame();
      }
      // save battery: pause the background loop once the scrub takes over
      if (loopStarted && loopVideo) {
        if (p > 0.3 && !loopVideo.paused) loopVideo.pause();
        else if (p <= 0.3 && loopVideo.paused && heroActive) safePlay(loopVideo);
      }
      heroWasActive = heroActive;
    }
  };

  function schedule(force) {
    if (force === true) heroWasActive = true;
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", schedule, { passive: true });
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(measure, 120);
  });
  // content height can change after images/fonts load
  if ("ResizeObserver" in window) {
    let roTimer;
    new ResizeObserver(() => {
      clearTimeout(roTimer);
      roTimer = setTimeout(measure, 100);
    }).observe(document.querySelector("main"));
  }
  document.fonts?.ready.then(measure);

  /* ---------------- reveal ---------------- */
  const revealNodes = [...document.querySelectorAll(".reveal")];
  revealNodes.forEach((node) => {
    const siblings = [...node.parentElement.children].filter((c) => c.classList.contains("reveal"));
    const i = siblings.indexOf(node);
    if (i > 0) node.style.setProperty("--d", `${Math.min(i, 4) * 0.08}s`);
  });
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      }),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    revealNodes.forEach((n) => io.observe(n));
  } else {
    revealNodes.forEach((n) => n.classList.add("is-in"));
  }

  /* ---------------- pause off-screen loops ---------------- */
  if ("IntersectionObserver" in window) {
    const loopIO = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle("is-paused", !e.isIntersecting)),
      { rootMargin: "100px 0px" }
    );
    document.querySelectorAll(".marquee, .gallery").forEach((el) => loopIO.observe(el));
  }

  /* ---------------- player clips ---------------- */
  const players = [...document.querySelectorAll(".player-video")];
  const playClip = (video) => {
    if (!video.src) video.src = video.dataset.src;
    video.currentTime = 0;
    safePlay(video);
  };
  if ("IntersectionObserver" in window) {
    const playerIO = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        playerIO.unobserve(e.target);
        playClip(e.target);
      }),
      { threshold: 0.55 }
    );
    players.forEach((v) => playerIO.observe(v));
  }
  if (window.matchMedia("(hover: hover)").matches) {
    players.forEach((v) => v.closest(".player")?.addEventListener("mouseenter", () => { if (v.paused || v.ended) playClip(v); }));
  }

  /* ---------------- init ---------------- */
  const yearNode = document.querySelector("[data-year]");
  if (yearNode) yearNode.textContent = String(new Date().getFullYear());

  applyLanguage(root.getAttribute("data-lang") || "en");
  measure();
  if (document.readyState === "complete") setTimeout(loadFrames, 300);
  else window.addEventListener("load", () => setTimeout(loadFrames, 300), { once: true });
})();
