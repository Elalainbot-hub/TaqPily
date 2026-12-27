# Taquería Pily

Abre `index.html` en el navegador o con la vista previa de VS Code. El catálogo es estático; el carrito utiliza JavaScript.

## Mantenimiento

Edita `catalogo.json` para cambiar nombres, precios y variantes. Conserva los identificadores usados en carritos anteriores. Las presentaciones y sabores comparten grupo y selector, con un ID y precio por variante. La ficha anterior de Jarritos se conserva oculta para recuperar cantidades sin asignar un sabor por suposición.

En `configuracion.json` se mantienen el teléfono, Maps, los métodos de pago y el horario diario del establecimiento. Se usa America/Mexico_City para indicar la apertura. Fuera de horario se puede pedir para atención posterior. Efectivo está disponible en ambas modalidades y la transferencia se consulta.

Después de editar esos archivos ejecuta `node generar-menu.mjs` con Node 22. Revisa el HTML generado junto con los cambios de datos. Edita el domicilio y la historia fuera de los bloques generados.

## Pedidos

Cada persona tiene su orden de tacos. Las bebidas se comparten. El resumen permite modificar cantidades, quitar productos y vaciar el pedido previa confirmación. Cualquier pedido con al menos un producto puede continuar.

El cliente completa nombre y modalidad. En entrega a domicilio se requiere dirección y el envío queda por confirmar. Para recoger se omiten dirección, referencias y envío. Las notas son opcionales. Los datos del formulario permanecen en memoria y se incorporan al mensaje al continuar a WhatsApp. localStorage guarda únicamente el carrito y la orden activa.

Abrir WhatsApp conserva el pedido. El cliente puede volver a corregirlo o usar «Ya terminé mi pedido» y confirmar para vaciarlo.

## Imágenes

La portada y el logo WebP pesan 150 672 y 14 362 bytes. Las cinco imágenes ilustrativas del menú suman 59 804 bytes y se cargan de forma diferida. El total referenciado es 224 838 bytes, frente a 1 719 687 de las dos imágenes originales. Los originales se conservan en assets. Para usar fotos propias, reemplaza los archivos identificados en el campo foto de cada taco o cambia sus rutas y regenera el HTML.
