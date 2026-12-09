# ARM: contexto del proyecto

Responde siempre en español, claro y breve. El usuario no es programador experto: explica qué haces y por qué.

## Qué es
Un ARM (*Agentic Relationship Management*) para **venderlo a negocios que venden en línea** (Instagram, TikTok, WhatsApp). Se construye **desde cero**; la referencia es Driony (driony.com), pero no se usa su código por su licencia AGPL.

Flujo del video de referencia: la vendedora escribe la venta en un grupo (`Pereira, 28, 50 mil, Nequi`) → el bot la registra y pregunta "¿Quedó bien?" → aparece en **Por validar** → la líder valida → se calcula la comisión y se avisa → el tablero muestra ventas por mes, gastos por categoría y ventas contra gastos.

## Decisiones tomadas
- **Stack:** Next.js, React, TypeScript, Tailwind 3, Supabase, framer-motion, lucide-react.
- **Canal inicial:** Telegram (API gratis, sin aprobación). WhatsApp, Instagram y TikTok se agregan después como otro módulo en `src/lib/canales/`, sin cambiar la lógica de ventas.
- **IA:** primero reglas fijas, sin IA (`src/lib/ventas.ts`). Gemini gratis solo como respaldo cuando las reglas no entienden. Con datos reales, pasar a plan de pago. Una persona siempre valida.
- **Diseño:** estilo Bitszone (skill `bitszone-ui`): fondo casi negro, cristal, píldoras, rebotes. Fuente Inter a propósito, ya registrada como excepción en `.impeccable/config.json`.
- **Varios negocios:** todo dato lleva `negocio_id`, con RLS en Supabase.
- **Moneda:** pesos colombianos, enteros. Comisión = % único por negocio, guardada al validar.
- **Publicación:** Vercel gratis solo para probar (no permite uso comercial). Para vender: Vercel Pro o Cloudflare Workers con OpenNext.
- La comisión se avisa por privado, no en el grupo.

## Estado actual
Hecho: lectura de ventas con pruebas (`npm test`) y panel con datos de ejemplo en el navegador (simulador, por validar, ventas, gastos, tablero, ajustes). Los datos están en `localStorage`.

Falta, en orden: 1) Supabase e inicio de sesión, 2) Telegram real (webhook con token secreto), 3) Gemini de respaldo, 4) publicación, 5) planes y cobro, 6) WhatsApp e Instagram.

El diseño completo está en `docs/diseno-arm.md`.

## Reglas de trabajo
- Pregunta antes de instalar dependencias nuevas o crear cuentas.
- Nunca pidas ni escribas claves en el chat. Van en `.env.local`.
- Usa datos de prueba mientras se use Gemini o Vercel gratis.
- No hagas commits sin que se pidan. El repo está en `main`, sin commits todavía; el usuario quiere trabajar con ramas.
- Prueba el cambio en el navegador antes de decir que funciona.
- Pendiente de revisar: vista de celular, rechazar ventas y agregar gastos.

## Diseño (para todo el equipo)
Lee `DESIGN.md` antes de tocar la interfaz. La skill `bitszone-ui` viene dentro del repo en `.claude/skills/bitszone-ui/`.
