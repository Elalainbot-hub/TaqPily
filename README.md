# Taquería Pily

Abre `index.html` en el navegador o con la vista previa de VS Code. El catálogo es estático; el carrito utiliza JavaScript.

## Mantenimiento

Edita `catalogo.json` para cambiar nombres, precios y variantes. Conserva los identificadores usados en carritos anteriores. Las presentaciones y sabores comparten grupo y selector, con un ID y precio por variante. La ficha anterior de Jarritos se conserva oculta para recuperar cantidades sin asignar un sabor por suposición.

En `configuracion.json` se mantienen el teléfono, Maps, los métodos de pago y el horario diario del establecimiento. Se usa America/Mexico_City para indicar la apertura. Fuera de horario se puede pedir para atención posterior. Efectivo está disponible en ambas modalidades y la transferencia se consulta.

Después de editar esos archivos ejecuta `node generar-menu.mjs` con Node 22. Revisa el HTML generado junto con los cambios de datos. Edita el domicilio y la historia fuera de los bloques generados.

## Pedidos

Cada persona puede tener su orden de tacos. Con una sola orden no se muestran controles adicionales; «+ Otra orden, para otra persona» aparece después de agregar el primer taco y, desde la segunda, las órdenes se eligen con pestañas. Las bebidas se comparten. La barra inferior aparece con el primer producto. En el resumen se ajustan cantidades (restar hasta cero quita el producto) o se vacía el pedido previa confirmación.

El cliente elige modalidad y escribe su nombre. En entrega a domicilio se requiere dirección y el envío queda por confirmar. Para recoger se omiten dirección, referencias y envío. Cada orden de tacos admite su propia nota opcional, que sale debajo de esa orden en el mensaje. Los datos del formulario permanecen en memoria y se incorporan al mensaje al continuar a WhatsApp. localStorage guarda únicamente el carrito, las notas de cada orden y la orden activa.

La página muestra un total aproximado como referencia para el cliente. El mensaje no incluye importes, porque se puede editar antes de enviarlo: la taquería calcula el total con su lista de precios y lo confirma.

Abrir WhatsApp conserva el pedido. El cliente puede volver a corregirlo o usar «Terminé, vaciar pedido» y confirmar.

## Diseño

Los colores están al inicio de `estilos.css` y provienen del logotipo. Las tipografías Lilita One (títulos) y Nunito (texto) se sirven desde `assets/` y tienen licencia SIL Open Font License 1.1.

## Imágenes

`assets/logo.webp` se genera a partir de `logo.png`. La foto de portada solo se descarga en pantallas de 761 px o más. Las fotos del menú son ilustrativas; para usar propias, reemplaza los archivos indicados en el campo `foto` de cada taco y regenera el HTML. Conviene que sean cuadradas, de al menos 300 px y con el taco centrado, porque se muestran en círculo.
