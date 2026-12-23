(() => {
  const C = window.COUNTRIES, T = window.WORLD50, T0 = window.WORLD, P = window.PROV, K = window.KUR;
  const feats = topojson.feature(T, T.objects.countries).features, lo = {};
  topojson.feature(T0, T0.objects.countries).features.forEach(f => { if (f.id != null) lo[f.id] = f; });
  feats.forEach(f => { f.d = C[f.id] || null; f.lo = f.id != null ? lo[f.id] : null; });
  const mainCentroid = f => { const g = f.geometry; if (g.type === 'Polygon') return d3.geoCentroid(f); let best = null, ba = -1;
    g.coordinates.forEach(c => { const pg = { type: 'Polygon', coordinates: c }, a = d3.geoArea(pg); if (a > ba) { ba = a; best = pg; } }); return d3.geoCentroid(best); };
  const list = feats.filter(f => f.d);
  const byId = {}, byA3 = {};
  list.forEach(f => { byId[f.id] = f; byA3[f.d.cca3] = f; f.d.dens = f.d.pop && f.d.area ? f.d.pop / f.d.area : null; });
  const pf = topojson.feature(P, P.objects.admin1).features, provBy = {};
  pf.forEach(p => { const a = p.properties.adm0_a3; (provBy[a] = provBy[a] || []).push(p); });
  const cities = window.CITIES.map(([x, y, n, a3, pop, cap, k]) => ({ ll: [x, y], n, a3, pop, cap, k }));

  /* ---------- Kurdistan: four parts built from provinces (js/kurd.js) ---------- */
  const kf = topojson.feature(K, K.objects.kurd).features, kg = K.objects.kurd.geometries;
  const KP = {
    Bakur: { dir: 'North', a3: 'TUR', ct: 'Türkiye', col: '#e0574f', txt: 'Eastern and south-eastern Türkiye: Kurdish-majority and mixed provinces. No regional autonomy.' },
    Bashur: { dir: 'South', a3: 'IRQ', ct: 'Iraq', col: '#f2c14e', txt: 'The Kurdistan Region (Duhok, Erbil, Sulaymaniyah) is a federal region of Iraq under its constitution, capital Erbil. Ninawa, Kirkuk (At-Ta’mim) and Diyala are mixed or disputed areas, shown here as on Greater Kurdistan maps.' },
    Rojhelat: { dir: 'East', a3: 'IRN', ct: 'Iran', col: '#3fb97f', txt: 'Western Iran: West Azerbaijan, Kordestan, Kermanshah, Ilam, Lorestan and nearby provinces, with northern Khuzestan and south-western Fars as drawn on the reference map. No regional autonomy.' },
    Rojava: { dir: 'West', a3: 'SYR', ct: 'Syria', col: '#ece6d3', txt: 'North-eastern Syria (Hasakah), run as a de facto Autonomous Administration since 2012. Its status has been shifting in 2026, so check current news. Kobani and Afrin are not drawn at province level.' }
  };
  const kparts = Object.keys(KP);
  kparts.forEach(k => { const p = KP[k], gs = kg.filter(g => g.properties.part === k);
    p.feat = { type: 'Feature', properties: { part: k }, geometry: topojson.merge(K, gs) };
    p.provs = kf.filter(x => x.properties.part === k); p.names = p.provs.map(x => x.properties.name); p.ll = d3.geoCentroid(p.feat); });
  const kAll = { type: 'FeatureCollection', features: kparts.map(k => KP[k].feat) };
  const kProvs = k => k === 'all' ? kparts.flatMap(x => KP[x].provs) : KP[k].provs;
  const kFlagSrc = (() => { const pts = []; for (let i = 0; i < 42; i++) { const a = i * Math.PI / 21 - Math.PI / 2, r = i % 2 ? 40 : 66; pts.push((200 + r * Math.cos(a)).toFixed(1) + ',' + (150 + r * Math.sin(a)).toFixed(1)); }
    return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="100" fill="#ed2024"/><rect y="100" width="400" height="100" fill="#fff"/><rect y="200" width="400" height="100" fill="#278e43"/><polygon points="${pts.join(' ')}" fill="#fcd116"/><circle cx="200" cy="150" r="40" fill="#fcd116"/></svg>`); })();

  /* ---------- formats + color modes ---------- */
  const REG = { Africa: 'Africa', Americas: 'Americas', Asia: 'Asia', Europe: 'Europe', Oceania: 'Oceania', Antarctic: 'Antarctica' };
  const RC = { Africa: '#d9a441', Americas: '#6fae8a', Asia: '#cf7b8f', Europe: '#7fa8cf', Oceania: '#a28ad0', Antarctic: '#aab7bd' };
  const nf = new Intl.NumberFormat('en'), nf1 = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
  const big = n => n == null ? '—' : n >= 1e12 ? nf1.format(n / 1e12) + ' trillion' : n >= 1e9 ? nf1.format(n / 1e9) + ' billion' : n >= 1e6 ? nf1.format(n / 1e6) + ' million' : nf.format(Math.round(n));
  const usd = n => n == null ? '—' : '$' + big(n);
  const ramp = (cols, s) => s.interpolator(d3.interpolateRgbBasis(cols)).clamp(true);
  const GREEN = ['#2b4a56', '#2f7f87', '#4db38a', '#b6dc7c', '#f6f0a8'], WARM = ['#3a3a6e', '#8a4a9c', '#d8657b', '#f3a86c', '#f8e2a4'], DIV = ['#3d6db5', '#8fc1d8', '#efe9c3', '#f1a35f', '#cc4a3b'];
  const Y0 = 1960; let Y1 = 2026, year = Y1;
  const popAt = f => { const d = f.d; if (!d.ph) return year === Y1 ? d.pop : null; const v = d.ph[year - Y0]; return v == null ? null : v; };
  const MODES = {
    reg: { val: f => f.d.reg },
    pop: { val: popAt, scale: ramp(GREEN, d3.scaleSequentialLog().domain([1e5, 1.45e9])), fmt: big, unit: 'people' },
    gdp: { val: f => f.d.gpc, scale: ramp(WARM, d3.scaleSequentialLog().domain([400, 100000])), fmt: n => '$' + nf.format(Math.round(n)), unit: 'GDP per person' },
    gr: { val: f => f.d.gr, scale: ramp(DIV, d3.scaleSequential().domain([-10, 45])), fmt: n => (n > 0 ? '+' : '') + nf1.format(n) + '%', unit: 'population change over 10 years' },
    med: { val: f => f.d.ma, scale: ramp(['#2b4a8f', '#3f9ac4', '#9bd6a6', '#f4dd88', '#e9856b'], d3.scaleSequential().domain([15, 50])), fmt: n => nf1.format(n), unit: 'median age, years' },
    fr: { val: f => f.d.fr, scale: ramp(['#243b7a', '#3d86b8', '#8fd1b0', '#f2d47a', '#e46f5a'], d3.scaleSequential().domain([1, 6.5])), fmt: n => nf1.format(n), unit: 'births per woman' },
    area: { val: f => f.d.area, scale: ramp(GREEN, d3.scaleSequentialLog().domain([500, 1.7e7])), fmt: big, unit: 'km²' }
  };

  let perf = 'lite'; try { perf = localStorage.getItem('atlas-perf') || 'lite'; } catch (_) { }
  let view = 'globe', mode = 'reg', filter = null, selC = null, selK = null, showK = true, showP = true, showC = true, showN = true, showG = true, showSat = true, G = null, sunLon = 0, sunLat = 0, labCities = [];
  const glEl = document.getElementById('gl'), glOn = () => !!G && view === 'globe';
  let W = 0, H = 0, rot = [-45, -30], gk = 1, tf = d3.zoomIdentity, spin = perf === 'full' && !matchMedia('(prefers-reduced-motion:reduce)').matches;
  let proj, path, provData = [], cityData = [], nightGeo = null, lod = false, busy = false, inT = 84, inB = 70, zt = 0;

  /* ---------- svg layers ---------- */
  const stage = document.getElementById('stage'), svg = d3.select('#map');
  const defs = svg.append('defs');
  const grad = (id, o, stops) => { const g = defs.append('radialGradient').attr('id', id); Object.entries(o).forEach(([k, v]) => g.attr(k, v)); stops.forEach(([off, c]) => g.append('stop').attr('offset', off).attr('stop-color', c)); };
  grad('ocean', { cx: '38%', cy: '32%', r: '80%' }, [[0, '#18516b'], [1, '#08202e']]);
  grad('limb', { cx: '50%', cy: '50%', r: '50%' }, [[0, 'rgba(0,8,20,0)'], [.68, 'rgba(0,8,20,0)'], [1, 'rgba(0,8,20,.6)']]);
  grad('gloss', { cx: '34%', cy: '26%', r: '55%' }, [[0, 'rgba(255,255,255,.16)'], [1, 'rgba(255,255,255,0)']]);
  const root = svg.append('g');
  const sphere = root.append('path').attr('class', 'sphere');
  const glow = root.append('path').attr('class', 'glow'), gC = root.append('g'), bord = root.append('path').attr('class', 'bord'), coast = root.append('path').attr('class', 'coast'), grat = root.append('path').attr('class', 'grat'), tr = root.append('path').attr('class', 'tr'), pm = root.append('path').attr('class', 'pm'), eq = root.append('path').attr('class', 'eq'), gP = root.append('g'), gK = root.append('g');
  const night = root.append('path').attr('class', 'night'), sh1 = root.append('path').attr('class', 'shade').attr('fill', 'url(#limb)'), sh2 = root.append('path').attr('class', 'shade').attr('fill', 'url(#gloss)'), atmo = root.append('path').attr('class', 'atmo');
  const gCity = root.append('g').attr('class', 'cities'), gO = root.append('g'), gGL = root.append('g'), gCN = root.append('g'), gL = root.append('g'), gKL = root.append('g');
  const cs = gC.selectAll('path').data(feats).join('path').attr('class', f => 'c' + (f.d ? '' : ' none'))
    .on('mousemove', (e, f) => tipFor(e, f.d ? { img: `flags/${f.d.cca2}.svg`, t: f.d.en, s: subTip(f) } : null))
    .on('mouseleave', hideTip).on('click', (e, f) => { if (f.d) select(f); });
  const KU = '#2fae7c', kUnion = { type: 'Feature', properties: {}, geometry: topojson.merge(K, kg) };
  const ks = gK.selectAll('path.k').data(kf).join('path').attr('class', 'k').style('fill', KU)
    .on('mousemove', (e, f) => { const k = f.properties.part; tipFor(e, { img: kFlagSrc, t: 'Kurdistan', s: f.properties.name + ' · ' + k + ' (' + KP[k].ct + ')' }); })
    .on('mouseleave', hideTip).on('click', (e, f) => selectKurd(f.properties.part));
  let kOut = gK.selectAll('path.ko').data([kUnion]).join('path').attr('class', 'ko');
  const kl = gKL.selectAll('text').data(kparts).join('text').attr('class', 'lab klab').text(k => k);
  const cnData = list.slice().sort((a, b) => (b.d.area || 0) - (a.d.area || 0)); cnData.forEach(f => f._lc = mainCentroid(f));
  cnData.push({ d: { en: 'Kurdistan', area: 5.2e5 }, _lc: d3.geoCentroid(kUnion), kurd: true }); cnData.sort((a, b) => (b.d.area || 0) - (a.d.area || 0));
  const cn = gCN.selectAll('text').data(cnData).join('text').attr('class', f => 'lab cname' + (f.kurd ? ' kn' : '')).style('display', 'none').text(f => f.d.en);
  const OC = [['Pacific Ocean', [-150, 8]], ['Atlantic Ocean', [-33, 18]], ['Indian Ocean', [80, -20]], ['Arctic Ocean', [0, 86]], ['Southern Ocean', [30, -64]]];
  const oc = gO.selectAll('text').data(OC).join('text').attr('class', 'olab').text(o => o[0]);
  svg.on('click', e => { const c = e.target.classList; if (!c.contains('c') && !c.contains('k') && !c.contains('p') && !c.contains('dot')) deselect(); });
  const SPH = { type: 'Sphere' }, gratMinor = d3.geoGraticule().step([15, 15])();
  const lat = y => ({ type: 'LineString', coordinates: d3.range(-180, 180.1, 3).map(x => [x, y]) });
  const EQ = lat(0), PM = { type: 'LineString', coordinates: d3.range(-90, 90.1, 3).map(y => [0, y]) };
  const TROP = { type: 'MultiLineString', coordinates: [23.4366, -23.4366, 66.5634, -66.5634].map(y => lat(y).coordinates) };
  const clampLat = (v, m) => Math.max(-m, Math.min(m, v)), cLon = () => view === 'globe' ? -rot[0] : 0;
  const GL = [{ t: 'Equator', c: 'eq', ll: () => view === 'globe' ? [cLon() + 30, 0] : [-152, 0] },
    { t: 'Prime meridian', c: 'pm', ll: () => [0, view === 'globe' ? clampLat(-rot[1] + 24, 56) : 58] },
    { t: 'Tropic of Cancer', c: 'tr', ll: () => [cLon() - 26, 23.4366] }, { t: 'Tropic of Capricorn', c: 'tr', ll: () => [cLon() - 26, -23.4366] },
    { t: 'Arctic Circle', c: 'tr', ll: () => [cLon() + 14, 66.5634] }, { t: 'Antarctic Circle', c: 'tr', ll: () => [cLon() + 14, -66.5634] }];
  const gl_ = gGL.selectAll('text').data(GL).join('text').attr('class', d => 'glab ' + d.c).text(d => d.t);

  function sunNight() {
    const d = new Date(), n = (d - new Date(Date.UTC(d.getUTCFullYear(), 0, 0))) / 864e5, dec = -23.44 * Math.cos(2 * Math.PI / 365 * (n + 10));
    const h = d.getUTCHours() + d.getUTCMinutes() / 60;
    sunLon = -(h - 12) * 15; sunLat = dec; nightGeo = d3.geoCircle().center([sunLon + 180, -dec]).radius(90).precision(2)();
  }
  let _m = null;
  const M = () => _m || (_m = { B: topojson.mesh(T, T.objects.countries, (a, b) => a !== b), C: topojson.mesh(T, T.objects.countries, (a, b) => a === b),
    B0: topojson.mesh(T0, T0.objects.countries, (a, b) => a !== b), C0: topojson.mesh(T0, T0.objects.countries, (a, b) => a === b) });
  const useLo = () => lod || (perf === 'lite' && view === 'flat' && tf.k < 3);
  const freeH = () => Math.max(120, H - inT - inB), R0 = () => Math.max(70, Math.min(W - 28, freeH() - 22) / 2);
  function setProj() {
    proj = view === 'globe' ? d3.geoOrthographic().clipAngle(90).clipExtent([[-90, -90], [W + 90, H + 90]]).translate([W / 2, inT + freeH() / 2]).precision(.4)
      : d3.geoNaturalEarth1().fitExtent([[14, inT + 6], [W - 14, H - inB - 6]], SPH);
    path = d3.geoPath(proj);
  }
  const visible = c => view !== 'globe' || d3.geoDistance(c, [-rot[0], -rot[1]]) < 1.4;
  const zoomK = () => view === 'flat' ? tf.k : gk;
  function place(sel, getLL, fs, sw) {
    sel.each(function (d) { const ll = getLL(d), xy = ll && proj(ll), ok = xy && visible(ll) && this.__on !== false, c = this.tagName === 'circle';
      this.style.display = ok ? null : 'none';
      if (ok) { this.setAttribute(c ? 'cx' : 'x', xy[0]); this.setAttribute(c ? 'cy' : 'y', xy[1]); if (fs) { this.style.fontSize = fs + 'px'; this.style.strokeWidth = sw + 'px'; } } });
  }
  function countryLabels(inv) {
    const z = zoomK(), th = z < 1.35 ? 2.5e6 : z < 2.2 ? 5e5 : z < 3.5 ? 8e4 : z < 6 ? 1.2e4 : 0, fs = (z < 2.2 ? 10 : 11) * inv, boxes = [];
    cn.each(function (f) {
      let ok = false, xy;
      if ((f.d.area || 0) >= th && !(f.kurd && (!showK || selK)) && (xy = proj(f._lc)) && (view !== 'globe' || d3.geoDistance(f._lc, [-rot[0], -rot[1]]) < 1.15)) {
        const w = f.d.en.length * fs * .74 + 8, h = fs * 1.6, b = [xy[0] - w / 2, xy[1] - h / 2, xy[0] + w / 2, xy[1] + h / 2];
        if (!boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) { boxes.push(b); ok = true; }
      }
      if (ok !== this.__ok) { this.__ok = ok; this.style.display = ok ? null : 'none'; }
      if (ok) { this.setAttribute('x', xy[0]); this.setAttribute('y', xy[1]); this.style.fontSize = fs + 'px'; this.style.strokeWidth = 3 * inv + 'px'; }
    });
  }
  function labels() {
    if (lod) return;
    const z = zoomK(), inv = view === 'flat' ? 1 / tf.k : 1, many = provData.length > 45 && z < 2.2;
    gL.selectAll('text.pl').each(function () { this.__on = showP && !many; }); place(gL.selectAll('text.pl'), p => p._c, 10.5 * inv, 3 * inv);
    place(gL.selectAll('text.cl'), c => c.ll, 10 * inv, 3 * inv);
    kl.each(function () { this.__on = showK && !!selK; }); place(kl, k => KP[k].ll, 13 * inv, 3 * inv);
    gCity.selectAll('circle').attr('r', c => (c.cap ? 3.6 : 2) * inv); place(gCity.selectAll('circle'), c => c.ll);
    countryLabels(inv);
    gl_.each(function () { this.__on = showG && z < 3; }); place(gl_, d => d.ll(), 10.5 * inv, 3 * inv);
    oc.each(function (o) { const xy = z < 2.2 && visible(o[1]) && proj(o[1]); this.style.display = xy ? null : 'none'; if (xy) { this.setAttribute('x', xy[0]); this.setAttribute('y', xy[1]); this.style.fontSize = 12 * inv + 'px'; } });
  }
  function draw() {
    if (glOn()) return;
    if (stage.classList.contains('moving') !== lod) stage.classList.toggle('moving', lod);
    if (view === 'globe') proj.rotate(rot).scale(R0() * gk);
    const sd = path(SPH); sphere.attr('d', sd); sh1.attr('d', sd); sh2.attr('d', sd); atmo.attr('d', sd);
    const lo_ = useLo(), mm = M();
    grat.attr('d', showG ? path(gratMinor) : null); tr.attr('d', showG ? path(TROP) : null); pm.attr('d', showG ? path(PM) : null); eq.attr('d', showG ? path(EQ) : null); cs.attr('d', f => path(lo_ && f.lo ? f.lo : f));
    const cm = path(lo_ ? mm.C0 : mm.C); coast.attr('d', cm); glow.attr('d', cm); bord.attr('d', path(lo_ ? mm.B0 : mm.B));
    gP.selectAll('path').attr('d', path); ks.attr('d', path); kOut.attr('d', path);
    night.attr('d', showN ? path(nightGeo) : null); labels();
  }
  function fit() { inT = document.querySelector('.bar').offsetHeight; inB = document.querySelector('.dock').offsetHeight; stage.style.setProperty('--dockh', inB + 'px'); if (G) G.resize(); setProj(); draw(); }
  function resize() { W = stage.clientWidth; H = stage.clientHeight; svg.attr('viewBox', `0 0 ${W} ${H}`); zoom.extent([[0, 0], [W, H]]).translateExtent([[0, 0], [W, H]]); fit(); stars(); }
  function stars() {
    const c = document.getElementById('stars'), r = devicePixelRatio || 1; c.width = W * r; c.height = H * r;
    const x = c.getContext('2d'); if (!x) return; x.scale(r, r); let s = 4242; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < W * H / 2400; i++) { x.globalAlpha = .2 + rnd() * .65; x.fillStyle = rnd() < .14 ? '#bfe3ff' : '#fff'; x.beginPath(); x.arc(rnd() * W, rnd() * H, rnd() * 1.1 + .2, 0, 6.3); x.fill(); }
  }

  /* provinces, cities and labels depend on the selection */
  function setLayers() {
    provData = !showP ? [] : selK ? kProvs(selK) : selC ? (provBy[selC.d.cca3] || []) : [];
    provData.forEach(p => { if (!p._c) p._c = d3.geoCentroid(p); });
    const key = p => p.properties.adm0_a3 + p.properties.name;
    gP.selectAll('path').data(provData, key).join('path').attr('class', 'p')
      .on('mousemove', (e, p) => tipFor(e, { t: p.properties.name, s: 'Province · ' + (byA3[p.properties.adm0_a3] ? byA3[p.properties.adm0_a3].d.en : '') }))
      .on('mouseleave', hideTip).on('click', (e, p) => selectProv(p));
    const z = zoomK(), a3 = selC ? selC.d.cca3 : selK ? (selK === 'all' ? null : KP[selK].a3) : null;
    const capOK = c => c.cap && (z >= 3 || (byA3[c.a3] && (byA3[c.a3].d.area || 0) >= (z >= 1.5 ? 3e3 : 5e4)));
    cityData = !showC ? [] : cities.filter(c => capOK(c) || (c.cap && selC && c.a3 === a3) || (c.pop >= 8e6 && z >= 1.5) || (selC && c.a3 === a3) || (selK && c.k && (selK === 'all' || c.a3 === a3)) || (z >= 2 && (c.pop >= 2.5e6 || c.k)));
    gCity.selectAll('circle').data(cityData, c => c.n + c.a3).join('circle').attr('class', c => 'dot' + (c.cap ? ' cap' : '') + (c.k ? ' kc' : ''))
      .on('mousemove', (e, c) => tipFor(e, { t: c.n, s: (c.cap ? 'Capital · ' : 'City · ') + (byA3[c.a3] ? byA3[c.a3].d.en : '') + ' · about ' + big(c.pop) })).on('mouseleave', hideTip).on('click', (e, c) => selectCity(c));
    const focus = cityData.filter(c => (selC && c.a3 === a3) || (selK && c.k && (selK === 'all' || c.a3 === a3))).sort((x, y) => y.pop - x.pop).slice(0, 18);
    const lab = z >= 3 ? cityData.filter(c => c.cap).concat(focus) : focus; labCities = glOn() || G ? focus : lab;
    gL.selectAll('text').remove();
    gL.selectAll('text.pl').data(provData, key).join('text').attr('class', 'lab pl').text(p => p.properties.name);
    gL.selectAll('text.cl').data(lab, c => c.n + c.a3).join('text').attr('class', 'lab cl').text(c => c.n);
    gK.style('display', showK ? null : 'none');
    ks.style('fill', f => selK ? KP[f.properties.part].col : KU);
    kOut = gK.selectAll('path.ko').data(selK ? kparts.map(k => KP[k].feat) : [kUnion]).join('path').attr('class', 'ko');
    ks.classed('act', f => !!selK && (selK === 'all' || selK === f.properties.part)).classed('dimk', f => !!selK && selK !== 'all' && selK !== f.properties.part);
    const fb = document.getElementById('kflag'); fb.hidden = !selK; if (selK) fb.src = kFlagSrc;
    draw(); if (glOn()) G.sync();
  }

  /* ---------- interaction ---------- */
  let lastZ = 1, flatLo = true;
  const zin = document.getElementById('zin'), zout = document.getElementById('zout'), zres = document.getElementById('zreset');
  zin.onclick = () => { spin = false; svg.transition().duration(260).call(zoom.scaleBy, 1.7); };
  zout.onclick = () => { spin = false; svg.transition().duration(260).call(zoom.scaleBy, 1 / 1.7); };
  zres.onclick = () => svg.transition().duration(420).call(zoom.transform, d3.zoomIdentity);
  const zoom = d3.zoom().scaleExtent([1, 40])
    .filter(e => view === 'flat' ? !e.button : (e.type === 'wheel' || (e.touches && e.touches.length > 1)))
    .on('zoom', e => {
      if (view === 'flat') { tf = e.transform; root.attr('transform', tf); labels(); if (perf === 'lite' && (tf.k < 3) !== flatLo) { flatLo = tf.k < 3; draw(); } } else { gk = e.transform.k; spin = false; lod = true; busy = true; clearTimeout(zt); zt = setTimeout(() => busy = false, 220); draw(); }
      const z = zoomK(); if ((z >= 1.5) !== (lastZ >= 1.5) || (z >= 2) !== (lastZ >= 2) || (z >= 3) !== (lastZ >= 3)) { lastZ = z; setLayers(); } else lastZ = z;
    });
  svg.call(zoom).on('dblclick.zoom', null);
  let r0, p0;
  svg.call(d3.drag().filter(e => view === 'globe' && !e.button && !(e.touches && e.touches.length > 1))
    .on('start', e => { r0 = rot.slice(); p0 = [e.x, e.y]; spin = false; lod = true; busy = true; hideTip(); })
    .on('end', () => { busy = false; })
    .on('drag', e => { const k = .26 / gk; rot = [r0[0] + (e.x - p0[0]) * k, Math.max(-88, Math.min(88, r0[1] - (e.y - p0[1]) * k))]; draw(); }));
  d3.timer(() => { if (spin && view === 'globe' && !glOn()) { lod = true; rot[0] += .1; draw(); } else if (lod && !busy) { lod = false; draw(); } });
  setInterval(() => { sunNight(); if (G) G.sun(sunLon, sunLat); if (showN) draw(); }, 6e4);

  function setView(v) {
    view = v; spin = false; stage.classList.toggle('globe', v === 'globe');
    { const g = glOn(); glEl.style.display = g ? 'block' : 'none'; svg.style('display', g ? 'none' : null); stage.classList.toggle('glmode', g); }
    zoom.scaleExtent(v === 'globe' ? [.7, 16] : [1, 40]); tf = d3.zoomIdentity; gk = 1; lastZ = 1; root.attr('transform', null);
    svg.call(zoom.transform, d3.zoomIdentity); setProj(); draw();
    document.querySelectorAll('#view button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); if (glOn()) { G.resize(); G.sync(); } focus();
  }
  function flyTo(feat, ll) {
    if (glOn()) return G.fly(feat, ll);
    svg.interrupt('fly');
    if (view === 'globe') {
      const r1 = [-ll[1], -ll[0]]; while (r1[0] - rot[0] > 180) r1[0] -= 360; while (r1[0] - rot[0] < -180) r1[0] += 360;
      const i = d3.interpolate(rot, r1), A = d3.geoArea(feat), th = Math.sqrt(A / Math.PI), g1 = A > 0 ? Math.max(1, Math.min(14, .36 / Math.sin(Math.min(th, 1.2)))) : 8, ig = d3.interpolateNumber(gk, g1);
      lod = true; busy = true; svg.transition('fly').duration(1100).ease(d3.easeCubicInOut).tween('r', () => t => { rot = i(t); gk = ig(t); svg.node().__zoom = d3.zoomIdentity.scale(gk); draw(); }).on('end interrupt', () => { busy = false; });
    } else {
      const b = path.bounds(feat), dx = b[1][0] - b[0][0], dy = b[1][1] - b[0][1], cx = (b[0][0] + b[1][0]) / 2, cy = (b[0][1] + b[1][1]) / 2, m = Math.max(dx / W, dy / H);
      const k = m > 1e-4 ? Math.max(1, Math.min(10, .55 / m)) : 5;
      svg.transition('fly').duration(900).call(zoom.transform, d3.zoomIdentity.translate(W / 2, H / 2).scale(k).translate(-cx, -cy));
    }
  }
  function focus() {
    if (selK) flyTo(selK === 'all' ? kAll : KP[selK].feat, selK === 'all' ? [37.5, 43.5] : [KP[selK].ll[1], KP[selK].ll[0]]);
    else if (selC) flyTo(selC, selC.d.ll);
  }
  const mark = () => { cs.classed('sel', g => g === selC); if (selC) cs.filter(g => g === selC).raise(); };
  const app = document.getElementById('app'), mob = () => matchMedia('(max-width:860px)').matches, setSheet = v => { app.dataset.sheet = v; };
  const sheetOpen = () => { if (mob()) { setSheet('half'); setTimeout(focus, 400); } };
  function select(f) { selC = f; selK = null; spin = false; mark(); setLayers(); renderPanel(); focus(); sheetOpen(); panel.scrollTop = 0; }
  function selectKurd(part) { selK = part || 'all'; selC = null; spin = false; mark(); if (!showK) setToggle('tK', true); setLayers(); renderPanel(); focus(); sheetOpen(); panel.scrollTop = 0; }
  function selectProv(p) { const c = byA3[p.properties.adm0_a3]; if (!c) return; if (!selK) select(c); const ll = d3.geoCentroid(p); flyTo(p, [ll[1], ll[0]]); }
  function selectCity(c) { const f = byA3[c.a3]; if (!f) return; select(f); flyTo({ type: 'Point', coordinates: c.ll }, [c.ll[1], c.ll[0]]); }
  function deselect() { if (!selC && !selK) return; if (mob()) setSheet('peek'); selC = selK = null; mark(); setLayers(); renderPanel(); if (view === 'flat') svg.transition().duration(600).call(zoom.transform, d3.zoomIdentity); }
  function setToggle(id, on) { const b = document.getElementById(id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (id === 'tK') showK = on; if (id === 'tP') showP = on; if (id === 'tC') showC = on; if (id === 'tN') showN = on; if (id === 'tG') showG = on; if (id === 'tS') showSat = on; }
  [['tK'], ['tP'], ['tC'], ['tN'], ['tG']].forEach(([id]) => document.getElementById(id).onclick = () => {
    const cur = { tK: showK, tP: showP, tC: showC, tN: showN, tG: showG, tS: showSat }[id]; setToggle(id, !cur);
    if (id === 'tK' && !showK && selK) deselect(); else setLayers(); });

  /* ---------- colors, legend, timeline ---------- */
  const fillOf = f => { if (!f.d) return '#33474f'; if (mode === 'reg') return RC[f.d.reg]; const v = MODES[mode].val(f); return v == null ? '#4d5f68' : MODES[mode].scale(v); };
  let lastMode = null;
  function paint() { cs.style('fill', fillOf).classed('dim', f => mode === 'reg' && filter && (!f.d || f.d.reg !== filter)); renderLegend(); if (glOn()) G.restyle(); }
  function renderLegend() {
    const el = document.getElementById('legend'); document.getElementById('time').hidden = mode !== 'pop'; if (lastMode !== mode) { lastMode = mode; requestAnimationFrame(fit); }
    if (mode === 'reg') {
      el.innerHTML = Object.keys(REG).filter(r => r !== 'Antarctic').map(r => `<button class="chip${filter && filter !== r ? ' off' : ''}" data-r="${r}"><i style="background:${RC[r]}"></i>${REG[r]}</button>`).join('');
      el.querySelectorAll('.chip').forEach(b => b.onclick = () => { filter = filter === b.dataset.r ? null : b.dataset.r; paint(); });
    } else {
      const m = MODES[mode], s = m.scale, [a, z] = s.domain(), stops = d3.range(0, 1.01, .125).map(t => s.interpolator()(t)).join(',');
      el.innerHTML = `<div class="ramp"><b style="background:linear-gradient(to right,${stops})"></b><span><span>${m.fmt(a)}</span><span>${m.fmt(z)}</span></span><span style="justify-content:center">${m.unit}${mode === 'pop' ? ' · ' + year : ''}</span></div>`;
    }
  }
  document.querySelectorAll('#colorBy button').forEach(b => b.onclick = () => { mode = b.dataset.m; if (mode !== 'reg') filter = null; stopPlay(); if (mode === 'pop') { year = Y1; yr.value = Y1; yo.textContent = Y1; }
    document.querySelectorAll('#colorBy button').forEach(x => x.classList.toggle('on', x === b)); paint(); });
  document.querySelectorAll('#view button').forEach(b => b.onclick = () => setView(b.dataset.v));
  const yr = document.getElementById('yr'), yo = document.getElementById('yo'), pb = document.getElementById('play'); let ptimer = null;
  const setYear = y => { year = y; yr.value = y; yo.textContent = y; paint(); };
  function stopPlay() { if (ptimer) { clearInterval(ptimer); ptimer = null; pb.classList.remove('on'); } }
  yr.oninput = () => { stopPlay(); setYear(+yr.value); };
  pb.onclick = () => { if (ptimer) return stopPlay(); if (year >= Y1) setYear(Y0); pb.classList.add('on'); ptimer = setInterval(() => { setYear(year + 1); if (year >= Y1) stopPlay(); }, 240); };

  /* ---------- tooltip ---------- */
  const tip = document.getElementById('tip');
  function subTip(f) { const m = MODES[mode]; return mode === 'reg' ? REG[f.d.reg] : (m.val(f) == null ? 'No data' : m.fmt(m.val(f)) + ' ' + m.unit); }
  function hideTip() { tip.hidden = true; }
  function tipFor(e, o) {
    if (!o) { tip.hidden = true; return; }
    tip.innerHTML = `${o.img ? `<img src="${o.img}" alt="">` : ''}<div><b>${o.t}</b><small>${o.s || ''}</small></div>`; tip.hidden = false;
    const r = stage.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = Math.max(8, Math.min(r.width - w - 8, e.clientX - r.left - w / 2)) + 'px'; tip.style.top = Math.max(8, e.clientY - r.top - 66) + 'px';
  }

  /* ---------- panel ---------- */
  const panel = document.getElementById('panel');
  const st = (l, v, w) => `<div class="st${w ? ' w' : ''}"><dt>${l}</dt><dd>${v}</dd></div>`;
  const kpi = (l, v) => `<div class="kpi"><b>${v}</b><span>${l}</span></div>`;
  const flag = d => `<img src="flags/${d.cca2}.svg" alt="">`;
  const tags = a => `<div class="tags">${a.map(x => `<span class="tag">${x}</span>`).join('')}</div>`;
  function spark(d) {
    const v = d.ph; if (!v) return ''; const pts = v.map((y, i) => [Y0 + i, y]).filter(p => p[1] != null);
    if (pts.length < 5) return '';
    const w = 340, h = 86, x = d3.scaleLinear([Y0, Y1], [4, w - 4]), y = d3.scaleLinear([Math.min(...pts.map(p => p[1])) * .96, Math.max(...pts.map(p => p[1])) * 1.02], [h - 16, 6]);
    const ln = d3.line().x(p => x(p[0])).y(p => y(p[1])), ar = d3.area().x(p => x(p[0])).y0(h - 16).y1(p => y(p[1]));
    const cur = pts.find(p => p[0] === year), a = pts[0], z = pts[pts.length - 1];
    return `<h3>Population, ${a[0]} to ${z[0]}</h3><svg class="spark" viewBox="0 0 ${w} ${h}"><path d="${ar(pts)}" fill="rgba(92,187,224,.16)"/><path d="${ln(pts)}" fill="none" stroke="#5cbbe0" stroke-width="2"/>
      ${cur && year !== Y1 ? `<circle cx="${x(cur[0])}" cy="${y(cur[1])}" r="4" fill="#f2c14e"/>` : ''}
      <text x="4" y="${h - 2}" class="sp">${a[0]} · ${big(a[1])}</text><text x="${w - 4}" y="${h - 2}" text-anchor="end" class="sp">${z[0]} · ${big(z[1])}</text></svg>`;
  }
  const srcNote = () => `<p class="src">Population: World Bank ${Y0} to 2025, plus the 2026 file you provided (also the source of age, fertility, urban share and migration). GDP: World Bank, current US$, latest year available. Cities and borders: Natural Earth; city sizes are approximate.</p>`;
  function renderPanel() {
    if (selK) return kPanel();
    if (!selC) {
      const wp = list.filter(f => f.d.pop), total = d3.sum(wp, f => f.d.pop), top = wp.slice().sort((a, b) => b.d.pop - a.d.pop).slice(0, 8);
      panel.innerHTML = `<div class="intro"><h2>World Atlas</h2>
        <p>Tap a country for its population history, GDP, capital, languages, currency, neighbours, provinces and cities. Drag the globe to spin it, pinch or scroll to zoom. Pick Population on the bottom bar and press play to watch ${Y1 - Y0} years of growth.</p>
        <div class="big">${list.length} countries</div><p>About ${big(total)} people in ${Y1}.</p>
        <button class="go gold" id="kb">Explore Kurdistan: four parts</button>
        <h3>Most populous countries</h3>
        <ul class="top">${top.map(f => `<li data-id="${f.id}">${flag(f.d)}${f.d.en}<span>${big(f.d.pop)}</span></li>`).join('')}</ul>
        <button class="go" id="rnd">Random country</button>
        <h3>Add newer data</h3><p class="hint">Import a CSV with an ISO3 country code, a year and a value (World Bank style, long or one column per year). It updates the map right away.</p>
        <div class="imp"><select id="impKind"><option value="pop">Population</option><option value="gdp">GDP (current US$)</option></select><label class="go file">Choose CSV<input type="file" id="impFile" accept=".csv,text/csv,text/plain" hidden></label></div><p class="hint" id="impMsg"></p>${srcNote()}</div>`;
      panel.querySelectorAll('.top li').forEach(li => li.onclick = () => select(byId[li.dataset.id]));
      document.getElementById('rnd').onclick = () => select(list[Math.floor(Math.random() * list.length)]);
      document.getElementById('kb').onclick = () => selectKurd('all');
      document.getElementById('impFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; const kind = document.getElementById('impKind').value, txt = await f.text(), msg = importData(kind, txt);
        try { if (!/^Need|^Empty/.test(msg)) localStorage.setItem('atlas-' + kind, txt); } catch (_) { } const m = document.getElementById('impMsg'); if (m) m.textContent = msg; };
      return;
    }
    const d = selC.d, nbs = d.bor.map(a => byA3[a]).filter(Boolean), pv = (provBy[d.cca3] || []).map(p => p.properties.name).filter(Boolean).sort();
    const cc = cities.filter(c => c.a3 === d.cca3 && !c.cap).sort((a, b) => b.pop - a.pop).slice(0, 8);
    panel.innerHTML = `<div class="hero"><img class="flag" src="flags/${d.cca2}.svg" alt=""><div class="hshade"></div><button class="x" aria-label="Close">×</button>
        <div class="htxt"><h2>${d.en}</h2><p class="sub">${d.off}${d.nat && d.nat !== d.en ? ' · ' + d.nat : ''}</p></div></div>
      <div class="kpis">${kpi('Population' + (d.py ? ' · ' + d.py : ''), d.pop ? big(d.pop) : '—')}${kpi('Area', d.area ? big(d.area) + ' km²' : '—')}${kpi('GDP per person' + (d.gy ? ' · ' + d.gy : ''), d.gpc ? '$' + nf.format(Math.round(d.gpc)) : '—')}</div>
      <dl class="grid">
        ${st('Capital', d.cap.length ? d.cap.join(', ') : '—')}${st('Region', d.sub || REG[d.reg] || d.reg)}
        ${st('GDP' + (d.gy ? ' · ' + d.gy : ''), usd(d.gdp))}${st('Change, 10 years', d.gr != null ? (d.gr > 0 ? '+' : '') + nf1.format(d.gr) + '%' : '—')}
        ${st('Yearly change', d.yc != null ? (d.yc > 0 ? '+' : '') + nf1.format(d.yc) + '%' : '—')}${st('Median age', d.ma ? nf1.format(d.ma) + ' years' : '—')}
        ${st('Fertility rate', d.fr ? nf1.format(d.fr) + ' births per woman' : '—')}${st('Urban population', d.up ? nf1.format(d.up) + '%' : '—')}
        ${st('Net migration', d.mig != null ? (d.mig > 0 ? '+' : '') + nf.format(Math.round(d.mig)) + ' per year' : '—')}${st('Density', d.dens ? nf1.format(d.dens) + ' people per km²' : '—')}
        ${st('Calling code', d.call || '—')}${st('Internet domain', d.tld || '—')}
      </dl>
      ${spark(d)}
      ${d.lang.length ? `<h3>Languages</h3>${tags(d.lang)}` : ''}${d.cur.length ? `<h3>Currency</h3>${tags(d.cur)}` : ''}
      <h3>${nbs.length ? 'Land neighbours' : 'Geography'}</h3>
      <div class="tags">${nbs.map(f => `<button class="nb" data-id="${f.id}">${flag(f.d)}${f.d.en}</button>`).join('')}
        ${!nbs.length ? '<span class="tag">No land borders</span>' : ''}${d.land ? '<span class="tag">Landlocked</span>' : ''}${d.un ? '<span class="tag">UN member</span>' : ''}</div>
      ${cc.length ? `<h3>Largest cities</h3><div class="tags">${cc.map(c => `<button class="nb" data-c="${c.n}|${c.a3}">${c.n}<small>${big(c.pop)}</small></button>`).join('')}</div>` : ''}
      ${pv.length ? `<h3>Provinces and regions (${pv.length})</h3><div class="tags">${pv.map(n => `<span class="tag">${n}</span>`).join('')}</div>` : ''}
      ${Object.values(KP).some(p => p.a3 === d.cca3) ? `<button class="go gold" id="kb">See this country's part of Kurdistan</button>` : ''}${srcNote()}`;
    panel.querySelector('.x').onclick = deselect;
    panel.querySelectorAll('.nb[data-id]').forEach(b => b.onclick = () => select(byId[b.dataset.id]));
    panel.querySelectorAll('.nb[data-c]').forEach(b => b.onclick = () => { const [n, a] = b.dataset.c.split('|'); selectCity(cities.find(c => c.n === n && c.a3 === a)); });
    const kb = document.getElementById('kb'); if (kb) kb.onclick = () => selectKurd(kparts.find(k => KP[k].a3 === d.cca3));
  }
  function importData(kind, text) {
    let rows; try { rows = d3.csvParse(text); } catch (_) { return 'Empty file'; }
    if (!rows.length) return 'Empty file';
    const cols = rows.columns, low = cols.map(c => c.toLowerCase().trim()), ci = low.findIndex(c => /country code|iso3|iso_a3|alpha-3|^code$|^cca3$/.test(c));
    if (ci < 0) return 'Need a country code column (ISO3, for example IRN).';
    const cc = cols[ci], yc = cols.filter(c => /^\d{4}/.test(c.trim())), vals = [], num = x => parseFloat(String(x).replace(/[, ]/g, ''));
    if (yc.length) rows.forEach(r => yc.forEach(y => { const v = num(r[y]); if (isFinite(v)) vals.push([String(r[cc]).trim().toUpperCase(), parseInt(y), v]); }));
    else { const yi = low.findIndex(c => /year|date/.test(c)), vi = low.findIndex((c, i) => i !== ci && i !== yi && /value|pop|gdp|^v$/.test(c));
      if (yi < 0 || vi < 0) return 'Need year and value columns.';
      rows.forEach(r => { const v = num(r[cols[vi]]), y = parseInt(r[cols[yi]]); if (isFinite(v) && y) vals.push([String(r[cc]).trim().toUpperCase(), y, v]); }); }
    const ok = vals.filter(v => byA3[v[0]] && v[1] >= Y0); if (!ok.length) return 'No rows matched known country codes.';
    const hit = new Set(); let maxY = 0;
    if (kind === 'pop') {
      maxY = Math.max(Y1, ...ok.map(v => v[1]));
      list.forEach(f => { const d = f.d; if (d.ph) while (d.ph.length < maxY - Y0 + 1) d.ph.push(null); });
      ok.forEach(([a, y, v]) => { const d = byA3[a].d; if (!d.ph) d.ph = Array(maxY - Y0 + 1).fill(null); d.ph[y - Y0] = v; hit.add(a); });
      Y1 = maxY; yr.max = Y1; year = Y1; yr.value = Y1; yo.textContent = Y1;
      list.forEach(f => { const d = f.d; if (!d.ph) return; let i = d.ph.length - 1; while (i > 0 && d.ph[i] == null) i--; d.pop = d.ph[i]; d.py = Y0 + i; const b = d.ph[i - 10]; d.gr = d.pop && b ? (d.pop / b - 1) * 100 : d.gr; d.dens = d.pop && d.area ? d.pop / d.area : null; });
    } else {
      const latest = {}; ok.forEach(([a, y, v]) => { if (!latest[a] || latest[a][0] < y) latest[a] = [y, v]; });
      Object.entries(latest).forEach(([a, [y, v]]) => { const d = byA3[a].d, p = d.ph && d.ph[y - Y0] != null ? d.ph[y - Y0] : d.pop; d.gdp = v; d.gy = y; d.gpc = p ? v / p : null; hit.add(a); maxY = Math.max(maxY, y); });
    }
    paint(); renderPanel();
    return `Imported ${ok.length} values for ${hit.size} countries (up to ${maxY}).`;
  }
  try { ['pop', 'gdp'].forEach(k => { const t = localStorage.getItem('atlas-' + k); if (t) importData(k, t); }); } catch (_) { }
  function kPanel() {
    const kc = cities.filter(c => c.k).sort((a, b) => b.pop - a.pop).slice(0, 14);
    panel.innerHTML = `<div class="hero"><img class="flag" src="${kFlagSrc}" alt=""><div class="hshade"></div><button class="x" aria-label="Close">×</button>
        <div class="htxt"><h2>Kurdistan</h2><p class="sub">The Kurdish homeland, spread across four countries</p></div></div>
      <div class="kpis">${kpi('Parts', '4')}${kpi('Provinces shown', String(kf.length))}${kpi('Kurdish people', '30–40 million')}</div>
      <dl class="grid">${st('Languages', 'Kurdish (Kurmanji, Sorani, Southern Kurdish), Zazaki, Gorani', 1)}${st('Countries', 'Türkiye, Iraq, Iran, Syria', 1)}</dl>
      <div class="note">Kurdistan is not an internationally recognized sovereign state. It is shown here as Greater Kurdistan, as drawn on Kurdish maps, built from whole provinces, so the borders are approximate. Population figures are estimates and vary by source.</div>
      <h3>The four parts</h3>
      ${kparts.map(k => { const p = KP[k]; return `<div class="part${selK === k ? ' act' : ''}"><h4><i style="background:${p.col}"></i>${k} <span style="color:var(--muted);font-weight:400;font-size:14px">${p.dir} · ${p.ct}</span></h4>
        <p>${p.txt}</p>${tags(p.names)}<button class="go" data-k="${k}" style="height:38px;margin-top:10px">Show ${k}</button></div>`; }).join('')}
      <button class="go" id="all">Show all four parts</button>
      <h3>Largest cities</h3><div class="tags">${kc.map(c => `<button class="nb" data-c="${c.n}|${c.a3}">${c.n}<small>${big(c.pop)}</small></button>`).join('')}</div>${srcNote()}`;
    panel.querySelector('.x').onclick = deselect;
    panel.querySelectorAll('[data-k]').forEach(b => b.onclick = () => selectKurd(b.dataset.k));
    panel.querySelectorAll('.nb[data-c]').forEach(b => b.onclick = () => { const [n, a] = b.dataset.c.split('|'); const c = cities.find(c => c.n === n && c.a3 === a); flyTo({ type: 'Point', coordinates: c.ll }, [c.ll[1], c.ll[0]]); });
    document.getElementById('all').onclick = () => selectKurd('all');
  }

  /* ---------- search ---------- */
  const q = document.getElementById('q'), res = document.getElementById('res'); let hits = [], hi = 0;
  const fix = s => (s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const kItems = [{ k: 'all', t: 'Kurdistan', s: 'Four parts' }, ...kparts.map(k => ({ k, t: k, s: `Kurdistan · ${KP[k].dir} (${KP[k].ct})` }))];
  q.addEventListener('input', () => {
    const s = fix(q.value); if (!s) { res.hidden = true; return; }
    const c_ = list.filter(f => [f.d.en, f.d.off, f.d.cca3, ...f.d.cap].some(x => x && fix(x).includes(s))).slice(0, 4).map(f => ({ f, img: `flags/${f.d.cca2}.svg`, t: f.d.en, s: f.d.cap[0] || '' }));
    const k_ = kItems.filter(i => fix(i.t).includes(s) || (i.k === 'all' && 'kurd'.includes(s))).map(i => ({ ...i, img: kFlagSrc }));
    const y_ = cities.filter(c => fix(c.n).includes(s)).sort((a, b) => b.pop - a.pop).slice(0, 3).map(c => ({ c, t: c.n, s: 'City · ' + (byA3[c.a3] ? byA3[c.a3].d.en : '') }));
    const p_ = pf.filter(p => p.properties.name && fix(p.properties.name).includes(s) && byA3[p.properties.adm0_a3]).slice(0, 3).map(p => ({ p, t: p.properties.name, s: 'Province · ' + byA3[p.properties.adm0_a3].d.en }));
    hits = [...k_, ...c_, ...y_, ...p_].slice(0, 8); hi = 0;
    res.innerHTML = hits.map((h, i) => `<li data-i="${i}" class="${i ? '' : 'on'}">${h.img ? `<img src="${h.img}" alt="">` : '<span style="width:26px"></span>'}${h.t}<small>${h.s}</small></li>`).join('') || '<li>Nothing found</li>';
    res.hidden = false; res.querySelectorAll('li[data-i]').forEach(li => li.onclick = () => pick(hits[li.dataset.i]));
  });
  q.addEventListener('keydown', e => {
    if (e.key === 'Enter' && hits[hi]) pick(hits[hi]); else if (e.key === 'Escape') { q.value = ''; res.hidden = true; }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; res.querySelectorAll('li').forEach((li, i) => li.classList.toggle('on', i === hi)); }
  });
  function pick(h) { q.value = ''; res.hidden = true; q.blur(); if (h.k) selectKurd(h.k); else if (h.f) select(h.f); else if (h.c) selectCity(h.c); else { select(byA3[h.p.properties.adm0_a3]); selectProv(h.p); } }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.activeElement !== q) deselect(); });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) res.hidden = true; });

  document.getElementById('grab').onclick = () => { const o = ['peek', 'half', 'full']; setSheet(o[(o.indexOf(app.dataset.sheet) + 1) % 3]); };
  const tgs = document.getElementById('tgs'), lb = document.getElementById('layersBtn');
  lb.onclick = e => { e.stopPropagation(); const on = tgs.classList.toggle('open'); lb.setAttribute('aria-expanded', on); };
  document.addEventListener('click', e => { if (!e.target.closest('#tgs') && !e.target.closest('#layersBtn')) { tgs.classList.remove('open'); lb.setAttribute('aria-expanded', false); } });
  new ResizeObserver(resize).observe(stage);
  sunNight(); resize(); paint(); setLayers(); renderPanel();
  glEl.style.display = 'block'; fit();
  function makeGL() { try {
    return window.createGL && window.THREE ? window.createGL({
      el: glEl, feats, kf, KP, kparts, cnData, perf: () => perf,
      insets: () => [inT, inB],
      state: () => ({ selC, selK, showK, showP, showC, showN, sat: showSat, mode, filter, spin }),
      provData: () => provData, cityData: () => cityData, labelCities: () => labCities, fill: fillOf,
      tip: {
        poly: d => d.t === 'c' ? `<div class="gt"><img src="flags/${d.f.d.cca2}.svg" alt=""><div><b>${d.f.d.en}</b><small>${subTip(d.f)}</small></div></div>`
          : d.t === 'k' ? `<div class="gt"><img src="${kFlagSrc}" alt=""><div><b>${d.f.properties.name}</b><small>Kurdistan · ${d.f.properties.part}</small></div></div>`
          : d.t === 'p' ? `<div class="gt"><div><b>${d.f.properties.name}</b><small>Province</small></div></div>` : '',
        city: c => `<div class="gt"><div><b>${c.n}</b><small>${c.cap ? 'Capital' : 'City'} · ${byA3[c.a3] ? byA3[c.a3].d.en : ''} · about ${big(c.pop)}</small></div></div>`
      },
      on: { country: f => select(f), kurd: p => selectKurd(p), prov: p => selectProv(p), city: c => selectCity(c), deselect: () => deselect(), interact: () => { spin = false; } }
    }) : null;
  } catch (err) { console.warn('WebGL globe unavailable, using the SVG globe', err); return null; } }
  G = makeGL();
  if (G) { svg.style('display', 'none'); stage.classList.add('glmode'); fit(); G.sun(sunLon, sunLat); G.sync(); } else glEl.style.display = 'none';
  document.querySelectorAll('#perf button').forEach(b => {
    b.classList.toggle('on', b.dataset.p === perf);
    b.onclick = () => {
      perf = b.dataset.p; try { localStorage.setItem('atlas-perf', perf); } catch (_) { }
      document.querySelectorAll('#perf button').forEach(x => x.classList.toggle('on', x === b));
      spin = perf === 'full' && !matchMedia('(prefers-reduced-motion:reduce)').matches;
      if (G) { G.destroy(); G = makeGL(); if (G) { G.resize(); G.sun(sunLon, sunLat); G.sync(); } else { glEl.style.display = 'none'; svg.style('display', null); stage.classList.remove('glmode'); } }
      flatLo = !(tf.k < 3); draw();
    };
  });
  window.__atlas = { get gl() { return G; }, selectKurd, setView, importData, KP, cities, MODES, setYear, select, byA3 };
})();
