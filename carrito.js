'use strict';
const byId = id => document.getElementById(id);
const products = new Map();
const quantities = new Map();
const key = 'taqueria-pily.carrito.v1';
const money = amount => '$' + amount.toLocaleString('es-MX');
for (const card of document.querySelectorAll('[data-id]')) {
  const id = card.dataset.id;
  const name = card.querySelector('h4').textContent;
  const detail = card.querySelector('small').textContent;
  const label = detail.includes('litro') ? name + ' · ' + detail : name;
  products.set(id, {label, price: Number(card.dataset.price), taco: card.dataset.category === 'Tacos'});
  const button = card.querySelector('button');
  button.hidden = false;
  button.onclick = () => change(id, 1);
}
try {
  for (const [id, qty] of Object.entries(JSON.parse(localStorage.getItem(key)) || {})) {
    if (products.has(id) && Number.isSafeInteger(qty) && qty > 0 && Number.isSafeInteger(qty * products.get(id).price)) quantities.set(id, qty);
  }
} catch { /* El carrito funciona en memoria si falla el almacenamiento. */ }
function change(id, delta) {
  const qty = (quantities.get(id) || 0) + delta;
  if (!Number.isSafeInteger(qty * products.get(id).price)) return;
  if (qty > 0) quantities.set(id, qty);
  else quantities.delete(id);
  try { localStorage.setItem(key, JSON.stringify(Object.fromEntries(quantities))); } catch { /* Modo sin almacenamiento. */ }
  render();
  byId('status').textContent = products.get(id).label + ': ' + qty + ' en el pedido.';
}
function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}
function render() {
  const lines = byId('lines');
  const active = document.activeElement;
  const previous = active?.dataset.control;
  lines.replaceChildren();
  let tacos = 0, total = 0, units = 0;
  const message = ['Hola, mi pedido es:'];
  for (const [id, qty] of quantities) {
    const {label, price, taco} = products.get(id);
    const amount = price * qty;
    total += amount;
    units += qty;
    if (taco) tacos += qty;
    message.push(qty + ' × ' + label);
    const row = element('div', '', 'line');
    row.append(element('strong',label,'line-name'), element('span',money(amount)));
    const actions = element('div','','actions');
    for (const [text, delta, verb] of [['−',-1,'Restar uno'],['+',1,'Agregar uno'],['Quitar',-qty,'Quitar']]) {
      const button = element('button',text);
      button.dataset.control = id + verb;
      button.setAttribute('aria-label',verb + ': ' + label);
      button.onclick = () => change(id, delta);
      actions.append(button);
      if (delta === -1 && text === '−') actions.append(element('span',String(qty)));
    }
    row.append(actions);
    lines.append(row);
  }
  if (!units) lines.append(element('p','Tu pedido está vacío.'));
  byId('count').textContent = units;
  byId('subtotal').textContent = money(total) + ' MXN';
  const missing = 10 - tacos;
  byId('minimum').textContent = missing > 0 ? (missing === 1 ? 'Falta 1 taco' : 'Faltan ' + missing + ' tacos') + ' para entrega a domicilio.' : '';
  const checkout = byId('checkout');
  checkout.setAttribute('aria-disabled',String(missing > 0));
  if (missing > 0) checkout.removeAttribute('href');
  else checkout.href = 'https://wa.me/529531226125?text=' + encodeURIComponent(message.join('\n'));
  if (previous) {
    const next = Array.from(lines.querySelectorAll('button')).find(button => button.dataset.control === previous);
    (next || lines.querySelector('button') || byId('close')).focus();
  }
}
byId('open').hidden = false;
byId('open').onclick = () => byId('cart').showModal();
byId('close').onclick = () => byId('cart').close();
render();
