/* ============================================================================
   app.js — Logique du CRM E2C (vues, graphiques, carte, import/export)
   ============================================================================ */
(function () {
  'use strict';

  const D = window.E2C_DATA;
  const { DOMAINES, VILLES, STATUTS, EVALUATIONS } = D;
  const domaineById = D.domaineById;

  /* ---------------- État global ---------------- */
  const state = {
    view: 'dashboard',
    recherche: '',
    domaine: null,          // filtre domaine actif (drill-down compris)
    statut: null,           // filtre statut actif
    stagiaires: D.stagiaires,   // mutable (ajouts / imports)
    entreprises: D.entreprises,
  };
  const entrepriseById = (id) => state.entreprises.find((e) => e.id === id);
  const stagiaireById = (id) => state.stagiaires.find((s) => s.id === id);

  /* ---------------- Utilitaires ---------------- */
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (iso) => {
    if (!iso) return '—';
    const [y, m, d] = iso.split('-').map(Number);
    return String(d).padStart(2, '0') + '/' + String(m).padStart(2, '0') + '/' + y;
  };
  const statutBadge = (statut) => {
    const map = {
      'En stage': 'bg-cyan-100 text-cyan-800',
      'Stage terminé': 'bg-emerald-100 text-emerald-800',
      'En recherche': 'bg-amber-100 text-amber-800',
    };
    return '<span class="badge ' + (map[statut] || 'bg-slate-100 text-slate-700') + '">' + esc(statut) + '</span>';
  };
  const evalBadge = (ev) => {
    const map = {
      'Positif': 'bg-emerald-100 text-emerald-800',
      'À suivre': 'bg-amber-100 text-amber-800',
      'Embauche à la clé': 'bg-violet-100 text-violet-800',
    };
    return '<span class="badge ' + (map[ev] || 'bg-slate-100 text-slate-700') + '">' + esc(ev) + '</span>';
  };
  const domaineBadge = (id) => {
    const d = domaineById(id);
    if (!d) return '';
    return '<span class="badge text-white" style="background:' + d.couleur + '">' + esc(d.nom) + '</span>';
  };
  function computeStatut(s) {
    if (s.statutForce) return s.statutForce;
    const now = new Date();
    if (s.stages.some((st) => new Date(st.dateFin + 'T23:59:59') >= now)) return 'En stage';
    const last = s.stages.reduce((m, st) => Math.max(m, new Date(st.dateFin).getTime()), 0);
    if (last && (now.getTime() - last) < 90 * 864e5) return 'En recherche';
    return 'Stage terminé';
  }
  const tousLesStages = () => state.stagiaires.flatMap((s) => s.stages.map((st) => ({ st, s })));
  const entreprisesActives = () => {
    const ids = new Set(tousLesStages().map(({ st }) => st.entrepriseId));
    return state.entreprises.filter((e) => ids.has(e.id));
  };
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.remove('opacity-0');
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.add('opacity-0'), 2600);
  }
  const icons = () => window.lucide && lucide.createIcons();

  /* ================= NAVIGATION ================= */
  const TITLES = {
    dashboard: ['Tableau de bord', 'Vue d’ensemble des stages et du réseau d’entreprises partenaires'],
    explorer: ['Stagiaires & domaines', 'Recherchez, filtrez et ouvrez la fiche détaillée de chaque jeune'],
    carte: ['Carte des entreprises', 'Tous les lieux de stage partenaires géolocalisés en France'],
    gestion: ['Gestion & import', 'Ajoutez des stagiaires, importez un fichier CSV/JSON, exportez les données'],
  };
  function showView(view) {
    state.view = view;
    $$('.view').forEach((v) => v.classList.add('hidden'));
    $('#view-' + view).classList.remove('hidden');
    $$('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
    const [t, sub] = TITLES[view];
    $('#page-title').textContent = t;
    $('#page-sub').textContent = sub;
    $('#sidebar').classList.add('-translate-x-full');
    $('#sidebar-backdrop').classList.add('hidden');
    if (view === 'carte') {
      setTimeout(() => { initMap(); renderMap(); if (map) map.invalidateSize(); }, 60);
    }
    icons();
  }

  /* ================= KPIs & GRAPHIQUES ================= */
  let chartDomaines, chartStatuts, chartMois;

  function refreshKPIs() {
    const stages = tousLesStages();
    $('#kpi-stagiaires').textContent = state.stagiaires.length;
    $('#kpi-stages').textContent = stages.length;
    $('#kpi-entreprises').textContent = entreprisesActives().length;
    const ok = stages.filter(({ st }) => st.evaluation === 'Positif' || st.evaluation === 'Embauche à la clé').length;
    const emb = stages.filter(({ st }) => st.evaluation === 'Embauche à la clé').length;
    const pct = stages.length ? Math.round((ok / stages.length) * 100) : 0;
    $('#kpi-satisfaction').textContent = pct + ' %';
    $('#kpi-satisfaction-sub').textContent = 'Retours positifs + embauches à la clé (' + stages.length + ' stages, dont ' + (stages.length ? Math.round((emb / stages.length) * 100) : 0) + ' % d’embauche)';
  }

  function dataDomaines() {
    return DOMAINES.map((d) => ({
      id: d.id, nom: d.nom, couleur: d.couleur,
      count: tousLesStages().filter(({ st }) => st.domaine === d.id).length,
    }));
  }

  function refreshCharts() {
    const dataD = dataDomaines();

    if (!chartDomaines) {
      chartDomaines = new Chart($('#chart-domaines'), {
        type: 'bar',
        data: {
          labels: dataD.map((d) => d.nom),
          datasets: [{ label: 'Nombre de stages', data: dataD.map((d) => d.count), backgroundColor: dataD.map((d) => d.couleur), borderRadius: 8, maxBarThickness: 34 }],
        },
        options: {
          indexAxis: 'y', responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ' ' + c.parsed.x + ' stages' } } },
          scales: { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { grid: { display: false } } },
          onClick: (evt, elements) => {
            if (elements.length) drillDown(dataD[elements[0].index].id);
          },
          onHover: (evt, el) => { evt.native.target.style.cursor = el.length ? 'pointer' : 'default'; },
        },
      });
    } else {
      chartDomaines.data.labels = dataD.map((d) => d.nom);
      chartDomaines.data.datasets[0].data = dataD.map((d) => d.count);
      chartDomaines.data.datasets[0].backgroundColor = dataD.map((d) => d.couleur);
      chartDomaines.update();
    }

    const counts = { 'En stage': 0, 'Stage terminé': 0, 'En recherche': 0 };
    state.stagiaires.forEach((s) => { counts[computeStatut(s)]++; });
    const statutData = [
      { label: 'En stage', value: counts['En stage'], color: '#06b6d4' },
      { label: 'Stage terminé', value: counts['Stage terminé'], color: '#10b981' },
      { label: 'En recherche', value: counts['En recherche'], color: '#f59e0b' },
    ];
    if (!chartStatuts) {
      chartStatuts = new Chart($('#chart-statuts'), {
        type: 'doughnut',
        data: { labels: statutData.map((s) => s.label), datasets: [{ data: statutData.map((s) => s.value), backgroundColor: statutData.map((s) => s.color), borderWidth: 2, borderColor: '#fff' }] },
        options: { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } } },
      });
    } else {
      chartStatuts.data.labels = statutData.map((s) => s.label);
      chartStatuts.data.datasets[0].data = statutData.map((s) => s.value);
      chartStatuts.update();
    }

    const mois = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];
    const parMois = new Array(12).fill(0);
    tousLesStages().forEach(({ st }) => {
      const m = Number(st.dateDebut.slice(5, 7)) - 1, y = st.dateDebut.slice(0, 4);
      if (y === '2025') parMois[m]++;
    });
    if (!chartMois) {
      chartMois = new Chart($('#chart-mois'), {
        type: 'line',
        data: {
          labels: mois,
          datasets: [{
            label: 'Stages commencés', data: parMois, borderColor: '#0e7490', backgroundColor: 'rgba(6,182,212,.15)',
            fill: true, tension: 0.35, pointRadius: 4, pointBackgroundColor: '#06b6d4',
          }],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
      });
    } else {
      chartMois.data.datasets[0].data = parMois;
      chartMois.update();
    }
  }

  /* Drill-down : clic sur une barre de domaine -> explorateur filtré */
  function drillDown(domaineId) {
    state.domaine = domaineId;
    state.statut = null;
    syncFiltresUI();
    renderExplorer();
    const d = domaineById(domaineId);
    const n = tousLesStages().filter(({ st }) => st.domaine === domaineId).length;
    const alerte = $('#alerte-domaine');
    $('#alerte-domaine-texte').innerHTML = '<i data-lucide="filter" class="inline w-4 h-4 mr-1"></i> Filtre actif : <b>' + esc(d.nom) + '</b> — ' + n + ' stage(s) concerné(s).';
    alerte.classList.remove('hidden');
    icons();
    showView('explorer');
    toast('Filtre « ' + d.nom + ' » appliqué');
  }

  /* ================= EXPLORATEUR ================= */
  function matchRecherche(s) {
    if (!state.recherche) return true;
    const q = norm(state.recherche);
    const hay = [s.nom, s.prenom, s.referent, s.adresse,
      ...s.stages.map((st) => {
        const e = entrepriseById(st.entrepriseId);
        return [st.poste, e ? e.nom : '', e ? e.ville : '', e ? e.maitre.nom : ''].join(' ');
      })].join(' ');
    return norm(hay).includes(q);
  }
  function stagiairesFiltres() {
    return state.stagiaires.filter((s) => {
      if (state.domaine && !s.stages.some((st) => st.domaine === state.domaine)) return false;
      if (state.statut && computeStatut(s) !== state.statut) return false;
      return matchRecherche(s);
    });
  }

  function renderExplorer() {
    const liste = stagiairesFiltres();
    $('#explorer-count').textContent = liste.length + ' stagiaire(s) affiché(s) sur ' + state.stagiaires.length;
    const cont = $('#explorer-results');
    if (!liste.length) {
      cont.innerHTML = '<div class="col-span-full card text-center text-slate-500 text-sm py-10"><i data-lucide="search-x" class="w-8 h-8 mx-auto mb-2 text-slate-300"></i>Aucun stagiaire ne correspond aux filtres.</div>';
      icons();
      return;
    }
    cont.innerHTML = liste.map((s) => {
      const st = computeStatut(s);
      const dernier = s.stages[s.stages.length - 1];
      const e = dernier ? entrepriseById(dernier.entrepriseId) : null;
      const domainesUniques = [...new Set(s.stages.map((x) => x.domaine))];
      return '' +
      '<article class="card stage-card" data-stagiaire="' + s.id + '">' +
        '<div class="flex items-start justify-between gap-3">' +
          '<div class="flex items-center gap-3 min-w-0">' +
            '<div class="w-11 h-11 rounded-full bg-navy-800 text-cyan-300 flex items-center justify-center font-bold shrink-0">' + esc((s.prenom[0] || '') + (s.nom[0] || '')) + '</div>' +
            '<div class="min-w-0">' +
              '<h3 class="font-bold text-navy-900 truncate">' + esc(s.prenom + ' ' + s.nom) + '</h3>' +
              '<p class="text-xs text-slate-500">' + s.age + ' ans · Réf. ' + esc(s.referent) + '</p>' +
            '</div>' +
          '</div>' +
          statutBadge(st) +
        '</div>' +
        '<div class="flex flex-wrap gap-1.5 mt-3">' + domainesUniques.map((d) => domaineBadge(d)).join('') + '</div>' +
        '<div class="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">' +
          '<p class="flex items-center gap-1.5"><i data-lucide="briefcase" class="w-3.5 h-3.5 text-slate-400"></i>' + esc(dernier ? dernier.poste : 'Aucun stage') + '</p>' +
          '<p class="flex items-center gap-1.5"><i data-lucide="building-2" class="w-3.5 h-3.5 text-slate-400"></i>' + esc(e ? e.nom + ' — ' + e.ville : '—') + '</p>' +
          '<p class="flex items-center gap-1.5"><i data-lucide="layers" class="w-3.5 h-3.5 text-slate-400"></i>' + s.stages.length + ' stage(s) dans l’historique</p>' +
        '</div>' +
      '</article>';
    }).join('');
    cont.querySelectorAll('[data-stagiaire]').forEach((el) =>
      el.addEventListener('click', () => openDrawer(el.dataset.stagiaire)));
    icons();
  }

  function syncFiltresUI() {
    $('#filtre-recherche').value = state.recherche;
    $('#filtre-domaine').value = state.domaine || '';
    $('#filtre-statut').value = state.statut || '';
  }

  function initFiltres() {
    const selD = $('#filtre-domaine');
    selD.innerHTML = '<option value="">Tous les domaines</option>' + DOMAINES.map((d) => '<option value="' + d.id + '">' + esc(d.nom) + '</option>').join('');
    const selS = $('#filtre-statut');
    selS.innerHTML = '<option value="">Tous les statuts</option>' + STATUTS.map((s) => '<option>' + esc(s) + '</option>').join('');

    $('#filtre-recherche').addEventListener('input', (e) => { state.recherche = e.target.value; renderExplorer(); });
    selD.addEventListener('change', (e) => {
      state.domaine = e.target.value || null;
      $('#alerte-domaine').classList.toggle('hidden', !state.domaine);
      if (state.domaine) {
        const d = domaineById(state.domaine);
        $('#alerte-domaine-texte').innerHTML = '<b>' + esc(d.nom) + '</b> sélectionné — cliquez sur ✕ pour retirer le filtre.';
        icons();
      }
      renderExplorer();
    });
    selS.addEventListener('change', (e) => { state.statut = e.target.value || null; renderExplorer(); });
    $('#btn-reset-filtres').addEventListener('click', () => {
      state.recherche = ''; state.domaine = null; state.statut = null;
      syncFiltresUI(); $('#alerte-domaine').classList.add('hidden');
      renderExplorer();
    });
    $('#alerte-domaine-close').addEventListener('click', () => {
      state.domaine = null; syncFiltresUI(); $('#alerte-domaine').classList.add('hidden'); renderExplorer();
    });

    $('#explorer-results').addEventListener('click', () => {});
  }

  /* ================= DRAWER DÉTAIL ================= */
  let miniMap = null;
  function openDrawer(id) {
    const s = stagiaireById(id);
    if (!s) return;
    const st = computeStatut(s);
    const stages = s.stages.slice().sort((a, b) => b.dateDebut.localeCompare(a.dateDebut));
    const dernier = stages[0];
    const e0 = dernier ? entrepriseById(dernier.entrepriseId) : null;

    $('#drawer-content').innerHTML =
      '<div class="sticky top-0 bg-white z-10 border-b border-slate-200 px-5 py-4 flex items-start justify-between">' +
        '<div class="flex items-center gap-3">' +
          '<div class="w-12 h-12 rounded-full bg-navy-800 text-cyan-300 flex items-center justify-center font-extrabold text-lg">' + esc((s.prenom[0] || '') + (s.nom[0] || '')) + '</div>' +
          '<div><h2 class="font-extrabold text-navy-900 text-lg leading-tight">' + esc(s.prenom + ' ' + s.nom) + '</h2>' +
          '<p class="text-xs text-slate-500">' + s.age + ' ans · Réf. E2C : ' + esc(s.referent) + '</p></div>' +
        '</div>' +
        '<button id="drawer-close" class="p-2 rounded-lg hover:bg-slate-100 text-slate-500"><i data-lucide="x" class="w-5 h-5"></i></button>' +
      '</div>' +
      '<div class="px-5 py-5 space-y-5">' +
        '<div class="flex flex-wrap items-center gap-2">' + statutBadge(st) +
          (s.source && s.source !== 'demo' ? '<span class="badge bg-slate-100 text-slate-600"><i data-lucide="file-spreadsheet" class="w-3 h-3"></i>' + esc(s.source) + '</span>' : '') +
          '<span class="badge bg-navy-50 text-navy-700">' + s.stages.length + ' stage(s)</span>' +
        '</div>' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">' +
          '<a href="mailto:' + esc(s.email) + '" class="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-cyan-50 transition"><i data-lucide="mail" class="w-4 h-4 text-cyan-600"></i><span class="truncate">' + esc(s.email) + '</span></a>' +
          '<a href="tel:' + esc(s.tel) + '" class="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-cyan-50 transition"><i data-lucide="phone" class="w-4 h-4 text-cyan-600"></i>' + esc(s.tel) + '</a>' +
          '<p class="sm:col-span-2 flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 text-slate-600"><i data-lucide="map-pin" class="w-4 h-4 text-cyan-600 shrink-0"></i>' + esc(s.adresse) + '</p>' +
        '</div>' +

        '<div><h3 class="font-bold text-navy-900 mb-3 flex items-center gap-2"><i data-lucide="history" class="w-4.5 h-4.5 w-5 h-5 text-cyan-600"></i> Historique des stages</h3>' +
          '<div>' + stages.map((stg) => {
            const e = entrepriseById(stg.entrepriseId);
            const d = domaineById(stg.domaine);
            return '<div class="timeline-item pb-4">' +
              '<span class="timeline-dot" style="background:' + (d ? d.couleur : '#94a3b8') + '"></span>' +
              '<div class="rounded-xl border border-slate-200 p-3">' +
                '<div class="flex flex-wrap items-center gap-2 mb-1">' + domaineBadge(stg.domaine) + evalBadge(stg.evaluation) + '</div>' +
                '<p class="font-bold text-sm text-navy-900">' + esc(stg.poste) + '</p>' +
                '<p class="text-xs text-slate-600 mt-0.5"><i data-lucide="building-2" class="inline w-3.5 h-3.5"></i> ' + esc(e ? e.nom : '—') + (e ? ' — ' + esc(e.ville) : '') + '</p>' +
                '<p class="text-xs text-slate-500 mt-0.5"><i data-lucide="calendar" class="inline w-3.5 h-3.5"></i> ' + fmtDate(stg.dateDebut) + ' → ' + fmtDate(stg.dateFin) + '</p>' +
              '</div>' +
            '</div>';
          }).join('') + '</div>' +
        '</div>' +

        (e0 ? '<div class="rounded-xl border border-cyan-200 bg-cyan-50/60 p-4">' +
          '<h3 class="font-bold text-navy-900 mb-2 flex items-center gap-2"><i data-lucide="contact" class="w-5 h-5 text-cyan-600"></i> Maître de stage — ' + esc(e0.nom) + '</h3>' +
          '<p class="text-sm font-semibold">' + esc(e0.maitre.nom) + ' <span class="text-xs font-medium text-slate-500">· ' + esc(e0.maitre.fonction) + '</span></p>' +
          '<p class="text-xs text-slate-600 mt-1"><i data-lucide="map-pin" class="inline w-3.5 h-3.5"></i> ' + esc(e0.adresse) + '</p>' +
          '<div class="flex flex-wrap gap-2 mt-3">' +
            '<button class="btn-primary !py-2 !text-xs" data-copy="' + esc(e0.maitre.email) + '"><i data-lucide="copy" class="w-3.5 h-3.5"></i> Copier l’email</button>' +
            '<a class="btn-ghost !py-2 !text-xs" href="tel:' + esc(e0.maitre.tel) + '"><i data-lucide="phone-call" class="w-3.5 h-3.5"></i> Appeler</a>' +
            '<a class="btn-ghost !py-2 !text-xs" href="mailto:' + esc(e0.maitre.email) + '"><i data-lucide="mail" class="w-3.5 h-3.5"></i> Écrire</a>' +
          '</div>' +
          '<p class="text-xs text-slate-500 mt-2">' + esc(e0.maitre.tel) + ' · ' + esc(e0.maitre.email) + '</p>' +
        '</div>' : '') +

        '<div><h3 class="font-bold text-navy-900 mb-2 flex items-center gap-2"><i data-lucide="map" class="w-5 h-5 text-cyan-600"></i> Localisation des entreprises d’accueil</h3>' +
          '<div id="mini-map" class="rounded-xl border border-slate-200" style="height:220px"></div>' +
        '</div>' +
      '</div>';

    $('#drawer-backdrop').classList.remove('hidden');
    $('#drawer').classList.remove('translate-x-full');
    $('#drawer-close').addEventListener('click', closeDrawer);
    $('#drawer-backdrop').addEventListener('click', closeDrawer);
    $('#drawer-content').querySelectorAll('[data-copy]').forEach((b) =>
      b.addEventListener('click', () => copyText(b.dataset.copy, 'Email copié dans le presse-papiers')));
    icons();

    /* Mini-carte centrée sur la dernière entreprise de stage */
    setTimeout(() => {
      const mm = $('#mini-map');
      if (!mm || !window.L) return;
      miniMap = L.map('mini-map', { scrollWheelZoom: false }).setView([e0 ? e0.lat : 46.6, e0 ? e0.lng : 2.5], e0 ? 12 : 5);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(miniMap);
      const marks = [];
      stages.forEach((stg) => {
        const e = entrepriseById(stg.entrepriseId);
        if (!e) return;
        const d = domaineById(stg.domaine);
        L.marker([e.lat, e.lng], { icon: L.divIcon({ className: '', html: '<div class="marker-dot" style="background:' + (d ? d.couleur : '#0ea5e9') + '"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }) })
          .addTo(miniMap).bindPopup('<b>' + esc(e.nom) + '</b><br>' + esc(stg.poste) + '<br>' + fmtDate(stg.dateDebut) + ' → ' + fmtDate(stg.dateFin));
        marks.push([e.lat, e.lng]);
      });
      if (marks.length) miniMap.fitBounds(L.latLngBounds(marks).pad(0.25));
    }, 120);
  }
  function closeDrawer() {
    $('#drawer').classList.add('translate-x-full');
    $('#drawer-backdrop').classList.add('hidden');
    if (miniMap) { miniMap.remove(); miniMap = null; }
  }
  function copyText(txt, msg) {
    const done = () => toast(msg || 'Copié !');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done).catch(() => fallbackCopy(txt, done));
    } else fallbackCopy(txt, done);
  }
  function fallbackCopy(txt, done) {
    const ta = document.createElement('textarea');
    ta.value = txt; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('Copie impossible'); }
    document.body.removeChild(ta);
  }

  /* ================= CARTE ================= */
  let map = null, cluster = null, carteDomaine = null;
  function initMap() {
    if (map || !window.L) return;
    map = L.map('map').setView([46.6, 2.6], 6);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    cluster = L.markerClusterGroup({ maxClusterRadius: 45 });
    map.addLayer(cluster);
  }
  function renderMap() {
    if (!map) return;
    cluster.clearLayers();
    const actives = entreprisesActives().filter((e) => !carteDomaine || e.domaine === carteDomaine);
    actives.forEach((e) => {
      const d = domaineById(e.domaine);
      const stagiairesChez = tousLesStages().filter(({ st }) => st.entrepriseId === e.id);
      const liste = stagiairesChez.map(({ st, s }) =>
        '<li><b>' + esc(s.prenom + ' ' + s.nom) + '</b> — ' + esc(st.poste) + ' (' + fmtDate(st.dateDebut) + ' → ' + fmtDate(st.dateFin) + ')</li>').join('');
      const html =
        '<div style="min-width:230px">' +
        '<p style="font-weight:800;color:#1a3650;font-size:14px;margin:0 0 2px">' + esc(e.nom) + '</p>' +
        '<span class="badge text-white" style="background:' + (d ? d.couleur : '#64748b') + ';font-size:10px">' + esc(d ? d.nom : '') + '</span>' +
        '<p style="font-size:12px;color:#475569;margin:6px 0">' + esc(e.adresse) + '</p>' +
        '<p style="font-size:12px;margin:2px 0"><b>' + esc(e.maitre.nom) + '</b> · ' + esc(e.maitre.fonction) + '</p>' +
        '<p style="font-size:12px;margin:2px 0">☎ <a href="tel:' + esc(e.maitre.tel) + '">' + esc(e.maitre.tel) + '</a></p>' +
        '<p style="font-size:12px;margin:2px 0">✉ <a href="mailto:' + esc(e.maitre.email) + '">' + esc(e.maitre.email) + '</a></p>' +
        '<p style="font-size:11px;font-weight:700;color:#0e7490;margin:6px 0 2px">Stagiaires E2C accueillis (' + stagiairesChez.length + ')</p>' +
        '<ul style="font-size:11px;color:#334155;margin:0;padding-left:14px;max-height:110px;overflow:auto">' + (liste || '<li>Aucun</li>') + '</ul>' +
        '</div>';
      const icon = L.divIcon({
        className: '', iconSize: [24, 24], iconAnchor: [12, 12],
        html: '<div class="marker-dot" style="background:' + (d ? d.couleur : '#0ea5e9') + '"><div class="marker-dot-inner"></div></div>',
      });
      L.marker([e.lat, e.lng], { icon }).addTo(cluster).bindPopup(html);
    });
    /* légende */
    $('#map-legend').innerHTML = '<p class="font-bold text-navy-900 mb-1">Légende</p>' +
      DOMAINES.map((d) => '<p class="flex items-center gap-1.5"><span class="inline-block w-2.5 h-2.5 rounded-full" style="background:' + d.couleur + '"></span>' + esc(d.nom) + '</p>').join('');
  }
  function renderCarteFiltres() {
    const cont = $('#carte-filtres');
    cont.innerHTML = '<span class="text-xs font-bold text-navy-900 mr-1">Filtrer :</span>' +
      '<button class="chip-filtre ' + (!carteDomaine ? 'active' : '') + '" data-domaine="">Toutes</button>' +
      DOMAINES.map((d) =>
        '<button class="chip-filtre ' + (carteDomaine === d.id ? 'active' : '') + '" data-domaine="' + d.id + '"><span class="dot" style="background:' + d.couleur + '"></span>' + esc(d.nom) + '</button>').join('');
    cont.querySelectorAll('.chip-filtre').forEach((b) =>
      b.addEventListener('click', () => { carteDomaine = b.dataset.domaine || null; renderCarteFiltres(); renderMap(); }));
  }

  /* ================= GESTION : AJOUT ================= */
  function initFormAjout() {
    $('#form-domaine').innerHTML = DOMAINES.map((d) => '<option value="' + d.id + '">' + esc(d.nom) + '</option>').join('');
    $('#form-ville').innerHTML = VILLES.map((v) => '<option value="' + esc(v.nom) + '">' + esc(v.nom) + ' (' + v.cp + ')</option>').join('');
    $('#form-ajout').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const g = (k) => (f.get(k) || '').toString().trim();
      if (!g('nom') || !g('prenom') || !g('domaine') || !g('entreprise')) return;
      const ville = VILLES.find((v) => v.nom === g('ville')) || VILLES[0];
      /* entreprise (dédup par nom + ville) */
      let ent = state.entreprises.find((x) => norm(x.nom) === norm(g('entreprise')) && norm(x.ville) === norm(ville.nom));
      if (!ent) {
        ent = {
          id: 'ENT' + String(state.entreprises.length + 1).padStart(3, '0') + '-' + Date.now() % 1000,
          nom: g('entreprise'), domaine: g('domaine'),
          adresse: g('adresse') || ('— ' + ville.cp + ' ' + ville.nom),
          ville: ville.nom, cp: ville.cp,
          lat: +(ville.lat + (Math.random() - 0.5) * 0.02).toFixed(5),
          lng: +(ville.lng + (Math.random() - 0.5) * 0.02).toFixed(5),
          maitre: {
            nom: g('maitreNom') || 'À renseigner', fonction: g('maitreFonction') || '—',
            tel: g('maitreTel') || '—', email: g('maitreEmail') || '—',
          },
        };
        state.entreprises.push(ent);
      }
      const stg = {
        id: 'STG' + String(state.stagiaires.length + 1).padStart(3, '0') + '-' + Date.now() % 1000,
        nom: g('nom'), prenom: g('prenom'), age: Number(g('age')) || 18,
        referent: g('referent') || 'À définir',
        email: D.slug(g('prenom')) + '.' + D.slug(g('nom')) + '@example.com',
        tel: '06 00 00 00 00', adresse: '—',
        source: 'Ajout manuel', statutForce: g('statut') || null,
        stages: [{
          id: 'STG-AJ-' + Date.now(), domaine: g('domaine'), poste: g('poste') || 'Stage',
          dateDebut: g('dateDebut'), dateFin: g('dateFin'), evaluation: g('evaluation') || 'Positif',
          entrepriseId: ent.id,
        }],
      };
      state.stagiaires.push(stg);
      e.target.reset();
      refreshAll();
      toast('Stagiaire « ' + stg.prenom + ' ' + stg.nom + ' » ajouté (' + state.stagiaires.length + ' au total)');
    });
  }

  /* ================= GESTION : IMPORT CSV / JSON ================= */
  const HEADER_MAP = {
    nom: 'nom', 'last name': 'nom', lastname: 'nom', 'nom de famille': 'nom',
    prenom: 'prenom', 'prénom': 'prenom', 'first name': 'prenom', firstname: 'prenom',
    age: 'age', referent: 'referent', 'référent e2c': 'referent', 'referent e2c': 'referent',
    statut: 'statut', status: 'statut', email: 'email', 'adresse e-mail': 'email', 'e-mail': 'email', mail: 'email',
    tel: 'tel', telephone: 'tel', 'téléphone': 'tel', phone: 'tel', 'téléphone fictif': 'tel',
    adresse: 'adresse', 'adresse postale': 'adresse', 'adresse postale fictive': 'adresse',
    domaine: 'domaine', 'domaine de métier': 'domaine', 'domaine de metier': 'domaine',
    poste: 'poste', 'intitule du poste': 'poste', 'intitulé du poste': 'poste', 'intitulé': 'poste',
    datedebut: 'dateDebut', debut: 'dateDebut', 'début': 'dateDebut', 'date de début': 'dateDebut',
    datefin: 'dateFin', fin: 'dateFin', 'date de fin': 'dateFin',
    evaluation: 'evaluation', 'évaluation': 'evaluation', retour: 'evaluation', 'évaluation / retour': 'evaluation',
    entreprise: 'entreprise', enseigne: 'entreprise', 'nom de lenseigne': 'entreprise', "nom de l'enseigne": 'entreprise',
    adresseentreprise: 'adresseEntreprise', 'adresse entreprise': 'adresseEntreprise', 'adresse de lentreprise': 'adresseEntreprise',
    ville: 'ville', cp: 'cp', 'code postal': 'cp',
    maitrenom: 'maitreNom', 'maître de stage': 'maitreNom', 'maitre de stage': 'maitreNom', 'nom du maitre de stage': 'maitreNom',
    maitrefonction: 'maitreFonction', fonction: 'maitreFonction', 'fonction du maitre de stage': 'maitreFonction',
    maitretel: 'maitreTel', 'tel maitre': 'maitreTel', 'tél maître': 'maitreTel', 'telephone maitre': 'maitreTel',
    maitreemail: 'maitreEmail', 'email maitre': 'maitreEmail', 'mail maitre': 'maitreEmail', 'email du maitre de stage': 'maitreEmail',
  };
  function mapHeader(h) { return HEADER_MAP[norm(h)] || norm(h); }
  function findDomaine(val) {
    const n = norm(val);
    if (!n) return null;
    return (DOMAINES.find((d) => norm(d.nom) === n || d.id === n) || null);
  }
  function parseCSV(text) {
    const rows = []; let row = [], field = '', inQ = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQ) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
        else field += c;
      } else if (c === '"') inQ = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else field += c;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows;
  }
  function csvToStagiaires(text) {
    const rows = parseCSV(text);
    if (!rows.length) throw new Error('Fichier CSV vide');
    const headers = rows[0].map(mapHeader);
    const out = [];
    for (let i = 1; i < rows.length; i++) {
      const obj = {};
      rows[i].forEach((v, j) => { obj[headers[j]] = v; });
      out.push(obj);
    }
    return rowsToStagiaires(out);
  }
  function rowsToStagiaires(rows) {
    /* regroupe les lignes CSV par stagiaire (nom+prenom) */
    const groups = new Map();
    rows.forEach((r) => {
      const key = norm(r.nom) + '|' + norm(r.prenom);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    });
    const nouveaux = [];
    let n = 0;
    groups.forEach((rs) => {
      const r0 = rs[0];
      const stg = {
        id: 'IMP' + (++n) + '-' + Date.now() % 100000,
        nom: r0.nom || 'Inconnu', prenom: r0.prenom || '', age: Number(r0.age) || 18,
        referent: r0.referent || 'À définir', email: r0.email || '', tel: r0.tel || '', adresse: r0.adresse || '',
        source: 'Import fichier', statutForce: r0.statut || null, stages: [],
      };
      rs.forEach((r) => {
        const dom = findDomaine(r.domaine) || DOMAINES[n % DOMAINES.length];
        if (!r.entreprise && !r.poste) return;
        let ent = state.entreprises.find((x) => norm(x.nom) === norm(r.entreprise || ''));
        if (!ent && r.entreprise) {
          const villeNom = r.ville || '';
          const ville = VILLES.find((v) => norm(v.nom) === norm(villeNom)) || VILLES[n % VILLES.length];
          ent = {
            id: 'IMP-ENT' + (++n) + '-' + Date.now() % 100000,
            nom: r.entreprise, domaine: dom.id,
            adresse: r.adresseEntreprise || ('— ' + (r.cp || ville.cp) + ' ' + (villeNom || ville.nom)),
            ville: villeNom || ville.nom, cp: r.cp || ville.cp,
            lat: +(ville.lat + (Math.random() - 0.5) * 0.02).toFixed(5),
            lng: +(ville.lng + (Math.random() - 0.5) * 0.02).toFixed(5),
            maitre: {
              nom: r.maitreNom || 'À renseigner', fonction: r.maitreFonction || '—',
              tel: r.maitreTel || '—', email: r.maitreEmail || '—',
            },
          };
          state.entreprises.push(ent);
        }
        stg.stages.push({
          id: 'IMP-ST' + (++n), domaine: dom.id, poste: r.poste || 'Stage',
          dateDebut: r.dateDebut || '', dateFin: r.dateFin || '',
          evaluation: EVALUATIONS.includes(r.evaluation) ? r.evaluation : 'Positif',
          entrepriseId: ent ? ent.id : null,
        });
      });
      nouveaux.push(stg);
    });
    return nouveaux;
  }
  function jsonToStagiaires(data) {
    if (!Array.isArray(data)) throw new Error('Le JSON doit contenir un tableau de stagiaires');
    const rows = [];
    data.forEach((item) => {
      if (Array.isArray(item.stages) && item.stages.length) {
        item.stages.forEach((st) => rows.push({ ...item, ...st }));
      } else {
        rows.push(item);
      }
    });
    return rowsToStagiaires(rows);
  }
  function handleImportFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        let ajoutes;
        if (/\.json$/i.test(file.name)) ajoutes = jsonToStagiaires(JSON.parse(reader.result));
        else ajoutes = csvToStagiaires(String(reader.result));
        state.stagiaires.push(...ajoutes);
        $('#import-result').textContent = '✔ ' + ajoutes.length + ' stagiaire(s) importé(s) — total : ' + state.stagiaires.length + '.';
        $('#import-result').className = 'text-xs mt-2 font-semibold text-emerald-600';
        refreshAll();
        toast(ajoutes.length + ' stagiaire(s) importé(s)');
      } catch (err) {
        $('#import-result').textContent = '✖ Erreur d’import : ' + err.message;
        $('#import-result').className = 'text-xs mt-2 font-semibold text-red-600';
      }
    };
    reader.readAsText(file);
  }

  /* ================= GESTION : EXPORT CSV ================= */
  function exportCSV() {
    const rows = tousLesStages().filter(({ st, s }) => {
      if (state.domaine && st.domaine !== state.domaine) return false;
      if (state.statut && computeStatut(s) !== state.statut) return false;
      if (state.recherche && !matchRecherche(s)) return false;
      return true;
    });
    const headers = ['Nom', 'Prénom', 'Âge', 'Référent E2C', 'Statut', 'Email stagiaire', 'Tél stagiaire',
      'Domaine', 'Poste', 'Date début', 'Date fin', 'Évaluation', 'Entreprise', 'Adresse entreprise', 'Ville', 'CP',
      'Maître de stage', 'Fonction', 'Tél maître', 'Email maître'];
    const csv = [headers.join(';')].concat(rows.map(({ st, s }) => {
      const e = entrepriseById(st.entrepriseId);
      const d = domaineById(st.domaine);
      const cells = [s.nom, s.prenom, s.age, s.referent, computeStatut(s), s.email, s.tel,
        d ? d.nom : st.domaine, st.poste, st.dateDebut, st.dateFin, st.evaluation,
        e ? e.nom : '', e ? e.adresse : '', e ? e.ville : '', e ? e.cp : '',
        e ? e.maitre.nom : '', e ? e.maitre.fonction : '', e ? e.maitre.tel : '', e ? e.maitre.email : ''];
      return cells.map((c) => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(';');
    })).join('\r\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'export-stages-e2c-' + state.stagiaires.length + '-stagiaires.csv';
    a.click();
    URL.revokeObjectURL(a.href);
    toast(rows.length + ' stage(s) exporté(s) en CSV');
  }

  /* ================= TÉLÉCHARGEMENT DES EXEMPLES ================= */
  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  function sampleCSV() {
    const headers = ['nom', 'prenom', 'age', 'referent', 'statut', 'email', 'tel', 'adresse', 'domaine', 'poste', 'dateDebut', 'dateFin', 'evaluation', 'entreprise', 'adresseEntreprise', 'ville', 'cp', 'maitreNom', 'maitreFonction', 'maitreTel', 'maitreEmail'];
    const lines = [headers.join(';')].concat(D.sampleImport.map((s) => {
      const st = s.stages[0] || {};
      return [s.nom, s.prenom, s.age, s.referent, s.statut, s.email, s.tel, s.adresse, st.domaine, st.poste, st.dateDebut, st.dateFin, st.evaluation, st.entreprise, st.adresseEntreprise, st.ville, st.cp, st.maitreNom, st.maitreFonction, st.maitreTel, st.maitreEmail]
        .map((c) => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(';');
    }));
    return '﻿' + lines.join('\r\n');
  }

  /* ================= EXPORT PDF : Évolution des placements ================= */
  function exportPDFEvolution() {
    if (!window.jspdf || !window.jspdf.jsPDF) { toast('Librairie PDF non chargée (hors ligne ?)'); return; }
    if (!chartMois) return;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const now = new Date();
    const stages = tousLesStages();

    doc.setFontSize(16); doc.setTextColor(14, 35, 55);
    doc.text('E2C — Évolution des placements de stages (année 2025)', 14, 18);
    doc.setFontSize(10); doc.setTextColor(100, 116, 139);
    doc.text('Édité le ' + now.toLocaleDateString('fr-FR') + ' à ' + now.toLocaleTimeString('fr-FR')
      + ' — ' + state.stagiaires.length + ' stagiaires · ' + stages.length + ' stages · '
      + entreprisesActives().length + ' entreprises partenaires', 14, 26);

    /* Graphique (fond blanc pour le PDF) */
    doc.setFillColor(255, 255, 255);
    doc.rect(14, 32, 269, 105, 'F');
    doc.addImage(chartMois.toBase64Image(), 'PNG', 14, 32, 269, 105);

    /* Récapitulatif par domaine */
    const dataD = dataDomaines();
    doc.setFontSize(12); doc.setTextColor(14, 35, 55);
    doc.text('Stages par domaine de métier', 14, 150);
    doc.setFontSize(9); doc.setTextColor(71, 85, 105);
    dataD.forEach((d, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      doc.setFillColor(d.couleur);
      doc.circle(16, 158 + row * 6 - 1.2, 1.6, 'F');
      doc.text(d.nom + ' : ' + d.count + ' stages', 20, 158 + row * 6);
    });

    /* Pied de page */
    doc.setFontSize(8); doc.setTextColor(148, 163, 184);
    doc.text('Document généré automatiquement par le CRM E2C — données de démonstration.', 14, 205);

    doc.save('evolution-placements-stages-2025.pdf');
    toast('PDF « Évolution des placements 2025 » exporté');
  }

  /* ================= RAFRAÎCHISSEMENT GLOBAL ================= */
  function refreshAll() {
    refreshKPIs();
    refreshCharts();
    renderExplorer();
    if (map) renderMap();
  }

  /* ================= INITIALISATION ================= */
  function init() {
    $$('.nav-btn').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));
    $('#btn-menu').addEventListener('click', () => {
      $('#sidebar').classList.remove('-translate-x-full');
      $('#sidebar-backdrop').classList.remove('hidden');
    });
    $('#sidebar-backdrop').addEventListener('click', () => {
      $('#sidebar').classList.add('-translate-x-full');
      $('#sidebar-backdrop').classList.add('hidden');
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });

    initFiltres();
    initFormAjout();
    renderCarteFiltres();

    $('#input-import').addEventListener('change', (e) => {
      if (e.target.files[0]) handleImportFile(e.target.files[0]);
      e.target.value = '';
    });
    $('#btn-export').addEventListener('click', exportCSV);
    $('#btn-pdf-evolution').addEventListener('click', exportPDFEvolution);
    $('#btn-sample-json').addEventListener('click', () => download('exemple-import-20-stagiaires.json', JSON.stringify(D.sampleImport, null, 2), 'application/json'));
    $('#btn-sample-csv').addEventListener('click', () => download('exemple-import-20-stagiaires.csv', sampleCSV(), 'text/csv;charset=utf-8'));

    refreshAll();
    showView('dashboard');
    icons();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
