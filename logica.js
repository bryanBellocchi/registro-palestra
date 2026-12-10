/* Registro palestra – scheda Upper / Lower / Upper: dati della scheda e calcoli.
   Le regole sono le stesse del file Excel "Registro allenamenti Upper Lower Upper.xlsx". */
(function (root) {
  'use strict';

  var UP = '↑', DN = '↓';
  var SU2 = UP + UP, TIENI = DN + '* tieni';

  // [esercizio, attrezzo, gradino kg, calo ("5%" o "gradino"), nota]
  var GRADINI = [
    ['Panca piana (bilanciere)', 'Bilanciere', 2.5, '5%', ''],
    ['Military press', 'Bilanciere', 2.5, '5%', ''],
    ['Stacco rumeno', 'Bilanciere', 2.5, '5%', ''],
    ['Rematore bilanciere', 'Bilanciere', 2.5, '5%', ''],
    ['Hip thrust', 'Bilanciere', 2.5, '5%', ''],
    ['Leg press', 'Pressa', 5, '5%', ''],
    ['Curl bilanciere EZ', 'Bilanciere EZ', 2.5, 'gradino', ''],
    ['Panca inclinata manubri', 'Manubri', 2, 'gradino', 'kg di un manubrio'],
    ['Shoulder press manubri', 'Manubri', 2, 'gradino', 'kg di un manubrio'],
    ['Rematore manubrio', 'Manubrio', 2, 'gradino', ''],
    ['Curl manubri supinato', 'Manubri', 2, 'gradino', 'kg di un manubrio'],
    ['Curl a martello', 'Manubri', 2, 'gradino', 'kg di un manubrio'],
    ['Alzate laterali manubri', 'Manubri', 1, 'gradino', 'kg di un manubrio; se i manubri leggeri vanno di 2 in 2, metti 2'],
    ['Lat machine', 'Macchina', 5, 'gradino', ''],
    ['Lat presa inversa', 'Macchina', 5, 'gradino', ''],
    ['Lat presa neutra', 'Macchina', 5, 'gradino', ''],
    ['Lat machine 1 braccio', 'Cavo', 2.5, 'gradino', ''],
    ['Rematore T-bar appoggiato', 'Macchina a dischi', 2.5, 'gradino', ''],
    ['Pulley basso V', 'Macchina', 5, 'gradino', ''],
    ['Reverse pec deck', 'Macchina', 5, 'gradino', ''],
    ['Croci ai cavi', 'Cavi', 2.5, 'gradino', 'kg di un lato'],
    ['Face pull', 'Cavo', 2.5, 'gradino', ''],
    ['Alzate laterali cavo', 'Cavo', 2.5, 'gradino', ''],
    ['Curl cavo 1 braccio', 'Cavo', 2.5, 'gradino', ''],
    ['Tricipiti cavo 1 braccio', 'Cavo', 2.5, 'gradino', ''],
    ['Tricipiti sopra la testa', 'Cavo', 2.5, 'gradino', ''],
    ['Dip assistite', 'Macchina con contrappeso', -5, 'gradino', 'kg = contrappeso: salire vuol dire togliere contrappeso, per questo il gradino è negativo'],
    ['Leg extension', 'Macchina', 5, 'gradino', ''],
    ['Leg extension 1 gamba', 'Macchina', 5, 'gradino', ''],
    ['Leg curl seduto', 'Macchina', 5, 'gradino', ''],
    ['Leg curl 1 gamba', 'Macchina', 5, 'gradino', ''],
    ['Calf in piedi', 'Macchina', 5, 'gradino', ''],
    ['Crunch al cavo', 'Cavo', 5, 'gradino', ''],
    ['Iperestensioni', 'Disco al petto', 5, 'gradino', 'kg = disco al petto, vuoto o 0 = corpo libero']
  ];

  function es(nome, reps, rpe, rec, tipo, tag, nota, src) {
    return { nome: nome, reps: reps, rpe: rpe, rec: rec, tipo: tipo, tag: tag, nota: nota, src: src || null };
  }
  var NOTA_PANCA = 'Gomiti a 45°, scapole strette, resta stabile sulla panca. Sicure del rack';
  var NOTA_MILITARY = 'Glutei contratti, sposta la testa, spingi in alto e un po\' indietro. Sicure del rack';
  var NOTA_PRESSA = 'Piedi a metà pedana, lombare attaccata allo schienale. Fermi di sicurezza';
  var NOTA_IPER = 'Corpo libero; quando nell\'ultima serie superi 20, tieni un disco al petto';
  var NOTA_RUMENO = 'Schiena neutra, anche indietro. Fermati alla prima ripetizione in cui la schiena si arrotonda';
  var NOTA_HIP = 'Bilanciere. Mento e costole giù, muovi solo le anche; usa un cuscinetto';
  var NOTA_CALF = 'Sali fino in punta, allunga in basso, niente rimbalzi';
  var NOTA_CRUNCH = 'In ginocchio. Costole verso il bacino arrotondando la schiena; anche ferme';
  var NOTA_DIP = 'kg = contrappeso. Gomiti a 45°, busto inclinato in avanti di 15°';
  var NOTA_FACE = 'Seduto. Tira le braccia indietro e in fuori';
  var NOTA_INCL = 'Scapole strette e basse. kg di un manubrio';
  var NOTA_LE1 = 'Parti con la gamba debole, stesse ripetizioni con l\'altra. Stringi i quadricipiti';
  var NOTA_LC1 = 'Seduto. Parti con la gamba debole, stesse ripetizioni con l\'altra. Stringi i femorali';
  var PRESSA = 'al posto del back squat';
  var IPER = 'con la pressa al posto dello squat (PDF)';
  var AGG = 'aggiunta';

  var SESSIONI = [
    { id: 'U1A', nome: 'Upper 1 A', blocco: 'A', d: 0, giorno: 'lunedì', es: [
      es('Panca piana (bilanciere)', 5, 7, "3-4'", 'B', '', NOTA_PANCA),
      es('Lat machine', 10, 8, "2-3'", 'A', '', 'Gomiti verso i fianchi, presa 1,5 volte la larghezza delle spalle'),
      es('Military press', 10, 7, "3-4'", 'B', '', NOTA_MILITARY),
      es('Rematore T-bar appoggiato', 12, 8, "2-3'", 'A', '', 'Petto appoggiato. Stringi le scapole tirando, lasciale aprire scendendo'),
      es('Croci ai cavi', 12, 8, "1-2'", 'A', '', 'Scapole indietro, avvicina l\'interno dei gomiti (non le mani)'),
      es('Curl manubri supinato', 10, 8, "1-2'", 'A', '', 'Spingi il mignolo nella maniglia più dell\'indice. kg di un manubrio'),
      es('Tricipiti cavo 1 braccio', 12, 8, "1-2'", 'A', '', 'Corda. Braccio dietro il busto, la parte alta del braccio non si muove'),
      es('Leg extension 1 gamba', 15, 8, "1-2'", 'A', AGG, NOTA_LE1)
    ]},
    { id: 'LA', nome: 'Lower A', blocco: 'A', d: 1, giorno: 'mercoledì', es: [
      es('Leg press', 6, 7, "3-4'", 'B', PRESSA, NOTA_PRESSA),
      es('Iperestensioni', 15, null, "1-2'", 'B', IPER, NOTA_IPER),
      es('Stacco rumeno', 10, 7, "2-3'", 'B', '', NOTA_RUMENO),
      es('Hip thrust', 12, 8, "2-3'", 'B', '', NOTA_HIP),
      es('Leg extension', 12, 9, "1-2'", 'A', '', 'Stringi i quadricipiti per muovere il peso'),
      es('Leg curl seduto', 12, 9, "1-2'", 'A', 'al posto del leg curl sdraiato', 'Stringi i femorali per muovere il peso'),
      es('Calf in piedi', 12, 8, "1-2'", 'A', '', NOTA_CALF),
      es('Crunch al cavo', 12, 7, "1-2'", 'A', 'al posto del crunch', NOTA_CRUNCH)
    ]},
    { id: 'U2A', nome: 'Upper 2 A', blocco: 'A', d: 2, giorno: 'venerdì', es: [
      es('Panca inclinata manubri', 8, 8, "2-3'", 'B', '', NOTA_INCL),
      es('Lat presa inversa', 8, 8, "2-3'", 'A', '', 'Gomiti contro i fianchi, presa larga quanto le spalle'),
      es('Dip assistite', 10, 7, "2-3'", 'A', '', NOTA_DIP),
      es('Rematore bilanciere', 12, 7, "2-3'", 'B', '', 'Busto a 45°, lombare neutra, presa prona. Fermati alla prima ripetizione in cui la schiena si arrotonda'),
      es('Alzate laterali manubri', 15, 8, "1-2'", 'A', '', 'Inclina il manubrio: il mignolo sale per primo. kg di un manubrio'),
      es('Face pull', 15, 8, "1-2'", 'A', '', NOTA_FACE),
      es('Curl a martello', 8, 9, "1-2'", 'A', '', 'Presa neutra, la parte alta del braccio resta ferma. kg di un manubrio'),
      es('Leg curl 1 gamba', 15, 8, "1-2'", 'A', AGG, NOTA_LC1)
    ]},
    { id: 'U1B', nome: 'Upper 1 B', blocco: 'B', d: 0, giorno: 'lunedì', es: [
      es('Panca piana (bilanciere)', 8, 8, "3-4'", 'B', '', NOTA_PANCA, { sessione: 'U1A', nome: 'Panca piana (bilanciere)' }),
      es('Lat machine 1 braccio', 8, 8, "2-3'", 'A', '', 'Inizia col braccio debole, stesse ripetizioni con l\'altro'),
      es('Shoulder press manubri', 12, 7, "2-3'", 'B', '', 'Seduto. Manubri giù fino alle spalle, busto dritto. kg di un manubrio'),
      es('Rematore manubrio', 12, 8, "2-3'", 'A', '', 'Appoggiato alla panca, tira il gomito verso il fianco'),
      es('Dip assistite', 6, 8, "1-2'", 'A', '', NOTA_DIP),
      es('Face pull', 15, 9, "1-2'", 'A', '', NOTA_FACE, { sessione: 'U2A', nome: 'Face pull' }),
      es('Curl bilanciere EZ', 12, 9, "1-2'", 'A', '', 'Spingi il mignolo nella barra più dell\'indice'),
      es('Leg extension 1 gamba', 15, 8, "1-2'", 'A', AGG, NOTA_LE1, { sessione: 'U1A', nome: 'Leg extension 1 gamba' })
    ]},
    { id: 'LB', nome: 'Lower B', blocco: 'B', d: 1, giorno: 'mercoledì', es: [
      es('Leg press', 8, 8, "3-4'", 'B', PRESSA, NOTA_PRESSA, { sessione: 'LA', nome: 'Leg press' }),
      es('Iperestensioni', 15, null, "1-2'", 'B', IPER, NOTA_IPER, { sessione: 'LA', nome: 'Iperestensioni' }),
      es('Stacco rumeno', 12, 8, "2-3'", 'B', '', NOTA_RUMENO, { sessione: 'LA', nome: 'Stacco rumeno' }),
      es('Hip thrust', 8, 8, "2-3'", 'B', '', NOTA_HIP, { sessione: 'LA', nome: 'Hip thrust' }),
      es('Leg extension', 12, 8, "2-3'", 'A', 'al posto del goblet squat', 'Stringi i quadricipiti per muovere il peso', { sessione: 'LA', nome: 'Leg extension' }),
      es('Leg curl seduto', 15, 9, "1-2'", 'A', '', 'Stringi i femorali per muovere il peso', { sessione: 'LA', nome: 'Leg curl seduto' }),
      es('Calf in piedi', 8, 8, "1-2'", 'A', '', NOTA_CALF, { sessione: 'LA', nome: 'Calf in piedi' }),
      es('Crunch al cavo', 12, 8, "1-2'", 'A', 'al posto del leg raise', NOTA_CRUNCH, { sessione: 'LA', nome: 'Crunch al cavo' })
    ]},
    { id: 'U2B', nome: 'Upper 2 B', blocco: 'B', d: 2, giorno: 'venerdì', es: [
      es('Military press', 6, 8, "3-4'", 'B', '', NOTA_MILITARY, { sessione: 'U1A', nome: 'Military press' }),
      es('Lat presa neutra', 6, 8, "3-4'", 'A', '', 'Palmi che si guardano, gomiti contro i fianchi'),
      es('Panca inclinata manubri', 8, 8, "2-3'", 'B', '', NOTA_INCL, { sessione: 'U2A', nome: 'Panca inclinata manubri' }),
      es('Pulley basso V', 8, 9, "2-3'", 'A', '', 'Presa a V. Lascia aprire le scapole quando il peso torna'),
      es('Alzate laterali cavo', 12, 8, "1-2'", 'A', '', 'Inclinati lontano dalla macchina, braccio dritto verso l\'esterno'),
      es('Reverse pec deck', 12, 8, "1-2'", 'A', '', 'Apri le scapole, porta il peso in fuori e indietro'),
      es('Curl cavo 1 braccio', 15, 9, "1-2'", 'A', '', 'Di spalle al cavo, braccio dietro il busto'),
      es('Tricipiti sopra la testa', 12, 8, "1-2'", 'A', AGG, 'Cavo con corda, carrucola a metà, di spalle alla macchina, gomiti fermi, piega del tutto il gomito'),
      es('Leg curl 1 gamba', 15, 8, "1-2'", 'A', AGG, NOTA_LC1, { sessione: 'U2A', nome: 'Leg curl 1 gamba' })
    ]}
  ];

  var PER_ID = {};
  SESSIONI.forEach(function (s) { PER_ID[s.id] = s; s.settimane = s.blocco === 'A' ? [1, 2, 3, 4] : [5, 6, 7, 8]; });
  var GR_PER_NOME = {};
  GRADINI.forEach(function (g) { GR_PER_NOME[g[0]] = g; });

  /* ---------- posizione nella scheda ---------- */
  function sessioniSett(sett) { return SESSIONI.filter(function (s) { return s.settimane.indexOf(sett) >= 0; }).sort(function (a, b) { return a.d - b.d; }); }
  function idx(giro, sett, d) { return ((giro - 1) * 8 + (sett - 1)) * 3 + d; }
  function daIdx(i) { var giro = Math.floor(i / 24) + 1, r = i % 24; return { giro: giro, sett: Math.floor(r / 3) + 1, d: r % 3 }; }
  function sessioneDi(sett, d) { return sessioniSett(sett)[d]; }
  function chiave(giro, sett, sid) { return giro + '-' + sett + '-' + sid; }
  function leggiChiave(k) { var p = k.split('-'); return { giro: +p[0], sett: +p[1], sid: p[2] }; }
  function idxChiave(k) { var c = leggiChiave(k); var s = PER_ID[c.sid]; return s ? idx(c.giro, c.sett, s.d) : -1; }

  /* ---------- numeri ---------- */
  function r2(x) { return Math.round(x * 100) / 100; }
  function arrotonda(x) { return x < 0 ? -Math.round(-x - 1e-9) : Math.round(x + 1e-9); }  // come ROUND di Excel
  function isIper(e) { return e.rpe === null || e.rpe === undefined; }
  function maxRep(e) { return isIper(e) ? 20 : e.reps + (10 - e.rpe); }
  function regola(e) {
    if (isIper(e)) return 'oltre 20 ' + UP + ' (disco)';
    var m = maxRep(e);
    return '≥' + (m + 4) + ' ' + SU2 + ' · ≥' + (m + 1) + ' ' + UP + ' · ' + e.reps + '–' + m + ' = · ≤' + (e.reps - 1) + ' ' + DN + '*';
  }

  function gradino(dati, nome) {
    var base = GR_PER_NOME[nome] || [nome, '', 0, 'gradino', ''];
    var o = dati && dati.gradini && dati.gradini[nome];
    return {
      step: o && typeof o.step === 'number' ? o.step : base[2],
      calo: o && (o.calo === '5%' || o.calo === 'gradino') ? o.calo : base[3],
      attrezzo: base[1], nota: base[4]
    };
  }

  /* ---------- regole ---------- */
  function esito(e, s3, ultimoEsito) {
    if (s3 === null || s3 === undefined) return '';
    if (isIper(e)) return s3 > 20 ? UP : '=';
    var m = maxRep(e);
    if (s3 >= m + 4) return SU2;
    if (s3 >= m + 1) return UP;
    if (s3 >= e.reps) return '=';
    return (ultimoEsito || '').charAt(0) === UP ? TIENI : DN;
  }

  function prossima(e, kg, es, gr) {
    if (!es) return null;
    if (isIper(e)) { var k = kg === null || kg === undefined ? 0 : kg; return r2(es === UP ? k + gr.step : k); }
    if (kg === null || kg === undefined) return null;
    var v;
    if (es === SU2) v = kg + 2 * gr.step;
    else if (es === UP) v = kg + gr.step;
    else if (es === DN) {
      if (gr.calo === '5%' && gr.step) v = kg - Math.max(gr.step, arrotonda(kg * 0.05 / gr.step) * gr.step);
      else v = kg - gr.step;
    } else v = kg;
    return r2(Math.max(0, v));
  }

  function converti(kgA, repsB, repsA, step) {
    if (!step) return kgA;
    return r2(arrotonda(kgA * (1 - 0.025 * (repsB - repsA)) / step) * step);
  }

  function voceDi(dati, giro, sett, sid, nome) {
    var s = dati.sedute[chiave(giro, sett, sid)];
    return s && s.es ? s.es[nome] || null : null;
  }
  function haDati(v) { return !!v && ['kg', 's1', 's2', 's3', 'prev'].some(function (f) { return v[f] !== null && v[f] !== undefined; }); }

  /* Ripercorre le sedute precedenti dello stesso esercizio nella stessa seduta (come i riquadri sopra nell'Excel)
     fino all'istanza "fino" esclusa. Restituisce il peso consigliato, l'ultimo esito e l'ultima volta fatta. */
  function catena(dati, s, e, fino) {
    var gr = gradino(dati, e.nome);
    var V = null, U = '', ultima = null, conv = null;
    if (s.blocco === 'B' && e.src) {
      var sA = PER_ID[e.src.sessione];
      var eA = sA.es.filter(function (x) { return x.nome === e.src.nome; })[0];
      var stA = catena(dati, sA, eA, idx(1, 4, sA.d) + 1);
      if (stA.consigliato !== null) {
        V = converti(stA.consigliato, e.reps, eA.reps, gr.step);
        conv = { da: sA.nome, kg: stA.consigliato, reps: eA.reps };
      }
    }
    for (var giro = 1; ; giro++) {
      for (var j = 0; j < s.settimane.length; j++) {
        var sett = s.settimane[j];
        if (idx(giro, sett, s.d) >= fino) return { consigliato: V, ultimoEsito: U, ultima: ultima, conversione: conv, gradino: gr };
        var v = voceDi(dati, giro, sett, s.id, e.nome);
        if (!haDati(v)) continue;
        var es1 = esito(e, v.s3, U), p = prossima(e, v.kg, es1, gr);
        ultima = { giro: giro, sett: sett, voce: v, esito: es1, prossima: p };
        if (es1) U = es1;
        if (p !== null) V = p;
      }
    }
  }

  /* Tutto quello che serve per mostrare un esercizio in una seduta */
  function calcola(dati, giro, sett, s, e) {
    var st = catena(dati, s, e, idx(giro, sett, s.d));
    var v = voceDi(dati, giro, sett, s.id, e.nome) || {};
    var es1 = esito(e, v.s3, st.ultimoEsito);
    var p = prossima(e, v.kg, es1, st.gradino);
    var stima = (v.s3 !== null && v.s3 !== undefined && v.prev !== null && v.prev !== undefined) ? v.s3 - e.reps - v.prev : null;
    var sotto = [v.s1, v.s2].some(function (x) { return x !== null && x !== undefined && x < e.reps; });
    return { consigliato: st.consigliato, ultima: st.ultima, conversione: st.conversione, gradino: st.gradino,
      voce: v, esito: es1, prossima: p, stima: stima, sottoNelleSerie: sotto };
  }

  /* ---------- dati, backup ---------- */
  function nuovo() { return { app: 'registro-ulu', v: 1, sedute: {}, gradini: {}, ultimoBackup: null }; }
  function valido(o) { return !!o && typeof o === 'object' && o.app === 'registro-ulu' && o.sedute && typeof o.sedute === 'object'; }
  function numOrNull(x) { return typeof x === 'number' && isFinite(x) ? x : null; }
  function normalizza(o) {
    var out = nuovo();
    out.ultimoBackup = typeof o.ultimoBackup === 'number' ? o.ultimoBackup : null;
    Object.keys(o.sedute || {}).forEach(function (k) {
      var c = leggiChiave(k), s = PER_ID[c.sid], src = o.sedute[k];
      if (!s || !(c.giro >= 1) || s.settimane.indexOf(c.sett) < 0 || !src || typeof src !== 'object') return;
      var sed = { es: {} };
      if (typeof src.data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(src.data)) { sed.data = src.data; sed.tData = numOrNull(src.tData) || 0; }
      Object.keys(src.es || {}).forEach(function (n) {
        if (!s.es.some(function (e) { return e.nome === n; })) return;
        var v = src.es[n] || {}, w = { t: numOrNull(v.t) || 0 };
        ['kg', 's1', 's2', 's3', 'prev'].forEach(function (f) { w[f] = numOrNull(v[f]); });
        if (haDati(w)) sed.es[n] = w;
      });
      if (Object.keys(sed.es).length || sed.data) out.sedute[k] = sed;
    });
    Object.keys(o.gradini || {}).forEach(function (n) {
      var g = o.gradini[n];
      if (!GR_PER_NOME[n] || !g || typeof g.step !== 'number') return;
      out.gradini[n] = { step: g.step, calo: g.calo === '5%' ? '5%' : 'gradino', t: numOrNull(g.t) || 0 };
    });
    return out;
  }
  function perEsport(dati, ora) {
    return { app: 'registro-ulu', v: 1, esportato: ora, sedute: dati.sedute, gradini: dati.gradini };
  }
  function copia(x) { return JSON.parse(JSON.stringify(x)); }

  /* Unisci: aggiunge quello che manca; se un esercizio c'è in tutti e due, tiene la versione modificata per ultima */
  function unisci(locale, imp) {
    var out = copia(locale), aggiunte = 0, aggiornate = 0;
    Object.keys(imp.sedute).forEach(function (k) {
      var b = imp.sedute[k], a = out.sedute[k];
      if (!a) { out.sedute[k] = copia(b); aggiunte += Object.keys(b.es).length; return; }
      Object.keys(b.es).forEach(function (n) {
        var x = a.es[n], y = b.es[n];
        if (!x) { a.es[n] = copia(y); aggiunte++; }
        else if ((y.t || 0) > (x.t || 0) && JSON.stringify(x) !== JSON.stringify(y)) { a.es[n] = copia(y); aggiornate++; }
      });
      if (b.data && (!a.data || (b.tData || 0) > (a.tData || 0))) { a.data = b.data; a.tData = b.tData || 0; }
    });
    Object.keys(imp.gradini).forEach(function (n) {
      var x = out.gradini[n], y = imp.gradini[n];
      if (!x || (y.t || 0) > (x.t || 0)) out.gradini[n] = copia(y);
    });
    return { dati: out, aggiunte: aggiunte, aggiornate: aggiornate };
  }
  function sostituisci(locale, imp) {
    var out = copia(imp);
    out.ultimoBackup = locale.ultimoBackup;
    return out;
  }
  function riepilogo(d) {
    var n = 0, ultimo = -1;
    Object.keys(d.sedute).forEach(function (k) {
      if (Object.keys(d.sedute[k].es).length) { n++; ultimo = Math.max(ultimo, idxChiave(k)); }
    });
    return { sedute: n, ultima: ultimo >= 0 ? daIdx(ultimo) : null };
  }

  var api = {
    UP: UP, DN: DN, SU2: SU2, TIENI: TIENI, GRADINI: GRADINI, SESSIONI: SESSIONI, PER_ID: PER_ID,
    sessioniSett: sessioniSett, sessioneDi: sessioneDi, idx: idx, daIdx: daIdx, chiave: chiave, leggiChiave: leggiChiave, idxChiave: idxChiave,
    maxRep: maxRep, regola: regola, isIper: isIper, gradino: gradino, esito: esito, prossima: prossima, converti: converti,
    catena: catena, calcola: calcola, haDati: haDati,
    nuovo: nuovo, valido: valido, normalizza: normalizza, perEsport: perEsport, unisci: unisci, sostituisci: sostituisci, riepilogo: riepilogo
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Logica = api;
})(this);
