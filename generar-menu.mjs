import fs from 'node:fs';

const read = file => fs.readFileSync(new URL(file, import.meta.url), 'utf8');
const products = JSON.parse(read('catalogo.json'));
const config = JSON.parse(read('configuracion.json'));
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

if (!/^\d{8,15}$/.test(config.whatsapp)) {
  throw Error('Revisa el teléfono en configuracion.json.');
}
function mapsLink(input) {
  if (!URL.canParse(input)) return '';
  const url = new URL(input);
  if (url.protocol !== 'https:' || url.username || url.password) return '';
  const hosts = ['google.com', 'www.google.com', 'google.com.mx', 'www.google.com.mx'];
  if ((hosts.includes(url.hostname) && url.pathname.startsWith('/maps/')) ||
      (url.hostname === 'maps.app.goo.gl' && url.pathname.length > 1)) return url.href;
  return '';
}
const ids = new Set();
for (const p of products) {
  if (!/^[a-z0-9-]+$/.test(p.id) || ids.has(p.id) || !p.name || !p.detail ||
      !['Tacos','Bebidas'].includes(p.category) || !Number.isSafeInteger(p.price) || p.price <= 0) {
    throw Error('Producto inválido: ' + p.id);
  }
  ids.add(p.id);
}
// «Por pieza» y «Por unidad» se conservan para lectores de pantalla y para el carrito.
function card(p) {
  const label = escape(p.name + ' · ' + p.detail);
  const photo = p.foto ? `<img class="plate" src="${escape(p.foto)}" alt="" width="216" height="162">` : '';
  const detailClass = p.detail.startsWith('Por ') ? ' class="sr"' : '';
  return `<article${p.anterior ? ' hidden' : ''} data-id="${p.id}" data-price="${p.price}" data-category="${p.category}">
    ${photo}<div class="info"><h3>${escape(p.name)}</h3><small${detailClass}>${escape(p.detail)}</small></div>
    <strong class="price">$${p.price}</strong>
    <div class="stepper" hidden>
      <button aria-label="Restar: ${label}" data-step="-1">−</button>
      <span class="quantity">0</span>
      <button aria-label="Agregar: ${label}" data-step="1">+</button>
    </div>
  </article>`;
}
function categoryCards(category) {
  const cards = [];
  const grouped = new Set();
  for (const p of products.filter(product => product.category === category)) {
    if (!p.grupo) {
      cards.push(card(p));
      continue;
    }
    if (grouped.has(p.grupo)) continue;
    grouped.add(p.grupo);
    const variants = products.filter(product => product.grupo === p.grupo && product.category === category);
    const options = variants.map(v => `<option value="${v.id}">${escape(v.detail)}</option>`).join('');
    cards.push(`<div class="variants"><span class="name" aria-hidden="true">${escape(p.name)}</span>
      <select aria-label="${escape(p.selector)}: ${escape(p.name)}">${options}</select>
      ${variants.map(card).join('\n')}</div>`);
  }
  return cards.join('\n');
}
const sections = [
  `<section id="tacos"><div class="section-head"><h2>Tacos</h2><a href="#bebidas">Ir a bebidas</a></div>
  <div class="editor" id="editor" hidden>
    <div id="order-tabs" role="group" aria-label="Orden que estás llenando"></div>
    <button id="create-more" aria-label="Agregar otra orden">+<span> Orden</span></button>
    <button id="remove">Eliminar</button>
  </div>
  <div class="products tacos">
    ${categoryCards('Tacos')}
  </div>
  <button class="quiet" id="create" hidden>+ Otra orden, para otra persona</button></section>`,
  `<section id="bebidas"><div class="section-head"><h2>Bebidas</h2><small id="drinks-note" hidden>Para todas las órdenes</small></div>
  <div class="products drinks">
    ${categoryCards('Bebidas')}
  </div></section>`
];
const maps = mapsLink(config.googleMaps);
const schedule = config.horario;
const formatTime = time => new Intl.DateTimeFormat('es-MX', {
  hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC'
}).format(new Date('2000-01-01T' + time + ':00Z'));
const pin = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M12 2a7.5 7.5 0 0 0-7.5 7.5C4.5 15 12 22 12 22s7.5-7 7.5-12.5A7.5 7.5 0 0 0 12 2zm0 10.2a2.7 2.7 0 1 1 0-5.4 2.7 2.7 0 0 1 0 5.4z"/></svg>';
const contact = [
  `<p id="schedule" data-zone="${escape(schedule.zona)}" data-start="${schedule.apertura}" data-end="${schedule.cierre}" data-after-hours="${config.permitirFueraDeHorario}">Lunes a domingo, ${formatTime(schedule.apertura)} a ${formatTime(schedule.cierre)}</p>`,
  `<a class="button" id="phone" href="https://wa.me/${config.whatsapp}">WhatsApp ${config.whatsapp.slice(-10).replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3')}</a>`,
  maps ? `<a class="button" href="${escape(maps)}" target="_blank" rel="noopener">${pin}Abrir en Google Maps</a>` : `<button class="button" disabled>${pin}Abrir en Google Maps</button>`
];
let html = read('index.html');
for (const [marker, contents] of [['catalogo', sections], ['contacto', contact]]) {
  const start = '<!-- ' + marker + '-inicio -->';
  const end = '<!-- ' + marker + '-fin -->';
  if (!html.includes(start) || !html.includes(end)) throw Error('Falta marcador: ' + marker);
  html = html.replace(new RegExp(start + '[\\s\\S]*?' + end), () => [start, ...contents, end].join('\n'));
}
const payments = config.metodosPago.map(method => `<option>${escape(method)}</option>`).join('');
html = html.replace(/(<select id="payment">)[\s\S]*?(<\/select>)/, (_, start, end) =>
  start + '<option value="">Por confirmar</option>' + payments + end);
fs.writeFileSync(new URL('index.html', import.meta.url), html);
