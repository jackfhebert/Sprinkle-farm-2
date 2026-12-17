// The "Who's farming?" screen: pick your farmer, add one, or change one.
// Shown every time the game opens (a shared family computer), before the
// farm loads. Resolves with the chosen player.

import * as P from './players.js';
import * as Move from './movefarms.js';
import { track } from '../analytics.js';
import * as Save from './save.js';
import * as G from './rules.js';
import { fmt } from './format.js';
import { ISLANDS } from '../farmgrowth.js';
import { layoutFor } from './strikefarm.js';
import { CROP_BY_ID, drawCrop } from '../art/crops.js';

const $ = (id) => document.getElementById(id);

/** Draw a candy into a small canvas (the farmer's picture). */
export function candyIcon(id, size = 64) {
  const c = document.createElement('canvas');
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  c.width = c.height = Math.round(size * dpr);
  c.style.width = c.style.height = `${size}px`;
  c.setAttribute('aria-hidden', 'true');
  const ctx = c.getContext('2d');
  if (ctx && CROP_BY_ID[id]) {
    ctx.scale(dpr, dpr);
    drawCrop(ctx, CROP_BY_ID[id], size / 2, size * 0.9, size / 110, 1, 0.5, { sway: 0 });
  }
  return c;
}

/** One line about a farm: "Heart island · 1.2K gold", or "New farm". */
export function farmLine(storage, id, name) {
  G.useLayout(layoutFor(name)); // the game sets it again once someone is picked
  const s = Save.load(storage, P.saveKeyFor(id));
  if (!s) return 'New farm';
  const where = G.farmComplete(s) ? `${ISLANDS.at(-1).shape.name}!` : `${ISLANDS[G.shownIsland(s)].shape.name} island`;
  return `${where} · ${fmt(s.gold)} gold`;
}

export function choosePlayer(storage = globalThis.localStorage) {
  return new Promise((resolve) => {
    const modal = $('players');
    const list = $('farmerList');
    const form = $('farmerForm');
    let editing = null;    // player being changed, or null when adding
    let candy = P.CANDY_CHOICES[0];

    function showList() {
      const players = P.listPlayers(storage);
      if (!players.length) return showForm(null);
      form.hidden = true;
      $('moveBox').hidden = true;
      list.hidden = false;
      $('moveLink').hidden = false;
      $('playersTitle').textContent = "Who's farming?";
      list.replaceChildren();
      for (const p of players) {
        const card = document.createElement('div');
        card.className = 'farmer';
        const go = document.createElement('button');
        go.type = 'button';
        go.className = 'pick';
        go.append(candyIcon(p.candy));
        const name = document.createElement('b');
        name.textContent = p.name;
        const line = document.createElement('span');
        line.textContent = farmLine(storage, p.id, p.name);
        go.append(name, line);
        go.onclick = () => done(p);
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'edit';
        edit.title = `Change ${p.name}`;
        edit.setAttribute('aria-label', `Change ${p.name}`);
        edit.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>';
        edit.onclick = () => showForm(p);
        card.append(go, edit);
        list.append(card);
      }
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'farmer add';
      add.innerHTML = '<span class="plus">+</span><b>Add a farmer</b>';
      add.onclick = () => showForm(null);
      list.append(add);
      fitColumns();
    }

    // More farmers, more columns: the box grows sideways (up to the screen) instead of off the bottom.
    function fitColumns() {
      const box = modal.querySelector('.who');
      if (list.hidden) { box.style.removeProperty('width'); return; }
      const cols = P.pickerColumns(list.children.length, window.innerWidth);
      list.style.setProperty('--cols', String(cols));
      box.style.width = `${cols * 170 + (cols - 1) * P.CARD_GAP + 64}px`;
    }
    window.addEventListener('resize', () => { if (!modal.hidden) fitColumns(); });

    function showForm(p) {
      editing = p;
      const first = !p && !P.listPlayers(storage).length;
      list.hidden = true;
      $('moveBox').hidden = true;
      $('moveLink').hidden = true;
      form.hidden = false;
      fitColumns();
      $('playersTitle').textContent = p ? `Change ${p.name}` : first ? 'Welcome, farmer!' : 'New farmer';
      $('farmerName').value = p ? p.name : '';
      $('farmerName').placeholder = first ? 'Your name' : 'Name';
      candy = p ? p.candy : P.CANDY_CHOICES[P.listPlayers(storage).length % P.CANDY_CHOICES.length];
      $('formOk').textContent = p ? 'Save' : 'Start farming';
      $('formBack').hidden = first;
      $('removeFarmer').hidden = !p;
      $('formMove').hidden = !first;
      if (p) $('removeFarmer').textContent = `Remove ${p.name}'s farm…`;
      const pick = $('candyPick');
      pick.replaceChildren();
      for (const id of P.CANDY_CHOICES) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'candy';
        b.title = CROP_BY_ID[id].name;
        b.setAttribute('aria-label', CROP_BY_ID[id].name);
        b.setAttribute('aria-pressed', String(id === candy));
        b.append(candyIcon(id, 48));
        b.onclick = () => {
          candy = id;
          for (const o of pick.children) o.setAttribute('aria-pressed', String(o === b));
        };
        pick.append(b);
      }
      $('farmerName').focus?.();
    }

    form.onsubmit = (e) => {
      e.preventDefault();
      if (editing) {
        P.updatePlayer(storage, editing.id, { name: $('farmerName').value, candy });
        showList();
      } else {
        track('farmer/new');
        done(P.addPlayer(storage, $('farmerName').value, candy));
      }
    };
    $('formBack').onclick = showList;
    $('removeFarmer').onclick = () => {
      if (!editing) return;
      if (!window.confirm(`Remove ${editing.name}'s farm? It will be gone for good.`)) return;
      P.removePlayer(storage, editing.id);
      showList();
    };

    // Moving farms: a code with every farm here, and a box to paste one from elsewhere.
    function showMove(pasted = '') {
      list.hidden = true;
      form.hidden = true;
      $('moveLink').hidden = true;
      $('moveBox').hidden = false;
      fitColumns();
      // Arriving with a code in the link: only bringing farms in, so the
      // code for the farms already here would just be confusing.
      $('playersTitle').textContent = pasted ? 'Your farms are here!' : 'Move farms';
      $('moveOutBox').hidden = !!pasted;
      $('moveInLabel').textContent = pasted ? 'Press the button to bring them onto this computer:' : 'Got a code? Paste it here:';
      const code = Move.exportCode(storage);
      $('moveOut').value = code || 'No farms on this computer yet.';
      $('moveCopy').hidden = !code;
      $('moveCopy').textContent = 'Copy the code';
      $('moveIn').value = pasted;
      $('moveMsg').textContent = '';
      $('moveMsg').className = '';
    }
    $('moveLink').onclick = () => showMove();
    $('formMove').onclick = () => showMove();
    $('moveBack').onclick = showList;
    $('moveOut').onfocus = () => $('moveOut').select();
    $('moveCopy').onclick = async () => {
      $('moveOut').select();
      let ok = false;
      try { await navigator.clipboard.writeText($('moveOut').value); ok = true; } catch { ok = document.execCommand?.('copy') ?? false; }
      $('moveCopy').textContent = ok ? 'Copied!' : 'Select it and copy';
      track('farms/copied');
    };
    $('moveGo').onclick = () => {
      const text = $('moveIn').value;
      const msg = $('moveMsg');
      if (!Move.readCode(text)) {
        msg.textContent = "That code doesn't look right. Copy the whole thing and try again.";
        msg.className = 'bad';
        return;
      }
      const same = Move.clashes(storage, text);
      if (same.length && !window.confirm(`${same.join(', ')} already ${same.length === 1 ? 'has a farm' : 'have farms'} here. Replace ${same.length === 1 ? 'it' : 'them'} with the farm${same.length === 1 ? '' : 's'} from the code?`)) return;
      const names = Move.importCode(storage, text);
      track('farms/moved-in');
      showList();
      window.alert?.(`Welcome, ${names.join(', ')}! Your farm${names.length === 1 ? ' is' : 's are'} here.`);
    };

    function done(p) {
      modal.hidden = true;
      resolve(p);
    }

    modal.hidden = false;
    // A link with the code in it (play.html#farms=FARMS1-…) opens the paste box, filled in.
    const hash = decodeURIComponent(globalThis.location?.hash ?? '');
    if (hash.startsWith('#farms=')) {
      history.replaceState?.(null, '', location.pathname + location.search);
      showMove(hash.slice(7));
    } else showList();
  });
}
