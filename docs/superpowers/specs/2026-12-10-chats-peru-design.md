# ARM Perú: bandeja de chats

## Qué y para qué
Un negocio pequeño de Perú que vende por chat ve las conversaciones con sus clientes, deja que el bot responda
con mensajes que él mismo escribe, toma el control cuando quiere, y ve ventas, gastos y tablero.
El mismo chat cierra la venta (opción A, elegida el 2026-12-10).

## Metas
- Probar el flujo con un cliente real por Telegram, o simulado en la página sin claves.
- Que el dueño cambie los mensajes del bot y los productos sin tocar código.

## No entra
WhatsApp real, webhook, IA, Supabase (datos), vendedoras y comisiones, boletas SUNAT, inventario, fotos y audios.

## Fracasa si
El bot responde mientras el chat está en modo manual, o una venta cuenta como cobrada sin que una persona la valide.

## Formas consideradas
| Forma | A favor | En contra |
|---|---|---|
| **Chats simulados en el navegador** (elegida) | Se ve ya, sin claves | Datos de una sola persona |
| Primero Supabase | Datos reales | Faltan las claves; no se ve nada nuevo |
| Primero WhatsApp | Es el canal final | Exige verificación de Meta |

## Pantallas
| Sección | Contenido |
|---|---|
| Chats (reemplaza Simulador) | Lista de clientes, conversación, interruptor Bot/Manual, campo para responder y campo "escribir como cliente" (solo demo), botón "Nuevo chat" |
| Por validar | Pedidos confirmados. La persona revisa el pago y valida o rechaza |
| Ventas, Gastos, Tablero | Igual que hoy, en soles y sin comisiones |
| Ajustes | Mensajes del bot, respuestas por palabra clave, productos (nombre y precio) |

En celular, Chats muestra la lista o la conversación, no ambas.

## Cómo responde el bot (reglas fijas)
0. El primer mensaje de un cliente recibe la bienvenida personalizada.
1. En modo manual no responde.
- Pasa a "Esperando asesor" si el cliente escribe "asesor" o "persona", o si el bot no entiende dos veces seguidas.
  El chat se marca y avisa en la página. Un interruptor "Disponible" decide el mensaje: "te atiende un asesor" o
  "te responderemos pronto". Al tomarlo, el chat queda en Manual; se puede devolver al bot.
2. Si hay un pedido en curso, sigue sus pasos: producto → ciudad → medio de pago → resumen → "sí" confirma.
3. "quiero" o "comprar" inicia un pedido y muestra los productos. "cancelar" lo descarta.
4. Si el mensaje contiene una palabra clave, envía su respuesta.
5. Si no entiende, envía el mensaje por defecto.

Al confirmar, el pedido pasa a Por validar. Al validar o rechazar, el cliente recibe un aviso en su chat.
Un pedido es de un producto, cantidad 1 (se puede ampliar después).

## Telegram (cliente de prueba)
- El usuario crea un bot en `@BotFather` y pone `TELEGRAM_BOT_TOKEN` en `.env.local`. Desde su Telegram le escribe como cliente.
- Ruta `src/app/api/telegram/route.ts`: la página consulta mensajes nuevos cada 2 s (`getUpdates`) y envía las respuestas
  (`sendMessage`). No necesita dirección pública.
- Límite: el bot solo responde con la página abierta, y la ruta es solo para uso local; antes de publicar se cambia
  por webhook con token secreto y Supabase.
- Sin token, queda el campo "escribir como cliente".

## Perú
- Dinero en céntimos (entero), mostrado como `S/ 35.50`, formato `es-PE`.
- Pagos: Yape, Plin, transferencia, contraentrega, efectivo.
- Datos de ejemplo: Lima, Arequipa, Trujillo.

## Código
- `src/lib/bot.ts`: función pura (estado del chat + mensaje → respuestas y nuevo estado). Con pruebas.
  Así WhatsApp se conecta después sin cambiar la lógica.
- `src/lib/ventas.ts`: queda la lectura de montos, adaptada a soles. Se borra la lectura del formato de grupo y la comisión.
- `src/app/page.tsx`: se separa Chats y Ajustes en componentes. Estilo según `DESIGN.md`.
- Datos en `localStorage` con clave nueva; la demo anterior se descarta.
- La migración de Supabase se ajusta cuando se conecten los datos.
- Se actualizan `CLAUDE.md` y `docs/diseno-arm.md` con el nuevo rumbo.

## Queda a criterio de quien construya
Textos exactos de ejemplo y detalles visuales.

## Pago y entrega (agregado el 2026-12-10)
| Medio | Camino | Se valida |
|---|---|---|
| Yape, Plin, Transferencia | confirma → número o cuenta + QR → captura → validar → pide ubicación | al revisar que llegó el dinero |
| Efectivo (incluye contraentrega) | confirma → pide ubicación → entrega y cobro | solo con ubicación ya recibida |

La captura y la ubicación se guardan en la venta aunque el chat esté en manual. Datos de pago, QR y mensajes se editan en Ajustes.
