// Local interface for the Banking Secrecy as Code pilot. Values are rendered with textContent only.

const TOKEN = document.querySelector('meta[name="session-token"]').content;
let EXPLORER = 'https://sepolia.etherscan.io';
let state = null;

async function api(path, body) {
  const res = await fetch(`/api/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'X-Session-Token': TOKEN, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

function el(tag, text, attrs = {}) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

const $ = (id) => document.getElementById(id);
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const txLink = (hash) => el('a', `${hash.slice(0, 10)}…`, { href: `${EXPLORER}/tx/${hash}`, target: '_blank', rel: 'noopener noreferrer' });
const code = (text) => { const td = el('td'); td.append(el('code', text)); return td; };
const anchoredCell = (tx) => { const td = el('td'); td.append(tx ? txLink(tx) : document.createTextNode('no')); return td; };
const when = (iso) => new Date(iso).toLocaleString('de-CH');

function say(id, parts, kind = '') {
  const node = $(id);
  node.replaceChildren(...parts.map((p) => (typeof p === 'string' ? document.createTextNode(p) : p)));
  node.className = `status ${kind}`;
}

function withTxs(prefix, txs = []) {
  const parts = [prefix];
  txs.forEach((t, i) => { parts.push(i ? ', ' : ' ', txLink(t)); });
  return parts;
}

async function busy(fn) {
  const all = document.querySelectorAll('button');
  all.forEach((b) => { b.disabled = true; });
  try { await fn(); } finally { all.forEach((b) => { b.disabled = false; }); }
}

function fill(table, rows, empty) {
  const tbody = $(table).querySelector('tbody');
  tbody.replaceChildren(...rows);
  $(table).hidden = rows.length === 0;
  if (empty) $(empty).hidden = rows.length > 0;
}

async function render() {
  state = await api('status');
  const pub = await api('public');

  fill('public-table', [
    ...pub.records.map((r) => { const tr = el('tr'); tr.append(el('td', 'encrypted record'), code(`${r.commitment.slice(0, 24)}…`), anchoredCell(r.anchorTx)); return tr; }),
    ...pub.logHeads.map((h) => { const tr = el('tr'); tr.append(el('td', 'disclosure log'), code(`${h.hash.slice(0, 24)}…`), anchoredCell(h.anchorTx)); return tr; }),
  ]);
  if (!pub.anchor) say('public-status', ['Sepolia anchoring is off: everything runs locally (README, Sepolia).']);

  fill('record-table', state.records.map((r) => {
    const tr = el('tr');
    tr.append(code(short(r.tokenAddress)), code(r.recordId), code(`${r.commitment.slice(0, 16)}…`), anchoredCell(r.anchorTx));
    return tr;
  }));

  const sel = $('q-address');
  const keep = sel.value;
  sel.replaceChildren(...state.records.map((r) => el('option', short(r.tokenAddress), { value: r.tokenAddress })));
  if (keep) sel.value = keep;
  if (!$('q-basis').options.length) $('q-basis').replaceChildren(...state.bases.map((b) => el('option', b.label, { value: b.code })));

  const names = Object.fromEntries(state.custodians.map((c) => [c.id, c.name]));
  fill('request-table', state.requests.map((q) => {
    const tr = el('tr');
    const who = el('td', undefined, { class: 'chips' });
    for (const c of state.custodians) {
      const d = q.decisions[c.id];
      if (d) {
        const mark = el('span', `${c.id} ${d.released ? 'released' : 'refused'}`, { class: d.released ? 'done' : 'refused', title: d.released ? names[c.id] : `${names[c.id]}: ${d.errors.join('; ')}` });
        who.append(mark);
      } else if (!q.opened) {
        const b = el('button', `${c.id} decide`, { title: names[c.id] });
        b.onclick = () => busy(async () => {
          say('custodian-status', [`${names[c.id]} checks ${q.requestId} and, if valid, re-seals its share to the authority…`]);
          try {
            const r = await api(`requests/${q.requestId}/custodians/${c.id}/decide`, {});
            if (r.blocked) say('custodian-status', [r.blocked], 'error');
            else if (r.released) say('custodian-status', [`${names[c.id]} released its share for ${q.requestId}.`], 'ok');
            else say('custodian-status', [`${names[c.id]} refused ${q.requestId}: ${r.errors.join('; ')}.`], 'error');
            await render();
          } catch (e) { say('custodian-status', [e.message], 'error'); }
        });
        who.append(b);
      }
    }
    const actions = el('td', undefined, { class: 'actions' });
    if (q.opened) actions.append(el('span', `opened, log #${q.opened.logSeq}`));
    else if (q.released >= state.threshold) {
      const b = el('button', 'open the record');
      b.onclick = () => busy(async () => {
        say('authority-status', [`The authority combines ${state.threshold} shares and opens one record…`]);
        try {
          const r = await api(`requests/${q.requestId}/open`, {});
          if (r.blocked) { say('authority-status', [r.blocked], 'error'); return; }
          const dl = $('identity');
          dl.replaceChildren(...[['Request', q.requestId], ['Name', r.identity.name], ['Birth date', r.identity.birthDate], ['Domicile', r.identity.domicile], ['Token address', r.identity.tokenAddress], ['Released by', r.custodians.map((c) => names[c]).join(', ')]].flatMap(([k, v]) => [el('dt', k), el('dd', v)]));
          dl.hidden = false;
          say('authority-status', withTxs(`Record opened for the authority only, shown once and not stored. Logged as entry #${r.logEntry.seq}${r.txs.length ? ', log head anchored:' : '.'}`, r.txs), r.warning ? 'error' : 'ok');
          if (r.warning) say('public-status', [r.warning], 'error');
          await render();
        } catch (e) { say('authority-status', [e.message], 'error'); }
      });
      actions.append(b);
    } else actions.append(el('span', `${q.released} of ${state.threshold} released`, { class: 'quiet' }));
    tr.append(el('td', q.requestId), el('td', q.basisLabel), el('td', `${q.authority.name}${q.authority.country === 'CH' ? '' : ', abroad'}`), who, actions);
    return tr;
  }), 'no-requests');

  fill('log-table', state.log.map((e) => {
    const tr = el('tr');
    tr.append(el('td', String(e.seq)), el('td', e.legalBasis), el('td', e.custodians.join(', ')), el('td', when(e.releasedAt)), el('td', e.notifyAfter ?? 'not set'), code(`${e.hash.slice(0, 16)}…`), anchoredCell(e.anchorTx));
    return tr;
  }), 'no-log');
}

$('record-form').onsubmit = (ev) => {
  ev.preventDefault();
  return busy(async () => {
    say('institution-status', ['Encrypting the record, splitting its key 3 of 5, sealing each share to one custodian (X25519 + ML-KEM-768), then anchoring its hash…']);
    try {
      const r = await api('records', { tokenAddress: $('r-address').value.trim(), name: $('r-name').value, birthDate: $('r-birth').value.trim(), domicile: $('r-domicile').value });
      if (r.blocked) say('institution-status', [r.blocked], 'error');
      else say('institution-status', withTxs(`Record ${r.recordId} created. The key is gone; five sealed shares remain${r.txs.length ? '. Hash anchored:' : '.'}`, r.txs), r.warning ? 'error' : 'ok');
      if (r.warning) say('public-status', [r.warning], 'error');
      await render();
    } catch (e) { say('institution-status', [e.message], 'error'); }
  });
};

$('request-form').onsubmit = (ev) => {
  ev.preventDefault();
  return busy(async () => {
    try {
      const r = await api('requests', { tokenAddress: $('q-address').value, legalBasis: $('q-basis').value, decisionReference: $('q-ref').value, foreign: $('q-foreign').checked, notifyAfter: $('q-notify').value.trim() });
      say('authority-status', [`${r.requestId} sent. Each custodian now decides on its own.`], 'ok');
      $('identity').hidden = true;
      await render();
    } catch (e) { say('authority-status', [e.message], 'error'); }
  });
};

$('verify').onclick = () => busy(async () => {
  say('public-status', ['Recomputing every hash and asking Sepolia…']);
  try {
    const v = await api('verify', {});
    const broken = v.records.filter((r) => !r.intact).length;
    const unanchored = v.records.filter((r) => r.anchoredAt === 0).length + (v.logHeadAnchoredAt === 0 ? 1 : 0);
    const anchoring = v.records.some((r) => r.anchoredAt !== null) || v.logHeadAnchoredAt !== null;
    const msg = `${v.records.length} record(s), ${broken} altered. Log of ${v.logEntries} entr${v.logEntries === 1 ? 'y' : 'ies'}: ${v.logIntact ? 'chain intact' : 'CHAIN BROKEN'}.${anchoring ? ` ${unanchored} hash(es) not yet anchored on Sepolia.` : ''}`;
    say('public-status', [msg], broken || !v.logIntact ? 'error' : 'ok');
  } catch (e) { say('public-status', [e.message], 'error'); }
});

$('anchor-missing').onclick = () => busy(async () => {
  say('public-status', ['Anchoring every hash that has no Sepolia transaction yet…']);
  try {
    const r = await api('anchor-missing', {});
    if (r.blocked) say('public-status', withTxs(r.blocked, r.txs), 'error');
    else say('public-status', r.txs.length ? withTxs('Anchored:', r.txs) : ['Nothing to anchor.'], 'ok');
    await render();
  } catch (e) { say('public-status', [e.message], 'error'); }
});

EXPLORER = (await api('config')).explorer;
await render();
