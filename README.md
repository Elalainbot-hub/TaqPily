# Taquería Pily

Sitio estático en español. Abre `index.html` en el navegador o utiliza la vista previa de VS Code. El menú también puede consultarse con JavaScript desactivado.

## Actualizar el contenido

- Edita los productos y precios en `catalogo.json`. Conserva los identificadores al ajustar precios o nombres para que los carritos guardados sigan reconociendo los productos.
- Edita el teléfono internacional y la URL exacta de Google Maps en `configuracion.json`. El valor vacío de `googleMaps` mantiene «Cómo llegar» deshabilitado. Usa un enlace HTTPS de Google Maps o maps.app.goo.gl.
- Después de editar cualquiera de esos archivos, ejecuta `node generar-menu.mjs` (Node 22) y revisa también el cambio de `index.html`. El navegador lee los datos del HTML generado. No requiere Node durante la operación.
- Edita el horario, la dirección y la historia directamente en `index.html`, fuera de los bloques generados. El logotipo y la foto ilustrativa están en `assets/`.

## Pedidos

El selector indica qué orden recibe los tacos. Cada orden admite cantidades y sabores independientes. Las bebidas pertenecen al pedido completo. Al eliminar una orden con tacos se pide confirmación; si era la última, se deja una Orden 1 vacía. Las órdenes restantes se numeran según su posición.

La barra muestra tacos y subtotal en pesos. «Ordenar» abre el resumen. Cualquier pedido con al menos un producto puede continuar en WhatsApp, incluso si contiene únicamente bebidas. El mensaje separa las órdenes de tacos y las bebidas compartidas, y omite las órdenes vacías. El subtotal incluye solo los productos. El servicio a domicilio tiene un costo adicional que la taquería confirma por WhatsApp. El cliente completa su nombre, dirección y referencia directamente en el mensaje.

El carrito se guarda en localStorage. Al encontrar el formato anterior, se recuperan los tacos en la primera orden y las bebidas en el pedido general. La copia antigua se conserva bajo su clave original. Si el catálogo ya no incluye una partida, se avisa al recuperar el carrito.

## Ramas propuestas

`feat/pagina-taqueria` conserva la primera versión. Los cambios del carrito se preparan en `feat/ordenes-independientes`. Tras la aceptación del responsable, se podrá establecer `main` como rama estable y partir de ella para futuras ramas de funcionalidad.
