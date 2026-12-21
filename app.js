// Lawrence Su — Stacked Rising Sheets, Word Scrubbing & Live Bay Area Clock

(function () {
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const progressBar = document.getElementById('scroll-progress');
  const scrollHint = document.getElementById('scroll-hint');
  const clockEl = document.getElementById('bay-clock');
  const sheets = Array.from(document.querySelectorAll('.sheet'));
  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const railDots = Array.from(document.querySelectorAll('.rail-dot'));
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Live San Francisco Bay Area clock
  function updateClock() {
    if (!clockEl) return;
    try {
      const time = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Los_Angeles',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }).format(new Date());
      clockEl.textContent = `San Francisco Bay Area · ${time} PT`;
    } catch (_) {
      clockEl.textContent = 'San Francisco Bay Area';
    }
  }
  updateClock();
  setInterval(updateClock, 30000);

  // 2. Theme toggle
  function applyTheme(mode) {
    if (mode === 'dark') {
      root.setAttribute('data-theme', 'dark');
      if (themeBtn) themeBtn.textContent = '☀';
    } else {
      root.removeAttribute('data-theme');
      if (themeBtn) themeBtn.textContent = '☾';
    }
  }
  const saved = localStorage.getItem('lawrencesu-theme');
  if (saved) applyTheme(saved);
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      localStorage.setItem('lawrencesu-theme', next);
      applyTheme(next);
    });
  }

  // 3. Prepare scroll-scrubbed word illumination blocks
  const scrubBlocks = Array.from(document.querySelectorAll('[data-scrub-text]')).map((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="scrub-word">${w}</span>`).join(' ');
    return { el, spans: Array.from(el.querySelectorAll('.scrub-word')) };
  });

  // 4. Staggered row entrance (snappy on mobile fast-scroll)
  const rowItems = document.querySelectorAll('.row-item');
  if (!prefersReduced && 'IntersectionObserver' in window) {
    const isMobInit = window.innerWidth <= 680;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: isMobInit ? 0.04 : 0.12, rootMargin: isMobInit ? '0px 0px 40px 0px' : '0px 0px -24px 0px' }
    );
    rowItems.forEach((el) => io.observe(el));
  } else {
    rowItems.forEach((el) => el.classList.add('in-view'));
  }

  // 5. Smart sticky offsets (never clip tall sheets)
  function updateStickyOffsets() {
    const isMobile = window.innerWidth <= 680;
    const vh = window.innerHeight;
    sheets.forEach((sheet) => {
      if (isMobile || prefersReduced) {
        sheet.style.top = '';
        return;
      }
      const overflow = sheet.offsetHeight - vh;
      sheet.style.top = overflow > 2 ? `${-overflow}px` : '0px';
    });
  }

  // 6. Continuous scroll-driven depth recess + word scrub + chapter rail
  let ticking = false;
  function renderFrame() {
    ticking = false;
    const vh = window.innerHeight;
    const scrollY = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    const totalProgress = Math.min(1, Math.max(0, scrollY / maxScroll));

    if (progressBar) progressBar.style.transform = `scaleX(${totalProgress})`;
    if (scrollHint) scrollHint.style.opacity = scrollY > 60 ? '0' : '1';

    const isDesktop = window.innerWidth > 680 && !prefersReduced;
    let activeId = sheets[0] ? sheets[0].id : '';

    sheets.forEach((sheet, i) => {
      const rect = sheet.getBoundingClientRect();
      if (rect.top <= vh * 0.45) activeId = sheet.id;

      const inner = sheet.querySelector('.sheet-inner');
      if (!inner) return;

      if (!isDesktop || i === sheets.length - 1) {
        inner.style.transform = '';
        inner.style.opacity = '';
        return;
      }

      const nextRect = sheets[i + 1].getBoundingClientRect();
      const cover = Math.min(1, Math.max(0, (vh - nextRect.top) / vh));
      const scale = 1 - cover * 0.06;
      const shiftY = -cover * 26;
      const opacity = 1 - cover * 0.56;
      inner.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      inner.style.opacity = opacity.toFixed(3);
    });

    navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href').slice(1) === activeId));
    railDots.forEach((b) => b.classList.toggle('active', b.dataset.target === activeId));

    if (!prefersReduced) {
      const startRatio = isDesktop ? 0.88 : 0.94;
      const endRatio = isDesktop ? 0.30 : 0.48;
      scrubBlocks.forEach(({ el, spans }) => {
        const rect = el.getBoundingClientRect();
        const start = vh * startRatio;
        const end = vh * endRatio;
        const progress = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
        const litCount = Math.round(progress * spans.length);
        for (let j = 0; j < spans.length; j++) {
          spans[j].classList.toggle('lit', j < litCount);
        }
      });
    } else {
      scrubBlocks.forEach(({ spans }) => spans.forEach((s) => s.classList.add('lit')));
    }
  }

  const requestTick = () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(renderFrame);
    }
  };

  function jumpToSection(id) {
    const idx = sheets.findIndex((s) => s.id === id);
    if (idx >= 0 && window.innerWidth > 680 && !prefersReduced) {
      let y = 0;
      for (let k = 0; k < idx; k++) y += sheets[k].offsetHeight;
      window.scrollTo({ top: y, behavior: 'smooth' });
    } else {
      const target = document.getElementById(id);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    }
  }

  railDots.forEach((b) => b.addEventListener('click', () => jumpToSection(b.dataset.target)));
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href').slice(1);
      if (id && document.getElementById(id)) {
        e.preventDefault();
        jumpToSection(id);
      }
    });
  });

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', () => {
    updateStickyOffsets();
    requestTick();
  });

  updateStickyOffsets();
  renderFrame();

  // 7. One-click email copy
  const copyBtn = document.getElementById('copy-email-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = 'lawrence.su123@gmail.com';
      try {
        await navigator.clipboard.writeText(email);
        const orig = copyBtn.textContent;
        copyBtn.textContent = 'Copied to clipboard';
        setTimeout(() => { copyBtn.textContent = orig; }, 1600);
      } catch (_) {
        window.location.href = 'mailto:' + email;
      }
    });
  }

  // 8. Interactive Edge vs. Cloud AI Estimator (Sheet 4)
  (function initEdgeEstimator() {
    const hwSelect = document.getElementById('est-hw');
    if (!hwSelect) return;

    const HARDWARE = [
      { id: 'wearable', name: 'Smart Glasses / Wearable NPU (4 GB)', totalRamGB: 4, usableRamGB: 2.2, bandwidthGBs: 25, bwEff: 0.55, tdpW: 2, defaultBomUSD: 18, note: 'Strict 1–2W sustained thermal ceiling; favor <=2B INT4 or wake-word + cloud escalation.' },
      { id: 'phone', name: 'Flagship Smartphone NPU (12 GB, BYOD)', totalRamGB: 12, usableRamGB: 5.5, bandwidthGBs: 68, bwEff: 0.62, tdpW: 5, defaultBomUSD: 0, note: 'OS memory jetsam caps ML apps below physical RAM; $0 incremental BOM on user-owned phones.' },
      { id: 'orin-nano', name: 'NVIDIA Jetson Orin Nano Super (8 GB)', totalRamGB: 8, usableRamGB: 6.2, bandwidthGBs: 102, bwEff: 0.65, tdpW: 25, defaultBomUSD: 399, note: 'Repriced from $249 to $399 in July 2026; strong price/perf for compact AMRs and smart cameras up to ~7B INT4.' },
      { id: 'orin-nx', name: 'NVIDIA Jetson Orin NX (16 GB)', totalRamGB: 16, usableRamGB: 13.0, bandwidthGBs: 102, bwEff: 0.68, tdpW: 25, defaultBomUSD: 599, note: 'Workhorse robotics module; fits 8B–14B INT4 alongside perception workloads.' },
      { id: 'agx-orin', name: 'NVIDIA Jetson AGX Orin (64 GB)', totalRamGB: 64, usableRamGB: 54.0, bandwidthGBs: 204, bwEff: 0.70, tdpW: 45, defaultBomUSD: 2999, note: '1KU+ list repriced from $1,599 to $2,999 in July 2026; supports 32B–70B INT4 or multi-model pipelines.' },
      { id: 'laptop', name: 'AI Laptop Unified Memory (32 GB, BYOD)', totalRamGB: 32, usableRamGB: 22.0, bandwidthGBs: 200, bwEff: 0.72, tdpW: 28, defaultBomUSD: 0, note: 'Fast local coding/agent throughput on user-owned silicon with zero cloud API spend.' }
    ];

    const PRESETS = [
      { label: 'Smart Glasses · 1.5B VLM', hwId: 'wearable', paramsIdx: 2, moe: false, quant: 'INT4', ctx: 2, queries: 60, fleetIdx: 5, bom: 18, cloud: 0.90 },
      { label: 'Flagship Phone · 3B LLM', hwId: 'phone', paramsIdx: 3, moe: false, quant: 'INT4', ctx: 8, queries: 35, fleetIdx: 6, bom: 0, cloud: 0.60 },
      { label: 'Robotics · Jetson Orin NX', hwId: 'orin-nx', paramsIdx: 5, moe: false, quant: 'INT4', ctx: 8, queries: 180, fleetIdx: 3, bom: 599, cloud: 1.20 },
      { label: 'Autonomous Fleet · 32B MoE', hwId: 'agx-orin', paramsIdx: 8, moe: true, quant: 'INT4', ctx: 8, queries: 300, fleetIdx: 2, bom: 2999, cloud: 2.00 }
    ];

    const PARAMS = [0.5, 1.0, 1.5, 3.0, 4.0, 8.0, 14.0, 24.0, 32.0, 48.0, 70.0];
    const FLEETS = [500, 1000, 2500, 5000, 10000, 25000, 100000, 250000, 500000];
    const BPP = { FP16: 2.0, INT8: 1.05, INT4: 0.55 };
    const TOK_PER_QUERY = 1500;

    const st = { hwId: 'phone', paramsIdx: 3, moe: false, quant: 'INT4', ctx: 8, queries: 35, fleetIdx: 6, bom: 0, cloud: 0.60, presetName: 'Flagship Phone · 3B LLM' };
    const el = (id) => document.getElementById(id);

    const fmtMoney = (n) => n >= 1e9 ? `$${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n).toLocaleString()}`;
    const fmtFleet = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(n % 1000 === 0 ? 0 : 1)}k` : String(n);
    const getHw = () => HARDWARE.find((h) => h.id === st.hwId) || HARDWARE[0];

    hwSelect.innerHTML = HARDWARE.map((h) => `<option value="${h.id}">${h.name}</option>`).join('');

    const presetsEl = el('est-presets');
    presetsEl.innerHTML = PRESETS.map((p, i) => `<button type="button" class="est-preset-btn" data-idx="${i}">${p.label}</button>`).join('');

    function syncGroups() {
      document.querySelectorAll('#est-quant-group .est-seg-btn').forEach((b) => b.classList.toggle('active', b.dataset.quant === st.quant));
      document.querySelectorAll('#est-ctx-group .est-seg-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.ctx) === st.ctx));
    }

    function markCustom() {
      st.presetName = 'Custom';
      presetsEl.querySelectorAll('.est-preset-btn').forEach((b) => b.classList.remove('active'));
    }

    let latestSummary = '';

    function renderEst() {
      const hw = getHw();
      const totalParamsB = PARAMS[st.paramsIdx];
      const activeParamsB = st.moe ? Math.max(0.5, totalParamsB * 0.25) : totalParamsB;
      const bpp = BPP[st.quant];

      const weightsGB = totalParamsB * bpp;
      const activeWeightsGB = activeParamsB * bpp;
      const kvScale = st.quant === 'INT4' ? 0.65 : (st.quant === 'INT8' ? 0.8 : 1.0);
      const kvGB = st.ctx * (0.038 * Math.pow(totalParamsB, 0.55)) * kvScale;
      const totalMemGB = weightsGB + kvGB;
      const headroomGB = hw.usableRamGB - totalMemGB;
      const memPct = (totalMemGB / hw.usableRamGB) * 100;

      const tokPerSec = (hw.bandwidthGBs * hw.bwEff) / Math.max(0.25, activeWeightsGB + kvGB * 0.25);
      const fleet = FLEETS[st.fleetIdx];
      const cloudPerDevYr = ((st.queries * TOK_PER_QUERY * 365) / 1e6) * st.cloud;
      const cloudFleetYr = cloudPerDevYr * fleet;
      const edgeBomFleet = st.bom * fleet;
      const yr1Savings = cloudFleetYr - edgeBomFleet;
      const paybackMo = st.bom === 0 ? 0 : (cloudPerDevYr > 0 ? st.bom / (cloudPerDevYr / 12) : Infinity);
      const fitsRam = totalMemGB <= hw.usableRamGB;

      let status = 'good';
      let tag = 'STRONG ON-DEVICE FIT';
      let verdict = '';
      if (!fitsRam) {
        status = 'bad';
        tag = 'EXCEEDS USABLE RAM — DISTILL OR SPLIT';
        verdict = `Needs ${totalMemGB.toFixed(1)} GB vs. ${hw.usableRamGB.toFixed(1)} GB usable on ${hw.name.split(' (')[0]}. Quantize to INT4, distill smaller, or route to cloud.`;
      } else if (tokPerSec < 6) {
        status = 'bad';
        tag = 'MEMORY-BANDWIDTH BOTTLENECK';
        verdict = `Fits in RAM, but ~${tokPerSec.toFixed(1)} tok/s lags interactive UX on ${hw.bandwidthGBs} GB/s memory. Reduce active params (MoE) or step up silicon.`;
      } else if (tokPerSec < 12 || memPct > 85 || paybackMo > 18) {
        status = 'warn';
        tag = 'HYBRID EDGE + CLOUD RECOMMENDED';
        verdict = `Feasible (~${Math.round(tokPerSec)} tok/s, ${Math.round(memPct)}% usable RAM), but tight on ${memPct > 85 ? 'RAM headroom' : (paybackMo > 18 ? 'BOM payback (' + Math.round(paybackMo) + ' mo)' : 'latency')}. Run an on-device router and escalate hard queries.`;
      } else {
        const pb = st.bom === 0 ? 'immediate Day-1 ROI ($0 incremental BOM)' : `BOM payback in ~${paybackMo.toFixed(1)} months`;
        verdict = `Fits with ${headroomGB.toFixed(1)} GB headroom at ~${Math.round(tokPerSec)} tok/s — ${pb}, avoiding ${fmtMoney(cloudFleetYr)}/yr in cloud API spend.`;
      }

      el('est-preset-label').textContent = st.presetName;
      el('est-hw-usable').textContent = `${hw.usableRamGB.toFixed(1)} GB usable`;
      el('est-hw-specs').textContent = `${hw.totalRamGB} GB total · ${hw.bandwidthGBs} GB/s BW · ${hw.tdpW}W TDP`;
      el('est-params-val').textContent = st.moe ? `${totalParamsB}B (${activeParamsB.toFixed(1)}B act.)` : `${totalParamsB}B`;
      el('est-queries-val').textContent = String(st.queries);
      el('est-fleet-val').textContent = fmtFleet(fleet);
      el('est-bom-val').textContent = `$${st.bom}`;
      el('est-cloud-val').textContent = `$${st.cloud.toFixed(2)}`;

      el('est-verdict').className = `est-verdict ${status}`;
      el('est-verdict-tag').textContent = tag;
      el('est-verdict-copy').textContent = verdict;

      el('est-kpi-mem').textContent = `${totalMemGB.toFixed(1)} GB`;
      el('est-kpi-mem-sub').textContent = fitsRam ? `of ${hw.usableRamGB.toFixed(1)} GB usable ✓` : `+${Math.abs(headroomGB).toFixed(1)} GB over ✕`;
      el('est-kpi-tps').textContent = `~${tokPerSec >= 10 ? Math.round(tokPerSec) : tokPerSec.toFixed(1)} tok/s`;
      el('est-kpi-tps-sub').textContent = tokPerSec >= 20 ? 'Snappy ✓' : tokPerSec >= 10 ? 'Conversational ✓' : tokPerSec >= 6 ? 'Tight latency' : 'Too slow ✕';

      if (paybackMo === 0) {
        el('est-kpi-payback').textContent = 'Day 1';
        el('est-kpi-payback-sub').textContent = '$0 BOM delta';
      } else if (!isFinite(paybackMo) || paybackMo > 60) {
        el('est-kpi-payback').textContent = '>5 yrs';
        el('est-kpi-payback-sub').textContent = 'Cloud cheaper';
      } else {
        el('est-kpi-payback').textContent = `${paybackMo.toFixed(1)} mo`;
        el('est-kpi-payback-sub').textContent = `$${cloudPerDevYr.toFixed(1)}/dev/yr cloud`;
      }

      el('est-ram-pct').textContent = `${Math.round(memPct)}%`;
      const denom = Math.max(hw.usableRamGB, totalMemGB);
      if (fitsRam) {
        el('est-bar-weights').style.width = `${(weightsGB / hw.usableRamGB) * 100}%`;
        el('est-bar-kv').style.width = `${(kvGB / hw.usableRamGB) * 100}%`;
        el('est-bar-over').style.width = '0%';
      } else {
        el('est-bar-weights').style.width = `${(weightsGB / denom) * 100}%`;
        el('est-bar-kv').style.width = `${(kvGB / denom) * 100}%`;
        el('est-bar-over').style.width = `${((totalMemGB - hw.usableRamGB) / denom) * 100}%`;
      }
      el('est-leg-weights').textContent = `${weightsGB.toFixed(1)} GB`;
      el('est-leg-kv').textContent = `${kvGB.toFixed(2)} GB`;
      el('est-leg-free').textContent = fitsRam ? `${headroomGB.toFixed(1)} GB` : `-${Math.abs(headroomGB).toFixed(1)} GB`;

      const maxCost = Math.max(edgeBomFleet, cloudFleetYr, 1);
      el('est-econ-edge').textContent = fmtMoney(edgeBomFleet);
      el('est-econ-cloud').textContent = `${fmtMoney(cloudFleetYr)}/yr`;
      el('est-econ-edge-bar').style.width = `${(edgeBomFleet / maxCost) * 100}%`;
      el('est-econ-cloud-bar').style.width = `${(cloudFleetYr / maxCost) * 100}%`;
      el('est-savings-label').textContent = yr1Savings >= 0
        ? `Yr-1 net savings: ${fmtMoney(yr1Savings)}`
        : `Yr-1 BOM +${fmtMoney(Math.abs(yr1Savings))} · Yr-2+ saves ${fmtMoney(cloudFleetYr)}/yr`;

      const notes = [hw.note];
      if (st.quant === 'FP16' && totalParamsB >= 3) {
        notes.push('Quantizing FP16 → INT4 cuts weight RAM ~3.6× and lifts decode throughput proportionally.');
      } else if (st.ctx >= 32) {
        notes.push('32K context balloons KV-cache and prefill latency on edge NPUs—consider KV quantization or sliding-window attention.');
      } else {
        notes.push(`At ${fmtFleet(fleet)} devices, Year-2+ cloud inference avoidance is ${fmtMoney(cloudFleetYr)}/yr after hardware amortization.`);
      }
      el('est-notes').innerHTML = notes.map((n) => `<li>${n}</li>`).join('');

      const pbText = paybackMo === 0 ? 'Day 1 ($0 BOM)' : `${paybackMo.toFixed(1)} months`;
      latestSummary = [
        `Edge vs. Cloud AI Scenario (${st.presetName})`,
        `- Hardware: ${hw.name} (${hw.usableRamGB} GB usable, ${hw.bandwidthGBs} GB/s, ${hw.tdpW}W TDP)`,
        `- Model: ${totalParamsB}B${st.moe ? ' MoE (~' + activeParamsB.toFixed(1) + 'B active)' : ' dense'} · ${st.quant} · ${st.ctx}K context`,
        `- Memory: ${totalMemGB.toFixed(1)} GB (${weightsGB.toFixed(1)} GB weights + ${kvGB.toFixed(2)} GB KV) vs. ${hw.usableRamGB} GB usable`,
        `- Decode: ~${tokPerSec.toFixed(1)} tok/s`,
        `- Fleet (${fmtFleet(fleet)} devices, ${st.queries} q/day @ $${st.cloud.toFixed(2)}/1M tok): Edge BOM ${fmtMoney(edgeBomFleet)} vs. Cloud ${fmtMoney(cloudFleetYr)}/yr (Payback: ${pbText})`,
        `- Verdict: ${tag}`
      ].join('\n');

      const subj = encodeURIComponent(`Edge AI Architecture Review — ${totalParamsB}B on ${hw.name.split(' (')[0]}`);
      const body = encodeURIComponent(`Hi Lawrence,\n\nI ran this scenario on lawrencesu.com and would love to pressure-test it:\n\n${latestSummary}\n\nMore context on what we're building:\n- `);
      el('est-cta').href = `mailto:lawrence.su123@gmail.com?subject=${subj}&body=${body}`;
    }

    function applyPreset(idx) {
      const p = PRESETS[idx];
      if (!p) return;
      Object.assign(st, { ...p, presetName: p.label });
      hwSelect.value = st.hwId;
      el('est-params').value = st.paramsIdx;
      el('est-moe').checked = st.moe;
      el('est-queries').value = st.queries;
      el('est-fleet').value = st.fleetIdx;
      el('est-bom').value = st.bom;
      el('est-cloud').value = st.cloud;
      syncGroups();
      presetsEl.querySelectorAll('.est-preset-btn').forEach((b, i) => b.classList.toggle('active', i === idx));
      renderEst();
    }

    presetsEl.querySelectorAll('.est-preset-btn').forEach((b) => {
      b.addEventListener('click', () => applyPreset(Number(b.dataset.idx)));
    });
    hwSelect.addEventListener('change', (e) => {
      st.hwId = e.target.value;
      st.bom = getHw().defaultBomUSD;
      el('est-bom').value = st.bom;
      markCustom();
      renderEst();
    });
    el('est-params').addEventListener('input', (e) => { st.paramsIdx = Number(e.target.value); markCustom(); renderEst(); });
    el('est-moe').addEventListener('change', (e) => { st.moe = e.target.checked; markCustom(); renderEst(); });
    el('est-queries').addEventListener('input', (e) => { st.queries = Number(e.target.value); markCustom(); renderEst(); });
    el('est-fleet').addEventListener('input', (e) => { st.fleetIdx = Number(e.target.value); markCustom(); renderEst(); });
    el('est-bom').addEventListener('input', (e) => { st.bom = Number(e.target.value); markCustom(); renderEst(); });
    el('est-cloud').addEventListener('input', (e) => { st.cloud = Number(e.target.value); markCustom(); renderEst(); });

    document.querySelectorAll('#est-quant-group .est-seg-btn').forEach((b) => {
      b.addEventListener('click', () => { st.quant = b.dataset.quant; syncGroups(); markCustom(); renderEst(); });
    });
    document.querySelectorAll('#est-ctx-group .est-seg-btn').forEach((b) => {
      b.addEventListener('click', () => { st.ctx = Number(b.dataset.ctx); syncGroups(); markCustom(); renderEst(); });
    });

    const estCopyBtn = el('est-copy');
    if (estCopyBtn) {
      estCopyBtn.addEventListener('click', async () => {
        const orig = estCopyBtn.textContent;
        try {
          await navigator.clipboard.writeText(latestSummary);
          estCopyBtn.textContent = 'Copied summary ✓';
        } catch (_) {
          estCopyBtn.textContent = 'Copy unavailable';
        }
        setTimeout(() => { estCopyBtn.textContent = orig; }, 1600);
      });
    }

    applyPreset(1);
    updateStickyOffsets();
  })();
})();
