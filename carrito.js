'use strict';

document.documentElement.classList.add('js');
const byId = id => document.getElementById(id);
const products = new Map();
const price = value => '$' + value.toLocaleString('es-MX');
const storageKey = 'taqueria-pily.carrito.v2';
const oldKey = 'taqueria-pily.carrito.v1';
const noteLimit = 200;
// notes[i] es la nota de orders[i].
const fresh = () => ({ orders: [{}], notes: [''], active: 0, drinks: {} });

for (const card of document.querySelectorAll('article[data-id]')) {
  const name = card.querySelector('h3').textContent;
  const detail = card.querySelector('small').textContent;
  const id = card.dataset.id;
  products.set(id, {
    label: (detail.includes('litro') || card.closest('.variants')) ? name + ' · ' + detail : name,
    taco: card.dataset.category === 'Tacos',
    price: Number(card.dataset.price),
    quantity: card.querySelector('.quantity'),
    minus: card.querySelector('[data-step="-1"]')
  });
  card.querySelector('.stepper').hidden = false;
  for (const button of card.querySelectorAll('[data-step]')) {
    button.onclick = () => changeQuantity(id, Number(button.dataset.step));
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function restore() {
  const result = fresh();
  try {
    const saved = localStorage.getItem(storageKey);
    const legacy = saved === null && localStorage.getItem(oldKey);
    if (!saved && !legacy) return result;
    const data = JSON.parse(saved ?? legacy);
    let skipped = false;
    function copy(items, destination, taco) {
      if (!isRecord(items)) throw Error('Formato de carrito desconocido');
      for (const [id, qty] of Object.entries(items)) {
        const p = products.get(id);
        if (!p || !Number.isSafeInteger(qty) || qty < 1 || !Number.isSafeInteger(p.price * qty) ||
            (taco !== undefined && p.taco !== taco)) {
          skipped = true;
          continue;
        }
        const target = destination ?? (p.taco ? result.orders[0] : result.drinks);
        target[id] = qty;
      }
    }
    if (legacy) {
      copy(data);
      byId('notice').textContent = 'Recuperamos tu carrito anterior: los tacos están en la Orden 1 y las bebidas son compartidas.';
    } else {
      if (!Array.isArray(data.orders) || !data.orders.length) throw Error('Faltan órdenes');
      result.orders = data.orders.map(items => {
        const order = {};
        copy(items, order, true);
        return order;
      });
      result.notes = result.orders.map((_, i) => {
        const note = Array.isArray(data.notes) ? data.notes[i] : '';
        return typeof note === 'string' ? note.slice(0, noteLimit) : '';
      });
      copy(data.drinks, result.drinks, false);
      result.active = Number.isInteger(data.active) && data.orders[data.active] ? data.active : 0;
    }
    if (skipped) byId('notice').textContent += ' Revisa tu pedido: algunas partidas guardadas ya no son válidas.';
  } catch {
    byId('notice').textContent = 'No se pudo recuperar el carrito guardado. Revisa el pedido antes de continuar.';
    return fresh();
  }
  return result;
}
const state = restore();

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    byId('notice').textContent = 'Puedes seguir pidiendo, pero este navegador no pudo guardar el carrito.';
  }
}
function changeQuantity(id, delta, orderIndex = state.active) {
  const product = products.get(id);
  const items = product.taco ? state.orders[orderIndex] : state.drinks;
  const qty = (items[id] || 0) + delta;
  if (qty < 0 || !Number.isSafeInteger(qty * product.price)) return;
  if (qty) items[id] = qty;
  else delete items[id];
  if (product.taco && !Object.keys(items).length) state.notes[orderIndex] = '';
  update();
  byId('status').textContent = product.label + ': ' + qty;
}

// Los índices identifican las órdenes por su posición en el pedido.
// Con una sola orden no se muestran controles; aparecen al crear la segunda.
function drawOrders(tacos) {
  const tabs = byId('order-tabs');
  const several = state.orders.length > 1;
  byId('editor').hidden = byId('drinks-note').hidden = !several;
  byId('create').hidden = several || !tacos;
  while (tabs.children.length > state.orders.length) tabs.lastChild.remove();
  while (tabs.children.length < state.orders.length) {
    const index = tabs.children.length;
    const tab = element('button', 'Orden ' + (index + 1));
    tab.onclick = () => {
      state.active = index;
      update();
    };
    tabs.append(tab);
  }
  [...tabs.children].forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === state.active)));
  byId('remove').setAttribute('aria-label', 'Eliminar Orden ' + (state.active + 1));
}
function focusActiveOrder() {
  if (byId('editor').hidden) {
    byId('create').focus({ preventScroll: true });
    return;
  }
  const tabs = byId('order-tabs');
  tabs.children[state.active].focus({ preventScroll: true });
  tabs.scrollLeft = tabs.children[state.active].offsetLeft - tabs.offsetLeft - 8;
}
byId('create').onclick = byId('create-more').onclick = () => {
  state.orders.push({});
  state.notes.push('');
  state.active = state.orders.length - 1;
  update();
  byId('tacos').scrollIntoView();
  focusActiveOrder();
  byId('status').textContent = 'Orden ' + state.orders.length + ' creada.';
};
byId('remove').onclick = () => {
  if (Object.keys(state.orders[state.active]).length &&
      !window.confirm('¿Eliminar la Orden ' + (state.active + 1) + ' y sus tacos?')) return;
  state.orders.splice(state.active, 1);
  state.notes.splice(state.active, 1);
  if (!state.orders.length) Object.assign(state, fresh());
  state.active = Math.min(state.active, state.orders.length - 1);
  update();
  focusActiveOrder();
};

function summarize() {
  let tacos = 0, drinks = 0, subtotal = 0;
  const groups = [];
  function add(title, items, index) {
    const lines = [];
    for (const [id, qty] of Object.entries(items)) {
      const product = products.get(id);
      const amount = qty * product.price;
      subtotal += amount;
      if (product.taco) tacos += qty;
      else drinks += qty;
      lines.push({ id, qty, amount, product });
    }
    if (lines.length) groups.push({ title, index, lines });
  }
  state.orders.forEach((order, i) => add('Orden ' + (i + 1), order, i));
  add('Bebidas', state.drinks, null);
  return { groups, tacos, drinks, subtotal };
}

function refresh() {
  for (const [id, product] of products) {
    const items = product.taco ? state.orders[state.active] : state.drinks;
    const qty = items[id] || 0;
    product.quantity.textContent = qty;
    product.minus.hidden = product.quantity.hidden = qty === 0;
  }
  for (const option of document.querySelectorAll('.variants option')) {
    const qty = state.drinks[option.value];
    option.textContent = option.dataset.detail + (qty ? ' (' + qty + ')' : '');
  }
  const summary = summarize();
  drawOrders(summary.tacos);
  const counts = [];
  if (summary.tacos) counts.push(summary.tacos + (summary.tacos === 1 ? ' taco' : ' tacos'));
  if (summary.drinks) counts.push(summary.drinks + (summary.drinks === 1 ? ' bebida' : ' bebidas'));
  byId('count').textContent = counts.join(' y ');
  byId('subtotal').textContent = price(summary.subtotal);
  bar.hidden = !summary.groups.length;
  if (byId('cart').open) drawSummary(summary);
}
function update() {
  save();
  refresh();
}
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function noteField(index) {
  const label = element('label', state.orders.length > 1 ? 'Nota para la Orden ' + (index + 1) : 'Nota para tus tacos');
  label.className = 'order-note';
  const input = document.createElement('input');
  input.maxLength = noteLimit;
  input.placeholder = 'Ej. sin cilantro, tortilla sencilla';
  input.value = state.notes[index];
  input.oninput = () => {
    state.notes[index] = input.value;
    save();
  };
  label.append(input);
  return label;
}
function drawSummary({groups, subtotal}) {
  const lines = byId('lines');
  const previous = document.activeElement?.dataset.control;
  lines.replaceChildren();
  if (!groups.length) lines.append(element('p', 'Tu pedido está vacío. Cierra esta ventana y elige tus tacos.'));
  for (const {title, index, lines: entries} of groups) {
    if (state.orders.length > 1) lines.append(element('h3', title));
    for (const {id, product, qty, amount} of entries) {
      const row = document.createElement('div');
      row.className = 'review-row';
      const controls = document.createElement('div');
      controls.className = 'stepper';
      for (const [label, delta, action] of [['−', -1, 'Restar'], ['+', 1, 'Agregar']]) {
        const button = element('button', label);
        button.dataset.control = [index, id, action].join('-');
        button.dataset.step = delta;
        button.setAttribute('aria-label', action + ': ' + product.label + ', ' + title);
        button.onclick = () => changeQuantity(id, delta, index);
        controls.append(button);
        if (delta < 0) controls.append(element('span', qty));
      }
      row.append(element('strong', product.label), element('b', price(amount)));
      row.append(controls);
      lines.append(row);
    }
    if (index !== null) lines.append(noteField(index));
  }
  if (previous) (lines.querySelector('[data-control="' + previous + '"]') || lines.querySelector('button') || byId('close')).focus();
  byId('summary-total').textContent = price(subtotal);
  byId('clear').hidden = !groups.length;
  byId('customer').hidden = !groups.length;
  if (!groups.length) byId('finished-box').hidden = true;
  updateHours();
}
const schedule = byId('schedule').dataset;
const localClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: schedule.zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
const clockText = time => new Intl.DateTimeFormat('es-MX', {
  hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC'
}).format(new Date('2000-01-01T' + time + ':00Z'));
function hoursAt(date) {
  const now = localClock.format(date);
  const open = now >= schedule.start && now < schedule.end;
  const next = (now < schedule.start ? 'hoy' : 'mañana') + ' a las ' + clockText(schedule.start);
  return { open, next };
}
function updateHours() {
  const {open, next} = hoursAt(new Date());
  const status = byId('hours-status');
  status.hidden = false;
  status.textContent = open ? 'Abierto hasta las ' + clockText(schedule.end) : 'Cerrado. Abre ' + next;
  status.className = open ? 'is-open' : 'is-closed';
  const blocked = !open && schedule.afterHours !== 'true';
  byId('closed-warning').hidden = open;
  byId('closed-warning').textContent = 'Cerrado ahora. ' + (blocked ? 'Puedes pedir ' : 'Tu pedido se atenderá ') + next.replace(/\.$/, '') + '.';
  byId('checkout').disabled = blocked;
  return !blocked;
}

const modes = byId('customer').elements.mode;
function updateMode() {
  const delivery = modes.value === 'delivery';
  byId('address').required = delivery;
  byId('delivery-fields').hidden = byId('delivery-cost').hidden = !delivery;
}
for (const option of modes) option.onchange = updateMode;
byId('customer').onsubmit = event => {
  event.preventDefault();
  const {groups, tacos} = summarize();
  if (!groups.length || !updateHours()) return;
  const value = id => byId(id).value.trim();
  const delivery = modes.value === 'delivery';
  for (const id of delivery ? ['customer-name','address'] : ['customer-name']) {
    if (!value(id)) {
      const field = byId(id);
      field.setCustomValidity('Escribe ' + (id === 'address' ? 'la dirección de entrega.' : 'tu nombre.'));
      field.reportValidity();
      field.setCustomValidity('');
      return;
    }
  }
  const message = ['Hola, me gustaría realizar el siguiente pedido:', ''];
  for (const group of groups) {
    message.push('*' + group.title + '*');
    for (const {qty, product} of group.lines) {
      const label = product.taco ? product.label.replace(/^Taco\b/i, qty === 1 ? 'taco' : 'tacos') : product.label;
      message.push('- ' + qty + ' ' + label);
    }
    const note = group.index === null ? '' : state.notes[group.index].trim();
    if (note) message.push('*Nota:* ' + note);
    message.push('');
  }
  // El mensaje no lleva importes: el cliente podría editarlos. La taquería confirma el total.
  message.push('*Total de tacos:* ' + tacos);
  if (delivery) message.push('*COSTO DE ENVÍO NO INCLUIDO*');
  message.push('', '*Nombre:* ' + value('customer-name'), '*Modalidad:* ' + byId('customer').querySelector('[name=mode]:checked').dataset.label);
  if (delivery) {
    message.push('*Dirección:* ' + value('address'));
    if (value('references')) message.push('*Referencias:* ' + value('references'));
  }
  message.push('*Método de pago:* ' + (value('payment') || 'Por confirmar'));
  window.open(byId('phone').href + '?text=' + encodeURIComponent(message.join('\n')), '_blank', 'noopener,noreferrer');
  byId('finished-box').hidden = false;
  byId('finished-box').scrollIntoView({ block: 'nearest' });
};
function clearCart() {
  if (!window.confirm('¿Vaciar todas las órdenes, bebidas y datos de este pedido?')) return;
  Object.assign(state, fresh());
  byId('customer').reset();
  byId('finished-box').hidden = true;
  updateMode();
  update();
  byId('cart').close();
}
byId('finished').onclick = byId('clear').onclick = clearCart;
byId('open').onclick = () => {
  drawSummary(summarize());
  byId('cart').showModal();
};
byId('close').onclick = () => byId('cart').close();
byId('cart').onclick = event => {
  if (event.target !== byId('cart')) return;
  const rect = event.target.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.target.close();
};
for (const group of document.querySelectorAll('.variants')) {
  const select = group.querySelector('select');
  for (const option of select.options) option.dataset.detail = option.textContent;
  select.onchange = () => {
    for (const card of group.querySelectorAll('article')) card.hidden = card.dataset.id !== select.value;
  };
  select.onchange();
}
updateMode();
updateHours();
setInterval(updateHours, 15000);
document.addEventListener('visibilitychange', updateHours);
const bar = document.querySelector('.orderbar');
refresh();

// Sticky mantiene la barra dentro del menú. Al salir, ocultarla conserva su espacio.
const cover = byId('inicio');
const outside = new Set([cover]);
const boundaries = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.intersectionRatio >= 0.95) outside.add(entry.target);
    else outside.delete(entry.target);
  }
  bar.classList.toggle('outside', outside.size > 0);
}, { threshold: 0.95 });
boundaries.observe(cover);
boundaries.observe(document.querySelector('footer'));

// Si el menú cabe completo, Visítanos puede verse mientras se sigue pidiendo.
// En ese caso el pie marca la salida, y sticky ya evita cubrir el contacto.
const visit = byId('visitanos');
const menu = byId('menu');
function syncVisitBoundary() {
  if (menu.offsetHeight > document.documentElement.clientHeight) {
    boundaries.observe(visit);
  } else {
    boundaries.unobserve(visit);
    outside.delete(visit);
    bar.classList.toggle('outside', outside.size > 0);
  }
}
new ResizeObserver(syncVisitBoundary).observe(menu);
window.addEventListener('resize', syncVisitBoundary);
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--bar-height', bar.offsetHeight + 'px');
}).observe(bar);
