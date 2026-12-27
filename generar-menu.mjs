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
function card(p) {
  const label = escape(p.name + ' · ' + p.detail);
  const photo = p.foto ? `<img class="thumbnail" src="${escape(p.foto)}" alt="" width="72" height="54" loading="lazy">` : '';
  return `<article${p.anterior ? ' hidden' : ''} data-id="${p.id}" data-price="${p.price}" data-category="${p.category}">
    <div>${photo}<h3>${escape(p.name)}</h3><small>${escape(p.detail)}</small></div>
    <strong>$${p.price}</strong>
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
    cards.push(`<div class="variants"><label hidden>${escape(p.selector)} · ${escape(p.name)}
      <select>${options}</select></label>${variants.map(card).join('\n')}</div>`);
  }
  return cards.join('\n');
}
const sections = ['Tacos','Bebidas'].map(category => {
  const note = category === 'Tacos'
    ? 'Servicio a domicilio con costo adicional por confirmar. Fotos ilustrativas.'
    : 'Compartidas entre todas las órdenes.';
  const editor = category === 'Tacos' ? `<div class="editor" id="editor" hidden>
      <label>Editando <select id="active-order"></select></label>
      <button id="create">+ Agregar otra orden (para otra persona)</button>
      <button id="remove">Eliminar orden</button>
    </div>` : '';
  return `<section id="${category.toLowerCase()}"><h2>${category}</h2><p>${note}</p>${editor}<div class="products">
    ${categoryCards(category)}
  </div></section>`;
});
const maps = mapsLink(config.googleMaps);
const icon = '<span aria-hidden="true">📍</span>';
const schedule = config.horario;
const formatTime = time => new Intl.DateTimeFormat('es-MX', {
  hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC'
}).format(new Date('2000-01-01T' + time + ':00Z'));
const contact = [
  `<span id="schedule" data-zone="${escape(schedule.zona)}" data-start="${schedule.apertura}" data-end="${schedule.cierre}" data-after-hours="${config.permitirFueraDeHorario}">Lun–dom · ${formatTime(schedule.apertura)}–${formatTime(schedule.cierre)}</span>`,
  `<a id="phone" href="https://wa.me/${config.whatsapp}">WhatsApp · ${config.whatsapp.slice(-10).replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3')}</a>`,
  maps ? `<a href="${escape(maps)}">${icon} Cómo llegar</a>` : `<button disabled>${icon} Cómo llegar</button>`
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
