/* Registro palestra – interfaccia. I dati restano solo in questo browser (localStorage). */
(function () {
  'use strict';
  var L = window.Logica;
  var KEY = 'registro-ulu-v1';
  var main = document.getElementById('main');
  var dati = carica();
  var vista = 'seduta';
  var pos = posIniziale();
  var storicoNome = null;
  var importato = null;      // backup letto, in attesa di "Unisci" o "Sostituisci"
  var messaggio = '';

  /* ---------- utilità ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(n) { return n === null || n === undefined ? '' : Number(n).toLocaleString('it-IT', { maximumFractionDigits: 2, useGrouping: false }); }
  function segno(n) { return n > 0 ? '+' + n : String(n); }
  function oggiISO() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dataIt(iso) { if (!iso) return ''; var p = iso.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function quando(ts) { var d = new Date(ts); return d.toLocaleDateString('it-IT') + ' ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); }
  function giorniDa(ts) { return Math.floor((Date.now() - ts) / 86400000); }
  function clsEsito(e) { return e === L.SU2 || e === L.UP ? 'su' : e === '=' ? 'ug' : e === L.TIENI ? 'ti' : 'giu'; }

  function carica() {
    try {
      var s = localStorage.getItem(KEY);
      if (s) { var o = JSON.parse(s); if (L.valido(o)) return L.normalizza(o); }
    } catch (e) { /* dati illeggibili: si riparte vuoti */ }
    return L.nuovo();
  }
  var timerSalvato = null;
  function salva() {
    localStorage.setItem(KEY, JSON.stringify(dati));
    var el = document.getElementById('salvato');
    el.classList.add('on');
    clearTimeout(timerSalvato);
    timerSalvato = setTimeout(function () { el.classList.remove('on'); }, 900);
  }
  function ciSonoDati() { return Object.keys(dati.sedute).some(function (k) { return Object.keys(dati.sedute[k].es).length > 0; }); }

  /* La seduta da aprire: quella di oggi se non è finita, altrimenti la successiva all'ultima fatta */
  function posIniziale() {
    var maxI = -1;
    Object.keys(dati.sedute).forEach(function (k) {
      if (Object.keys(dati.sedute[k].es).length) maxI = Math.max(maxI, L.idxChiave(k));
    });
    if (maxI < 0) return L.daIdx(0);
    var p = L.daIdx(maxI), s = L.sessioneDi(p.sett, p.d), sed = dati.sedute[L.chiave(p.giro, p.sett, s.id)];
    var finita = s.es.every(function (e) { var v = sed.es[e.nome]; return v && v.s3 !== null && v.s3 !== undefined; });
    if (!finita && sed.data === oggiISO()) return p;
    return L.daIdx(maxI + 1);
  }
  function maxGiro() {
    var m = 1;
    Object.keys(dati.sedute).forEach(function (k) { m = Math.max(m, L.leggiChiave(k).giro); });
    return Math.max(6, m + 1);
  }

  /* ---------- vista Seduta ---------- */
  function renderSeduta() {
    var s = L.sessioneDi(pos.sett, pos.d);
    var sed = dati.sedute[L.chiave(pos.giro, pos.sett, s.id)] || { es: {} };
    var h = '<div class="testa"><div class="riga">' +
      '<button class="freccia" data-act="prec" aria-label="Seduta precedente">◀</button>' +
      '<div class="titolo"><b>' + esc(s.nome) + '</b><span>Giro ' + pos.giro + ' · Settimana ' + pos.sett + ' · ' + s.giorno + '</span></div>' +
      '<button class="freccia" data-act="succ" aria-label="Seduta successiva">▶</button></div></div>';
    h += '<div class="testa" style="position:static;padding-top:2px;margin-top:-1px"><div class="scelte"><select data-sel="giro" aria-label="Giro">';
    for (var g = 1; g <= maxGiro(); g++) h += '<option value="' + g + '"' + (g === pos.giro ? ' selected' : '') + '>Giro ' + g + '</option>';
    h += '</select><select data-sel="sett" aria-label="Settimana">';
    for (var w = 1; w <= 8; w++) h += '<option value="' + w + '"' + (w === pos.sett ? ' selected' : '') + '>Sett. ' + w + '</option>';
    h += '</select><select data-sel="d" aria-label="Seduta">';
    L.sessioniSett(pos.sett).forEach(function (x) { h += '<option value="' + x.d + '"' + (x.d === pos.d ? ' selected' : '') + '>' + esc(x.nome) + '</option>'; });
    h += '</select></div><div class="data"><label for="data">Data</label><input type="date" id="data" value="' + (sed.data || '') + '">' +
      '<button data-act="dafare">Prossima da fare</button></div></div>';

    if (!ciSonoDati()) {
      h += '<div class="avviso">Prima di iniziare controlla i <button data-vista="gradini">Gradini</button>: di quanto sale il peso nella tua palestra.</div>';
    } else if (dati.ultimoBackup === null || giorniDa(dati.ultimoBackup) >= 7) {
      h += '<div class="avviso">Ultimo backup: <b>' + (dati.ultimoBackup === null ? 'mai' : giorniDa(dati.ultimoBackup) + ' giorni fa') +
        '</b>. <button data-vista="backup">Fai il backup</button></div>';
    }
    s.es.forEach(function (e) { h += cardEsercizio(s, e); });
    h += guida();
    main.innerHTML = h;
  }

  function cardEsercizio(s, e) {
    var c = L.calcola(dati, pos.giro, pos.sett, s, e), v = c.voce, iper = L.isIper(e);
    var kgLab = iper ? 'kg disco' : e.nome === 'Dip assistite' ? 'kg contr.' : 'kg';
    var cons = c.consigliato === null ? '' : fmt(c.consigliato);
    var consTxt = c.consigliato === null ? '—' : (iper && c.consigliato === 0 ? 'corpo libero' : cons + ' kg');
    var h = '<article class="es" data-nome="' + esc(e.nome) + '">' +
      '<h3><span>' + esc(e.nome) + '</span><span class="tipo ' + e.tipo + '">' + e.tipo + ' · ' + (e.tipo === 'A' ? 'cedimento vero' : 'cedimento tecnico') + '</span></h3>';
    if (e.tag) h += '<div class="tag' + (e.tag === 'aggiunta' ? '' : ' sost') + '">' + esc(e.tag) + '</div>';
    h += '<div class="obiettivo"><b>3×' + e.reps + '</b> · ' + (iper ? 'oltre 20: disco' : 'max ' + L.maxRep(e)) +
      ' · RPE ' + (iper ? '–' : e.rpe) + ' · rec. ' + e.rec + '</div>' +
      '<div class="regola">Regola S3: ' + esc(L.regola(e)) + '</div>';
    h += '<div class="info"><div>' + testoUltima(c, iper) + '</div><div class="cons">Consigliato oggi: <b>' + consTxt + '</b></div></div>';
    h += '<div class="campi">' +
      campo(kgLab, 'kg', v.kg, cons, 'decimal') +
      campo('S1', 's1', v.s1, '', 'numeric') +
      campo('S2', 's2', v.s2, '', 'numeric') +
      campo('S3', 's3', v.s3, '', 'numeric') +
      campo('previste', 'prev', v.prev, '', 'numeric') + '</div>';
    h += '<div class="ris">' + testoRis(c, e) + '</div>';
    var nota = e.nota + (c.gradino.nota && e.nota.indexOf(c.gradino.nota) < 0 ? '. ' + c.gradino.nota : '');
    h += '<details class="note"><summary>Note</summary>' + esc(nota) + '</details></article>';
    return h;
  }
  function campo(lab, f, val, ph, mode) {
    return '<label>' + lab + '<input data-f="' + f + '" inputmode="' + mode + '" enterkeyhint="next" autocomplete="off" placeholder="' + esc(ph) +
      '" value="' + (val === null || val === undefined ? '' : fmt(val)) + '"></label>';
  }
  function testoUltima(c, iper) {
    if (c.ultima) {
      var u = c.ultima, v = u.voce;
      var kg = v.kg === null || v.kg === undefined ? (iper ? 'corpo libero' : '– kg') : fmt(v.kg) + ' kg';
      var rip = [v.s1, v.s2, v.s3].map(function (x) { return x === null || x === undefined ? '–' : x; }).join(' · ');
      return 'Ultima volta (giro ' + u.giro + ', sett. ' + u.sett + '): <b>' + kg + '</b> · ' + rip + (u.esito ? ' · ' + u.esito : '');
    }
    if (c.conversione) {
      var cv = c.conversione;
      return 'Prima volta in questo blocco: consigliato convertito da ' + esc(cv.da) + ' (' + fmt(cv.kg) + ' kg con 3×' + cv.reps + ')';
    }
    return 'Prima volta: peso a occhio (prudente sui bilancieri)';
  }
  function testoRis(c, e) {
    var h = '';
    if (c.esito) {
      h += '<span class="esito ' + clsEsito(c.esito) + '">' + c.esito + '</span>';
      h += c.prossima === null ? '<span>Prossima: scrivi i kg</span>'
        : '<span>Prossima: <b>' + (L.isIper(e) && c.prossima === 0 ? 'corpo libero' : fmt(c.prossima) + ' kg') + '</b></span>';
      if (c.stima !== null) h += '<span>Stima ' + segno(c.stima) + '</span>';
    } else if (L.haDati(c.voce)) {
      h += '<span class="piccolo">Scrivi la S3 per vedere l\'esito</span>';
    }
    if (c.sottoNelleSerie) h += '<div class="nota-avv">Serie 1 o 2 sotto le ' + e.reps + ': se sei tornato al peso di prima, in kg scrivi il peso dell\'ultima serie.</div>';
    return h;
  }
  function guida() {
    return '<details class="box guida"><summary><b>Come funziona</b></summary>' +
      '<h3>In ogni esercizio</h3><ul>' +
      '<li>Stesso peso nelle 3 serie. Serie 1 e 2: le ripetizioni scritte.</li>' +
      '<li>Ultima serie: arrivato alle ripetizioni scritte scrivi in <b>previste</b> quante pensi di farne ancora, poi vai al cedimento e conta (<b>S3</b>). ' +
      '<b>A</b> cedimento vero: finché una non sale. <b>B</b> cedimento tecnico: ti fermi all\'ultima fatta bene.</li>' +
      '<li><b>Stima</b> = ripetizioni fatte oltre quelle scritte meno le previste: 0 = previsione giusta.</li></ul>' +
      '<h3>Esito (dalla S3)</h3><ul>' +
      '<li><b>' + L.SU2 + '</b> 4 o più sopra il max: +2 gradini</li>' +
      '<li><b>' + L.UP + '</b> sopra il max: +1 gradino</li>' +
      '<li><b>=</b> tra le ripetizioni scritte e il max: stesso peso</li>' +
      '<li><b>' + L.TIENI + '</b> sotto le ripetizioni subito dopo un aumento: stesso peso, riprova</li>' +
      '<li><b>' + L.DN + '</b> sotto di nuovo: cala (bilanciere e pressa circa −5%, gli altri 1 gradino)</li></ul>' +
      '<h3>Casi particolari</h3><ul>' +
      '<li>Peso cambiato durante l\'esercizio: scrivi il peso dell\'ultima serie.</li>' +
      '<li>A una gamba o un braccio: un solo numero, quello del lato debole.</li>' +
      '<li>Dip assistite: kg = contrappeso, con ' + L.UP + ' scende. Iperestensioni: kg = disco al petto, vuoto = corpo libero.</li>' +
      '<li>Settimana saltata: lasciala vuota, il consigliato passa avanti.</li>' +
      '<li>Settimana 5 del primo giro: per gli esercizi già fatti nel Blocco A il consigliato è convertito (−2,5% per ogni ripetizione in più).</li>' +
      '<li>Dopo la settimana 8 ricominci dal Blocco A (giro successivo), partendo dai pesi del giro prima.</li></ul></details>';
  }

  /* ---------- vista Storico ---------- */
  function nomiEsercizi() {
    var visti = [];
    L.SESSIONI.forEach(function (s) { s.es.forEach(function (e) { if (visti.indexOf(e.nome) < 0) visti.push(e.nome); }); });
    return visti;
  }
  function renderStorico() {
    var nomi = nomiEsercizi();
    if (!storicoNome) storicoNome = nomi[0];
    var h = '<h2>Storico</h2><select class="grande" data-sel="storico">';
    nomi.forEach(function (n) { h += '<option' + (n === storicoNome ? ' selected' : '') + '>' + esc(n) + '</option>'; });
    h += '</select>';
    var righe = [];
    L.SESSIONI.forEach(function (s) {
      var e = s.es.filter(function (x) { return x.nome === storicoNome; })[0];
      if (!e) return;
      Object.keys(dati.sedute).forEach(function (k) {
        var c0 = L.leggiChiave(k);
        if (c0.sid !== s.id) return;
        var v = dati.sedute[k].es[storicoNome];
        if (!L.haDati(v)) return;
        righe.push({ i: L.idxChiave(k), giro: c0.giro, sett: c0.sett, s: s, e: e, data: dati.sedute[k].data, c: L.calcola(dati, c0.giro, c0.sett, s, e) });
      });
    });
    righe.sort(function (a, b) { return a.i - b.i; });
    if (!righe.length) return h + '<p class="vuoto">Ancora niente per questo esercizio.</p>';
    h += '<table><tr><th class="sx">Quando</th><th>kg</th><th>Ripetizioni</th><th>Esito</th><th>Stima</th></tr>';
    righe.forEach(function (r) {
      var v = r.c.voce;
      var rip = [v.s1, v.s2, v.s3].map(function (x) { return x === null || x === undefined ? '–' : x; }).join(' · ');
      h += '<tr><td class="sx">G' + r.giro + ' · S' + r.sett + '<small>' + esc(r.s.nome) + ' · 3×' + r.e.reps + (r.data ? ' · ' + dataIt(r.data) : '') + '</small></td>' +
        '<td>' + (v.kg === null || v.kg === undefined ? '–' : fmt(v.kg)) + '</td><td>' + rip + '</td>' +
        '<td>' + (r.c.esito ? '<span class="esito ' + clsEsito(r.c.esito) + '">' + r.c.esito + '</span>' : '') + '</td>' +
        '<td>' + (r.c.stima === null ? '' : segno(r.c.stima)) + '</td></tr>';
    });
    return h + '</table>';
  }

  /* ---------- vista Gradini ---------- */
  function renderGradini() {
    var h = '<h2>Gradini</h2><p class="piccolo">Di quanto sale il peso nella tua palestra per ogni esercizio. I valori scritti sono quelli più comuni: controllali. ' +
      'Bilanciere +2,5 kg e pressa +5 kg vengono dal PDF. Per le dip assistite il gradino è il contrappeso tolto a ogni aumento.</p>' +
      '<div class="gr" style="background:none;border:0;padding:0 12px"><span></span><small style="text-align:center">gradino kg</small><small style="text-align:center">quando cali</small></div>';
    L.GRADINI.forEach(function (g) {
      var gr = L.gradino(dati, g[0]), dip = g[0] === 'Dip assistite';
      h += '<div class="gr"><div><b>' + esc(g[0]) + '</b><small>' + esc(g[1]) + (g[4] ? ' · ' + esc(g[4]) : '') + '</small></div>' +
        '<input data-gr="' + esc(g[0]) + '" inputmode="decimal" value="' + fmt(dip ? Math.abs(gr.step) : gr.step) + '">' +
        '<select data-gr-calo="' + esc(g[0]) + '"><option value="gradino"' + (gr.calo === 'gradino' ? ' selected' : '') + '>1 gradino</option>' +
        '<option value="5%"' + (gr.calo === '5%' ? ' selected' : '') + '>circa −5%</option></select></div>';
    });
    return h;
  }

  /* ---------- vista Backup ---------- */
  function fileBackup() {
    var txt = JSON.stringify(L.perEsport(dati, Date.now()));
    var nome = 'registro-palestra-' + oggiISO();
    return { txt: txt, nome: nome };
  }
  function fileCondivisibile(b) {
    if (!navigator.canShare) return null;
    var f = new File([b.txt], b.nome + '.json', { type: 'application/json' });
    try { if (navigator.canShare({ files: [f] })) return f; } catch (e) { /* tipo non accettato */ }
    f = new File([b.txt], b.nome + '.txt', { type: 'text/plain' });
    try { if (navigator.canShare({ files: [f] })) return f; } catch (e) { /* niente condivisione */ }
    return null;
  }
  function renderBackup() {
    var ub = dati.ultimoBackup;
    var h = '<h2>Backup</h2><div class="box"><p><b>Ultimo backup:</b> ' +
      (ub === null ? 'mai' : quando(ub) + ' (' + (giorniDa(ub) === 0 ? 'oggi' : giorniDa(ub) + ' giorni fa') + ')') + '</p>' +
      '<p class="piccolo">I dati sono salvati solo in questo telefono, dentro Chrome. Se cancelli i dati di Chrome o cambi telefono si perdono: ' +
      'fai un backup ogni tanto e tienilo fuori dal telefono (Drive, email, WhatsApp).</p>' +
      '<button class="btn" data-act="scarica">Scarica il backup</button>';
    if (fileCondivisibile({ txt: '{}', nome: 'prova' })) h += '<button class="btn chiaro" data-act="condividi">Invia il backup (Drive, WhatsApp, email…)</button>';
    h += '</div><div class="box"><p><b>Importa un backup</b></p><p class="piccolo">Scegli un file di backup, poi decidi se unirlo ai dati che hai o sostituirli.</p>' +
      '<input type="file" id="file" style="display:none"><button class="btn chiaro" data-act="sceglifile">Scegli il file</button>';
    if (importato) {
      var r = L.riepilogo(importato.dati);
      h += '<div class="box" style="background:var(--bg)"><p><b>Backup del ' + (importato.esportato ? quando(importato.esportato) : '?') + '</b><br>' +
        r.sedute + ' sedute registrate' + (r.ultima ? '; l\'ultima: giro ' + r.ultima.giro + ', settimana ' + r.ultima.sett + ', ' +
        esc(L.sessioneDi(r.ultima.sett, r.ultima.d).nome) : '') + '</p>' +
        '<button class="btn verde" data-act="unisci">Unisci</button>' +
        '<p class="piccolo">Aggiunge le sedute che mancano e tiene quelle che hai già. Se un esercizio c\'è in tutti e due con valori diversi, tiene la versione modificata per ultima.</p>' +
        '<button class="btn rosso" data-act="sostituisci">Sostituisci</button>' +
        '<p class="piccolo">Il registro torna esattamente com\'era nel backup: quello che hai scritto dopo si perde.</p>' +
        '<button class="btn chiaro" data-act="annulla">Annulla</button></div>';
    }
    if (messaggio) h += '<p><b>' + esc(messaggio) + '</b></p>';
    return h + '</div>';
  }
  function segnaBackup() { dati.ultimoBackup = Date.now(); salva(); render(); }
  function scarica() {
    var b = fileBackup();
    var url = URL.createObjectURL(new Blob([b.txt], { type: 'application/json' }));
    var a = document.createElement('a');
    a.href = url; a.download = b.nome + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2000);
    messaggio = 'Backup scaricato: ' + b.nome + '.json (cartella Download).';
    segnaBackup();
  }
  function condividi() {
    var f = fileCondivisibile(fileBackup());
    if (!f) return;
    navigator.share({ files: [f], title: 'Backup registro palestra' }).then(function () {
      messaggio = 'Backup inviato: ' + f.name + '.';
      segnaBackup();
    }).catch(function (err) { if (err && err.name !== 'AbortError') { messaggio = 'Invio non riuscito: usa "Scarica il backup".'; render(); } });
  }
  function leggiFile(file) {
    messaggio = ''; importato = null;
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var o = JSON.parse(fr.result);
        if (!L.valido(o)) throw new Error('formato');
        importato = { dati: L.normalizza(o), esportato: typeof o.esportato === 'number' ? o.esportato : null };
      } catch (e) {
        messaggio = 'Questo file non è un backup del registro.';
      }
      render();
    };
    fr.onerror = function () { messaggio = 'Non riesco a leggere il file.'; render(); };
    fr.readAsText(file);
  }

  /* ---------- render generale ---------- */
  function render() {
    if (vista === 'seduta') renderSeduta();
    else if (vista === 'storico') main.innerHTML = renderStorico();
    else if (vista === 'gradini') main.innerHTML = renderGradini();
    else main.innerHTML = renderBackup();
    Array.prototype.forEach.call(document.querySelectorAll('#tab button'), function (b) { b.classList.toggle('attivo', b.dataset.vista === vista); });
  }
  function vai(nuovaPos) { pos = nuovaPos; render(); window.scrollTo(0, 0); }
  function vaiVista(v) { vista = v; if (v !== 'backup') { importato = null; messaggio = ''; } render(); window.scrollTo(0, 0); }

  /* ---------- eventi ---------- */
  function sessioneCorrente() { return L.sessioneDi(pos.sett, pos.d); }
  function onCampo(inp) {
    var art = inp.closest('.es'), nome = art.dataset.nome, f = inp.dataset.f;
    var s = sessioneCorrente(), e = s.es.filter(function (x) { return x.nome === nome; })[0];
    var raw = inp.value.trim().replace(',', '.'), val = null;
    if (raw !== '') {
      val = Number(raw);
      var ok = isFinite(val) && val >= 0 && (f === 'kg' || Math.floor(val) === val);
      inp.classList.toggle('errato', !ok);
      if (!ok) return;
    } else inp.classList.remove('errato');
    var k = L.chiave(pos.giro, pos.sett, s.id);
    var sed = dati.sedute[k] || (dati.sedute[k] = { es: {} });
    var v = sed.es[nome] || { kg: null, s1: null, s2: null, s3: null, prev: null };
    v[f] = val; v.t = Date.now();
    if (L.haDati(v)) sed.es[nome] = v; else delete sed.es[nome];
    if (!sed.data && L.haDati(v)) { sed.data = oggiISO(); sed.tData = Date.now(); document.getElementById('data').value = sed.data; }
    if (!Object.keys(sed.es).length && !sed.data) delete dati.sedute[k];
    salva();
    art.querySelector('.ris').innerHTML = testoRis(L.calcola(dati, pos.giro, pos.sett, s, e), e);
  }
  function onData(inp) {
    var s = sessioneCorrente(), k = L.chiave(pos.giro, pos.sett, s.id);
    var sed = dati.sedute[k] || (dati.sedute[k] = { es: {} });
    if (inp.value) { sed.data = inp.value; sed.tData = Date.now(); } else { delete sed.data; delete sed.tData; }
    if (!Object.keys(sed.es).length && !sed.data) delete dati.sedute[k];
    salva();
  }
  function onGradino(inp) {
    var nome = inp.dataset.gr, raw = inp.value.trim().replace(',', '.'), val = Number(raw);
    var ok = raw !== '' && isFinite(val) && val > 0;
    inp.classList.toggle('errato', !ok);
    if (!ok) return;
    var gr = L.gradino(dati, nome);
    dati.gradini[nome] = { step: nome === 'Dip assistite' ? -val : val, calo: gr.calo, t: Date.now() };
    salva();
  }
  function onCalo(sel) {
    var nome = sel.dataset.grCalo, gr = L.gradino(dati, nome);
    dati.gradini[nome] = { step: gr.step, calo: sel.value, t: Date.now() };
    salva();
  }

  main.addEventListener('input', function (ev) {
    var t = ev.target;
    if (t.dataset.f) onCampo(t);
    else if (t.dataset.gr) onGradino(t);
  });
  main.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.id === 'data') onData(t);
    else if (t.dataset.grCalo) onCalo(t);
    else if (t.id === 'file' && t.files && t.files[0]) leggiFile(t.files[0]);
    else if (t.dataset.sel === 'storico') { storicoNome = t.value; render(); }
    else if (t.dataset.sel) {
      var p = { giro: pos.giro, sett: pos.sett, d: pos.d };
      p[t.dataset.sel] = Number(t.value);
      vai(p);
    }
  });
  main.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' || !ev.target.dataset.f) return;
    ev.preventDefault();
    var tutti = Array.prototype.slice.call(main.querySelectorAll('input[data-f]'));
    var i = tutti.indexOf(ev.target);
    if (i >= 0 && i + 1 < tutti.length) tutti[i + 1].focus(); else ev.target.blur();
  });
  main.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.vista) return vaiVista(b.dataset.vista);
    var a = b.dataset.act;
    if (a === 'prec') vai(L.daIdx(Math.max(0, L.idx(pos.giro, pos.sett, pos.d) - 1)));
    else if (a === 'succ') vai(L.daIdx(L.idx(pos.giro, pos.sett, pos.d) + 1));
    else if (a === 'dafare') vai(posIniziale());
    else if (a === 'scarica') scarica();
    else if (a === 'condividi') condividi();
    else if (a === 'sceglifile') { var f = document.getElementById('file'); f.value = ''; f.click(); }
    else if (a === 'annulla') { importato = null; messaggio = ''; render(); }
    else if (a === 'unisci' && importato) {
      var r = L.unisci(dati, importato.dati);
      dati = r.dati; salva(); importato = null;
      messaggio = 'Fatto: ' + r.aggiunte + ' esercizi aggiunti, ' + r.aggiornate + ' aggiornati.';
      pos = posIniziale(); render();
    } else if (a === 'sostituisci' && importato) {
      if (!window.confirm('Sostituire tutto il registro con il backup? Quello che hai scritto dopo il backup si perde.')) return;
      dati = L.sostituisci(dati, importato.dati); salva(); importato = null;
      messaggio = 'Fatto: il registro ora è quello del backup.';
      pos = posIniziale(); render();
    }
  });
  document.getElementById('tab').addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (b) vaiVista(b.dataset.vista);
  });

  /* ---------- avvio ---------- */
  render();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
