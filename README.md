# Taquería Pily
Sitio estático en español. Abre index.html o usa la vista previa de VS Code. Para publicar, sirve index.html, estilos.css, carrito.js y assets en el mismo directorio.

## Actualizar el menú
Edita catalogo.json y ejecuta `node generar-menu.mjs` desde esta carpeta. Revisa los cambios de catalogo.json e index.html juntos. Conserva los identificadores de productos al cambiar nombres o precios. El HTML generado contiene el menú completo y alimenta al carrito con los mismos precios. Node solo se usa para actualizar el menú.

## Pedidos
El carrito guarda identificadores y cantidades en localStorage. Cuenta los tacos de todos los sabores para el mínimo de cinco. Al continuar se abre WhatsApp con cantidades y nombres, incluida la presentación del agua. La persona que atiende confirma la entrega y el costo definitivo.

## Imágenes
El logo se recreó a partir del mural. La imagen de portada es ilustrativa y puede sustituirse por una fotografía propia en assets/tacos.jpg.
