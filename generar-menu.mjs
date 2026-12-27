import fs from 'node:fs';
const read = file => fs.readFileSync(new URL(file, import.meta.url), 'utf8');
const products = JSON.parse(read('catalogo.json'));
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const ids = new Set();
for (const p of products) {
  if (!/^[a-z0-9-]+$/.test(p.id) || ids.has(p.id) || !p.name || !p.detail || !['Tacos','Bebidas'].includes(p.category) || !Number.isSafeInteger(p.price) || p.price <= 0) throw Error('Producto inválido: '+p.id);
  ids.add(p.id);
}
const sections = ['Tacos','Bebidas'].map(category => {
  const cards = products.filter(p => p.category === category).map(p =>
    `<article data-id="${p.id}" data-price="${p.price}" data-category="${category}"><div><h4>${escape(p.name)}</h4><small>${escape(p.detail)}</small></div><strong>$${p.price}</strong><button class="add" aria-label="Agregar ${escape(p.name)} · ${escape(p.detail)}" hidden>+</button></article>`);
  return `<section id="${category.toLowerCase()}"><h3>${category}</h3><div class="products">${cards.join('\n')}</div></section>`;
});
const html = read('index.html').replace(/<!-- catalogo-inicio -->[\s\S]*?<!-- catalogo-fin -->/, () => ['<!-- catalogo-inicio -->',...sections,'<!-- catalogo-fin -->'].join('\n'));
fs.writeFileSync(new URL('index.html', import.meta.url), html);
