# ARM: contexto del proyecto

Responde siempre en español, claro y breve. El usuario no es programador experto: explica qué haces y por qué.

## Qué es
Un ARM (*Agentic Relationship Management*) para **venderlo a negocios de Perú que venden por chat**. Se construye **desde cero**; la referencia es Driony (driony.com), pero no se usa su código por su licencia AGPL.

Flujo: el cliente escribe → el bot responde con los mensajes del negocio y toma el pedido → deriva a una persona si hace falta → la venta queda en **Por validar** → una persona revisa el pago y valida → tablero de ventas, gastos y ganancia.

## Decisiones tomadas
- **Stack:** Next.js, React, TypeScript, Tailwind 3, Supabase, framer-motion, lucide-react.
- **Canal inicial:** Telegram (el cliente le escribe a un bot). WhatsApp se agrega después usando la misma lógica de `src/lib/bot.ts`.
- **Bot:** reglas fijas, sin IA por ahora. Gemini solo como respaldo más adelante. Una persona siempre valida el pago.
- **Diseño:** estilo Bitszone (skill `bitszone-ui`): fondo casi negro, cristal, píldoras, rebotes. Fuente Inter a propósito, ya registrada como excepción en `.impeccable/config.json`.
- **Varios negocios:** todo dato lleva `negocio_id`, con RLS en Supabase.
- **Moneda:** soles, guardados en céntimos (entero). Sin vendedoras ni comisiones.
- **Publicación:** Vercel gratis solo para probar (no permite uso comercial). Para vender: Vercel Pro o Cloudflare Workers con OpenNext.

## Estado actual
Hecho: bandeja de chats con piloto automático y modo manual, puente local de Telegram (`TELEGRAM_BOT_TOKEN` en `.env.local`), por validar, ventas, gastos, tablero y ajustes. Datos en `localStorage`. Login de Supabase creado pero sin claves.

Falta, en orden: 1) datos en Supabase (ajustar la migración a chats y soles, con una tabla `clientes`: nombre, id de Telegram/WhatsApp, ubicación e historial de compras; borrar un chat no borra al cliente), 2) publicación con webhook de Telegram y token secreto, 3) Gemini de respaldo, 4) planes y cobro, 5) WhatsApp.

El diseño vigente está en `docs/superpowers/specs/2026-12-10-chats-peru-design.md` (`docs/diseno-arm.md` es el anterior).

## Reglas de trabajo
- Pregunta antes de instalar dependencias nuevas o crear cuentas.
- Nunca pidas ni escribas claves en el chat. Van en `.env.local`.
- Usa datos de prueba mientras se use Gemini o Vercel gratis.
- No hagas commits sin que se pidan. Se trabaja en la rama `dev-juan`.
- Prueba el cambio en el navegador antes de decir que funciona.
## Diseño (para todo el equipo)
Lee `DESIGN.md` antes de tocar la interfaz. La skill `bitszone-ui` viene dentro del repo en `.claude/skills/bitszone-ui/`.
