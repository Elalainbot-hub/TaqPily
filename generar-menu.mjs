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
  return `<article data-id="${p.id}" data-price="${p.price}" data-category="${p.category}">
    <div><h3>${escape(p.name)}</h3><small>${escape(p.detail)}</small></div>
    <strong>$${p.price}</strong>
    <div class="stepper" hidden>
      <button aria-label="Restar: ${label}" data-step="-1">−</button>
      <span class="quantity">0</span>
      <button aria-label="Agregar: ${label}" data-step="1">+</button>
    </div>
  </article>`;
}
const sections = ['Tacos','Bebidas'].map(category => {
  const note = category === 'Tacos'
    ? 'Servicio a domicilio con costo adicional por confirmar'
    : 'Compartidas entre todas las órdenes.';
  return `<section><h2>${category}</h2><p>${note}</p><div class="products">
    ${products.filter(p => p.category === category).map(card).join('\n')}
  </div></section>`;
});
const maps = mapsLink(config.googleMaps);
const icon = '<span aria-hidden="true">📍</span>';
const contact = [
  `<a id="phone" href="https://wa.me/${config.whatsapp}">WhatsApp · ${config.whatsapp.slice(-10)}</a>`,
  maps ? `<a href="${escape(maps)}">${icon} Cómo llegar</a>` : `<button disabled>${icon} Cómo llegar</button>`
];
let html = read('index.html');
for (const [marker, contents] of [['catalogo', sections], ['contacto', contact]]) {
  const start = '<!-- ' + marker + '-inicio -->';
  const end = '<!-- ' + marker + '-fin -->';
  if (!html.includes(start) || !html.includes(end)) throw Error('Falta marcador: ' + marker);
  html = html.replace(new RegExp(start + '[\\s\\S]*?' + end), () => [start, ...contents, end].join('\n'));
}
fs.writeFileSync(new URL('index.html', import.meta.url), html);
