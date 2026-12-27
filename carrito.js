'use strict';

const byId = id => document.getElementById(id);
const products = new Map();
const money = value => '$' + value.toLocaleString('es-MX') + ' MXN';
const storageKey = 'taqueria-pily.carrito.v2';
const oldKey = 'taqueria-pily.carrito.v1';
const fresh = () => ({ orders: [{}], active: 0, drinks: {} });

for (const card of document.querySelectorAll('article[data-id]')) {
  const name = card.querySelector('h3').textContent;
  const detail = card.querySelector('small').textContent;
  const id = card.dataset.id;
  products.set(id, {
    label: detail.includes('litro') ? name + ' · ' + detail : name,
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
function changeQuantity(id, delta) {
  const product = products.get(id);
  const items = product.taco ? state.orders[state.active] : state.drinks;
  const qty = (items[id] || 0) + delta;
  if (qty < 0 || !Number.isSafeInteger(qty * product.price)) return;
  if (qty) items[id] = qty;
  else delete items[id];
  update();
  byId('status').textContent = product.label + ': ' + qty;
}

// Los índices identifican las órdenes por su posición en el pedido.
function selectOrders() {
  const select = byId('active-order');
  select.replaceChildren(...state.orders.map((_, i) => new Option('Orden ' + (i + 1), i)));
  select.value = state.active;
}
byId('active-order').onchange = event => {
  state.active = Number(event.target.value);
  update();
};
byId('create').onclick = () => {
  state.orders.push({});
  state.active = state.orders.length - 1;
  selectOrders();
  update();
  byId('active-order').focus();
};
byId('remove').onclick = () => {
  if (Object.keys(state.orders[state.active]).length &&
      !window.confirm('¿Eliminar la Orden ' + (state.active + 1) + ' y sus tacos?')) return;
  state.orders.splice(state.active, 1);
  if (!state.orders.length) state.orders.push({});
  state.active = Math.min(state.active, state.orders.length - 1);
  selectOrders();
  update();
  byId('active-order').focus();
};

function summarize() {
  let tacos = 0;
  let subtotal = 0;
  const groups = [];
  function group(title, items) {
    const lines = [];
    for (const [id, qty] of Object.entries(items)) {
      const product = products.get(id);
      subtotal += qty * product.price;
      let label = product.label;
      if (product.taco) {
        tacos += qty;
        label = label.replace(/^Taco\b/i, qty === 1 ? 'taco' : 'tacos');
      }
      lines.push(qty + ' ' + label);
    }
    if (lines.length) groups.push({ title, lines });
  }
  state.orders.forEach((order, i) => group('Orden ' + (i + 1), order));
  group('Bebidas', state.drinks);
  return { tacos, subtotal, groups };
}
function refresh() {
  for (const [id, product] of products) {
    const items = product.taco ? state.orders[state.active] : state.drinks;
    const qty = items[id] || 0;
    product.quantity.textContent = qty;
    product.minus.disabled = qty === 0;
  }
  const { tacos, subtotal } = summarize();
  byId('count').textContent = tacos + (tacos === 1 ? ' taco' : ' tacos');
  byId('subtotal').textContent = money(subtotal);
}
function update() {
  save();
  refresh();
}
byId('open').onclick = () => {
  const { tacos, subtotal, groups } = summarize();
  const lines = byId('lines');
  lines.replaceChildren();
  if (!groups.length) lines.textContent = 'Tu pedido está vacío.';
  const message = ['Hola, me gustaría realizar el siguiente pedido:', ''];
  for (const group of groups) {
    const heading = document.createElement('h3');
    heading.textContent = group.title;
    const list = document.createElement('ul');
    message.push('*' + group.title + '*');
    for (const line of group.lines) {
      const entry = document.createElement('li');
      entry.textContent = line;
      list.append(entry);
      message.push('- ' + line);
    }
    lines.append(heading, list);
    message.push('');
  }
  const totalTacos = 'Total de tacos:';
  const subtotalLabel = 'Subtotal de productos:';
  byId('summary-total').textContent = totalTacos + ' ' + tacos + '\n' + subtotalLabel + ' ' + money(subtotal);
  const checkout = byId('checkout');
  checkout.setAttribute('aria-disabled', String(groups.length === 0));
  if (groups.length === 0) {
    checkout.removeAttribute('href');
  } else {
    message.push(
      '*' + totalTacos + '* ' + tacos,
      '*' + subtotalLabel + '* ' + money(subtotal),
      '*Costo de envío no incluido*', '',
      '*Pedido a nombre de:*', '',
      '*Enviar a:*', '',
      '*Alguna referencia adicional para localizar el domicilio:*', ''
    );
    checkout.href = byId('phone').href + '?text=' + encodeURIComponent(message.join('\n'));
  }
  byId('cart').showModal();
};
byId('close').onclick = () => byId('cart').close();
selectOrders();
refresh();
byId('editor').hidden = false;
const bar = document.querySelector('.orderbar');
bar.hidden = false;
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--bar-height', bar.offsetHeight + 'px');
}).observe(bar);
