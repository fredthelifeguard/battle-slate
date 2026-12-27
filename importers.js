"use strict";
/* Roster importers for the Battle Slate.
   Each parser takes text and returns a list: {name, faction, units, rules, source}.
   A unit is {name, pts, profiles, loadout, weapons, keywords, factionKeywords, abilities}.
   Loaded as a plain script by index.html and by tests/test.html. */

/* ───────────── Shared helpers ───────────── */
const escText = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const stripExt = (fileName, fallback) => String(fileName || '').replace(/\.[a-z0-9]{2,5}$/i, '').trim() || fallback;
const blankUnit = () => ({name:'', pts:'', profiles:[], loadout:[], weapons:[], keywords:[], factionKeywords:[], abilities:[]});

function cleanHTML(node){
  const ALLOW = {UL:'ul',OL:'ul',LI:'li',STRONG:'strong',B:'strong',EM:'em',I:'em',P:'p',BR:'br'};
  let out='';
  node.childNodes.forEach(n => {
    if(n.nodeType===3){ out += escText(n.nodeValue); }
    else if(n.nodeType===1){
      const tag = ALLOW[n.tagName];
      if(/^(SCRIPT|STYLE|IFRAME|OBJECT|SVG|IMG)$/i.test(n.tagName)) return;
      const inner = cleanHTML(n);
      if(tag==='br') out += '<br>';
      else if(tag) out += '<'+tag+'>'+inner+'</'+tag+'>';
      else out += inner;
    }
  });
  return out;
}
function safeHTML(str){ return cleanHTML(new DOMParser().parseFromString('<div>'+String(str||'')+'</div>','text/html').body.firstChild); }

/* ───────────── New Recruit / BattleScribe-style HTML export ───────────── */
function parseRoster(html, fileName){
  const doc = new DOMParser().parseFromString(html,'text/html');
  const T = el => el ? el.textContent.replace(/\s+/g,' ').trim() : '';
  const units=[]; let faction='';
  doc.querySelectorAll('[type="card"]').forEach(card => {
    if(card.querySelector('.rules-list') || !card.querySelector('.modelCharacteristic')) return;
    if(!faction) faction = (card.getAttribute('catalogue')||'').split(' - ').pop().trim();
    const u = blankUnit();
    const ptsSpan = [...card.querySelectorAll('span')].find(s => !s.children.length && T(s).toLowerCase()==='pts');
    if(ptsSpan){ u.pts = T(ptsSpan.previousElementSibling); u.name = T(ptsSpan.parentElement && ptsSpan.parentElement.previousElementSibling); }
    if(!u.name){ const s=[...card.querySelectorAll('span')].find(s=>T(s)); u.name = T(s) || 'Unit'; }
    let cur=null;
    card.querySelectorAll('.modelCharacteristic').forEach(mc => {
      const label = T(mc.children[0]); const val = T(mc.children[1]);
      if(!label) return;
      if(!cur || label in cur){ cur={}; u.profiles.push(cur); }
      cur[label]=val;
    });
    card.querySelectorAll('.model').forEach(m => {
      const count = T(m.querySelector('.model-name-options > span'));
      const opts = T(m.querySelector('.model-options'));
      const line = [count, opts].filter(Boolean).join(' ');
      if(line) u.loadout.push(line);
    });
    card.querySelectorAll('table.weapons-table').forEach(tb => {
      const kind = /melee/i.test(T(tb.querySelector('th.row-header'))) ? 'melee' : 'ranged';
      tb.querySelectorAll('tbody tr').forEach(tr => {
        if(tr.classList.contains('emptyRow')) return;
        const tds=[...tr.children]; const nameCell=tds[1]; if(!nameCell) return;
        const name = T(nameCell.querySelector('span')); if(!name) return;
        const v = tds.slice(2).map(T);
        u.weapons.push({kind, name, abil:T(nameCell.querySelector('[type="markdown"]')), range:v[0]||'', A:v[1]||'', skill:v[2]||'', S:v[3]||'', AP:v[4]||'', D:v[5]||''});
      });
    });
    card.querySelectorAll('.split').forEach(s => { const t=T(s); if(!t) return; (s.closest('.keywords') ? u.factionKeywords : u.keywords).push(t); });
    card.querySelectorAll('.rule-name').forEach(rn => { const name=T(rn); if(name) u.abilities.push({name, html: rn.nextElementSibling ? cleanHTML(rn.nextElementSibling) : ''}); });
    units.push(u);
  });
  const rules=[];
  doc.querySelectorAll('.rules-list .rule').forEach(r => { const rn=r.querySelector('.rule-name'); const name=T(rn); if(name) rules.push({name, html: rn.nextElementSibling ? cleanHTML(rn.nextElementSibling) : ''}); });
  return {name: stripExt(fileName, 'Army list'), faction, units, rules, source:'html'};
}

/* ───────────── Yellowscribe ─────────────
   Yellowscribe turns a roster into JSON for Tabletop Simulator and serves it for ten minutes at
   yellowscribe.link/get_army_by_id?id=<8 hex digits>. That JSON carries stat lines, weapons, abilities
   and keywords, but no points values and no army-wide rules. */
const YS_HOST = 'https://yellowscribe.link';
function ysCode(input){
  const t = String(input||'').trim();
  let m = t.match(/^[0-9a-f]{8}$/i);
  if(!m && /^https?:\/\/\S+$/i.test(t)) m = t.match(/[?&]id=([0-9a-f]{8})(?![0-9a-f])/i);
  return m ? (m[1]||m[0]).toLowerCase() : '';
}
const ysUrl = code => YS_HOST+'/get_army_by_id?id='+encodeURIComponent(code);

function parseYellowscribe(input, fileName){
  let data = input;
  if(typeof data === 'string'){
    try{ data = JSON.parse(data); }
    catch(e){ throw new Error('That is not complete Yellowscribe data. Copy the whole page, from the first { to the last }.'); }
  }
  if(!data || typeof data !== 'object') throw new Error('That is not Yellowscribe roster data.');
  if(data.err) throw new Error(/expired|not found/i.test(String(data.err)) ? 'That Yellowscribe code has expired. Codes last ten minutes, so make a new one and try again.' : 'Yellowscribe reported a problem with that roster.');
  const map = data.armyData || data.units;
  if(!map || typeof map !== 'object') throw new Error('That is not Yellowscribe roster data.');
  // Yellowscribe swaps a few characters so they survive Tabletop Simulator scripting. Put them back.
  const fix = s => String(s == null ? '' : s).replace(/\\+"/g,'"').replace(/＞/g,'>').replace(/＜/g,'<').trim();
  const vals = o => Array.isArray(o) ? o : (o && typeof o === 'object' ? Object.values(o) : []);
  const has = v => { const s = fix(v); return s && s !== '-' && s.toLowerCase() !== 'null' ? s : ''; };
  const order = Array.isArray(data.order) && data.order.length ? data.order.map(id => map[id]).filter(Boolean) : vals(map);
  const units = [];
  for(const src of order){
    if(!src || typeof src !== 'object' || !src.name) continue;
    const u = blankUnit(); u.name = fix(src.name);
    const profs = vals(src.modelProfiles);
    for(const p of profs){
      const o = {};
      for(const [k, v] of [['M',p.m],['T',p.t],['Sv',p.sv],['W',p.w],['LD',p.ld],['OC',p.oc],['InSv',p.insv]]){ const s = has(v); if(s) o[k] = s; }
      if(!Object.keys(o).length) continue;
      if(profs.length > 1 && p.name) o.Name = fix(p.name);
      u.profiles.push(o);
    }
    for(const m of vals(src.models && src.models.models)){
      const gear = vals(m.weapons).map(w => (w.number > 1 ? w.number+'x ' : '')+fix(w.name)).join(', ');
      u.loadout.push((m.number || 1)+'x '+fix(m.name)+(gear ? ': '+gear : ''));
    }
    for(const w of vals(src.weapons)){
      const range = fix(w.range);
      // The first line is the keyword list; later lines only repeat keyword names for tooltips.
      const abil = has(String(w.abilities == null ? '' : w.abilities).split('\n')[0]);
      u.weapons.push({kind: /^melee$/i.test(range) ? 'melee' : 'ranged', name: fix(w.name), abil,
        range, A: fix(w.a), skill: fix(w.bsws), S: fix(w.s), AP: fix(w.ap), D: fix(w.d)});
    }
    u.keywords = vals(src.keywords).map(fix).filter(Boolean);
    u.factionKeywords = vals(src.factionKeywords).map(fix).filter(Boolean);
    for(const a of vals(src.abilities)){ if(a && a.name) u.abilities.push({name: fix(a.name), html: escText(fix(a.desc)).replace(/\n/g,'<br>')}); }
    units.push(u);
  }
  if(!units.length) throw new Error('That Yellowscribe roster has no units in it.');
  const tally = new Map();
  for(const u of units) for(const k of u.factionKeywords) tally.set(k, (tally.get(k)||0)+1);
  const faction = [...tally].sort((a,b) => b[1]-a[1] || b[0].length-a[0].length).map(x => x[0])[0] || '';
  return {name: stripExt(fileName, faction ? faction+' (Yellowscribe)' : 'Yellowscribe roster'), faction, units, rules:[], source:'yellowscribe'};
}

/* ───────────── Plain-text lists ─────────────
   Reads the text exports of the official app, New Recruit and BattleScribe, and hand-typed lists, by
   looking for lines that carry a points value: "Legionaries (90 Points)", "Chaos Lord [90pts]",
   "Char1: 1x Abaddon the Despoiler (310 pts): Warlord". Bulleted or indented lines under a unit become
   its loadout. Text lists have no stats, so their units are stored as references and filled in from
   datasheets already imported another way (see resolveUnit). */
function parseTextList(text, fileName){
  const lines = String(text||'').replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').split('\n');
  const HEAD = /^(?:char(?:acter)?\s*\d+\s*:\s*)?(?:(\d+)\s*x\s+)?(.+?)\s*[\[(]\s*(\d[\d,.]*)\s*(?:pts?|points?)\s*[\])]\s*:?\s*(.*)$/i;
  const HEAD2 = /^(?:(\d+)\s*x\s+)?(.+?)\s*[-–—:]\s*(\d[\d,.]*)\s*(?:pts?|points?)$/i;
  const BULLET = /^\s*[•◦●○▪■·∙‣⁃*\-–—.]+\s*/;
  const SIZE = /^(combat patrol|incursion|strike force|onslaught|boarding actions?)\b/i;
  const SECTION = /^(characters?|epic heroe?s?|battleline|dedicated transports?|transports?|other datasheets?|allied units?|fortifications?|infantry|vehicles?|monsters?|mounted|beasts?|swarms?|configuration|units?)$/i;
  const TOTAL = /^((army|list|grand)\s+)?(total|points?|battle size|game size|army|roster)\b/i;
  const EXTRA = /^(enhancements?|warlord|upgrades?|relics?)\b/i;   // priced lines that belong to the unit above
  const units = [], plain = [];
  let cur = null, faction = '', detachment = '';
  const meta = t => {
    let m;
    if((m = t.match(/faction(?:\s+keywords?)?\s*:\s*(.+?)[\s+]*$/i))) faction = faction || m[1].split(' - ').pop().trim();
    else if((m = t.match(/detachment(?:\s+choice)?\s*:\s*(.+?)[\s+]*$/i))) detachment = detachment || m[1].trim();
    else if((m = t.match(/^\+\+\s*.+?\(([^()]+)\)\s*\[/))) faction = faction || m[1].split(' - ').pop().trim();
    else return false;
    return true;
  };
  for(const raw of lines){
    const t = raw.trim();
    if(!t){ cur = null; continue; }
    if(/^[+#=]/.test(t) || /^exported with/i.test(t)){ meta(t); cur = null; continue; }
    const indent = raw.match(/^\s*/)[0].length;
    const bulleted = BULLET.test(raw) || /^\d+[.)]\s/.test(t);
    const bare = t.replace(BULLET,'').replace(/^\d+[.)]\s+/,'').trim();
    // A hand-typed list may bullet the units themselves ("- Legionaries (90 pts)"), so a bulleted
    // line at the margin can open a unit, but only at the start of a block or after another such unit.
    const m = !indent && (!bulleted || !cur || cur._bulleted) && (bare.match(HEAD) || bare.match(HEAD2));
    const extra = m && EXTRA.test(m[2]);
    if(cur && (extra || (!m && (indent || bulleted)))){
      if(cur._indent == null) cur._indent = indent;
      if(bare) cur.loadout.push((indent > cur._indent || /^\s*◦/.test(raw) ? '– ' : '')+bare);
      continue;
    }
    if(m){
      const name = m[2].replace(/[:\s]+$/,'').trim();
      if(extra || SIZE.test(name) || TOTAL.test(name) || !/[a-z]/i.test(name)){ cur = null; continue; }
      cur = {name, pts: m[3].replace(/[,.](?=\d{3}\b)/g,'').replace(/[,.]\d*$/,''), loadout: [], ref: true, _count: +m[1] || 0, _bulleted: bulleted};
      if(m[4] && m[4].trim()) cur.loadout.push(m[4].trim());
      units.push(cur);
      continue;
    }
    if(meta(t)) { cur = null; continue; }
    if(cur && !SECTION.test(t)){ cur.loadout.push(t); continue; }   // unbulleted wargear line directly under a unit
    cur = null;
    if(!SECTION.test(t)) plain.push({text: t, after: units.length});
  }
  // The official app's export opens with "List name (1990 Points)", then faction, detachment and
  // battle size on lines of their own. Tell that title apart from a real first unit.
  let name = '';
  if(units.length >= 2 && !units[0].loadout.length && !units[0]._count){
    const rest = units.slice(1).reduce((s,u) => s + (+u.pts||0), 0);
    const info = plain.filter(p => p.after === 1).map(p => p.text);
    if(+units[0].pts === rest || info.length){
      name = units.shift().name;
      const extra = info.filter(x => !SIZE.test(x));
      if(!faction && extra.length) faction = extra.shift();
      if(!detachment && extra.length) detachment = extra.join(', ');
    }
  }
  for(const u of units){ if(u._count > 1 && !u.loadout.length) u.loadout.push(u._count+' models'); delete u._count; delete u._indent; delete u._bulleted; }
  // Failing that, a short line above the first unit ("Friday game") names the list.
  const lead = plain.find(p => p.after === 0 && p.text.length <= 60 && !p.text.includes(':'));
  return {name: name || stripExt(fileName, '') || (lead && lead.text) || 'Text list', faction, detachment, units, rules:[], source:'text'};
}

/* ───────────── Filling text lists from saved datasheets ───────────── */
const normName = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();
// "➤ Plasma pistol - supercharge" and "Daemon hammer (melee)" both answer to the wargear name in a list.
const weaponBase = name => normName(String(name||'').replace(/^[➤>\s]+/,'').replace(/\s*\((melee|ranged)\)\s*$/i,'').split(/\s[-–—]\s/)[0]);

/* Datasheets by unit name, taken from every list that carries real profiles. Pass lists newest first. */
function buildLibrary(lists){
  const lib = new Map();
  for(const l of lists||[]){
    if(l.source === 'text') continue;
    for(const u of l.units||[]){ const k = normName(u.name); if(k && !lib.has(k) && (u.profiles||[]).length) lib.set(k, {unit:u, from:l.name}); }
  }
  return lib;
}
function findInLibrary(lib, name){
  const k = normName(name); if(!k) return null;
  for(const c of [k, k.replace(/s$/,''), k+'s', k.replace(/^the /,''), 'the '+k]){ if(lib.has(c)) return lib.get(c); }
  return null;
}
/* Turn one text-list reference into a displayable unit. With a saved datasheet it borrows the stats,
   weapons, abilities and keywords, keeps the text list's own points and loadout, and flags weapons the
   text does not name (off:true) because the saved sheet may come from a different loadout. */
function resolveUnit(ref, lib){
  const u = blankUnit(); u.name = ref.name; u.pts = ref.pts || ''; u.loadout = ref.loadout || [];
  const hit = findInLibrary(lib, ref.name);
  if(!hit){ u.stub = true; return u; }
  const src = hit.unit, text = ' '+normName(u.loadout.join(' , '))+' ';
  const weapons = (src.weapons||[]).map(w => { const b = weaponBase(w.name); const o = {...w}; delete o.off; if(!(b && text.includes(' '+b+' '))) o.off = true; return o; });
  const named = weapons.filter(w => !w.off).length;
  if(!named || named === weapons.length) weapons.forEach(w => { delete w.off; });
  else weapons.sort((a,b) => (a.off?1:0) - (b.off?1:0));
  return {...u, pts: u.pts || src.pts || '', profiles: src.profiles||[], weapons, keywords: src.keywords||[], factionKeywords: src.factionKeywords||[], abilities: src.abilities||[], from: hit.from};
}
/* Lists as the page shows them: text lists get their references resolved against the others. */
function resolveLists(rawLists){
  const lib = buildLibrary(rawLists);
  return rawLists.map(l => l.source === 'text' ? {...l, units: (l.units||[]).map(u => resolveUnit(u, lib))} : l);
}

/* ───────────── Stratagems copied from another copy of the page ─────────────
   Rosters carry no stratagems. The page's own saved stratagems travel as a small JSON pack: stratPack
   writes it, parseStratPack reads it back and tidies every field, since the text arrives by paste. */
const STRAT_FIELDS = ['id','name','cp','source','turn','phases','when','target','effect','restrict','order'];
function stratPack(strats){
  return JSON.stringify({battleSlateStratagems: 1, strats: (strats||[]).map(s => { const o = {}; for(const k of STRAT_FIELDS){ if(s[k] != null && s[k] !== '') o[k] = s[k]; } return o; })});
}
const isStratPack = data => !!data && typeof data === 'object' && !Array.isArray(data) && 'battleSlateStratagems' in data && Array.isArray(data.strats);
function parseStratPack(input){
  const WRONG = 'That is not a copied set of stratagems. Use "Copy my stratagems" on the other page and paste all of it here.';
  let data = input;
  if(typeof data === 'string'){ try{ data = JSON.parse(data.trim()); }catch(e){ throw new Error(WRONG); } }
  if(!isStratPack(data)) throw new Error(WRONG);
  const str = (v, max) => String(v == null ? '' : v).replace(/\s+/g,' ').trim().slice(0, max);
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0, 60);
  const out = [];
  data.strats.forEach((s, i) => {
    if(!s || typeof s !== 'object') return;
    const name = str(s.name, 80), effect = str(s.effect, 1500);
    if(!name || !effect) return;
    const source = str(s.source, 60) || 'Custom';
    const o = {id: slug(str(s.id, 60)) || slug(source+'-'+name) || 'stratagem-'+i, name, cp: str(s.cp == null ? '1' : s.cp, 4) || '1', source,
      turn: ['you','opp','any'].includes(s.turn) ? s.turn : 'any',
      phases: Array.isArray(s.phases) ? [...new Set(s.phases.map(Number).filter(p => Number.isInteger(p) && p >= 0 && p <= 4))] : [],
      effect, order: Number.isFinite(+s.order) ? +s.order : i};
    for(const k of ['when','target','restrict']){ const v = str(s[k], 600); if(v) o[k] = v; }
    out.push(o);
  });
  if(!out.length) throw new Error('There are no stratagems in that.');
  return out;
}

/* ───────────── What did the user give us? ───────────── */
function detectImport(text){
  const t = String(text||'').trim();
  if(!t) return '';
  if(ysCode(t)) return 'ys-code';
  if(t[0] === '{'){ try{ if(isStratPack(JSON.parse(t))) return 'strats'; }catch(e){} }
  if(t[0] === '{' || t[0] === '[') return 'ys-json';
  if(/<(!doctype|html|head|body|div|table)\b/i.test(t.slice(0, 4000))) return 'html';
  return 'text';
}

if(typeof module !== 'undefined' && module.exports){
  module.exports = {parseRoster, parseYellowscribe, parseTextList, resolveUnit, resolveLists, buildLibrary, detectImport, ysCode, ysUrl, normName, weaponBase, stratPack, parseStratPack};
}
