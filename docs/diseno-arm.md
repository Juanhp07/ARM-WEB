# ARM: diseño de la primera versión

## Índice
1. [Análisis](#1-análisis)
2. [Enfoques](#2-enfoques)
3. [Tecnología y librerías](#3-tecnología-y-librerías)
4. [Estructura](#4-estructura)
5. [Datos](#5-datos)
6. [Lógica](#6-lógica)
7. [Seguridad](#7-seguridad)
8. [Orden de construcción](#8-orden-de-construcción)

## 1. Análisis

**Objetivo:** un ARM para vender a negocios que venden en línea (Instagram, TikTok, WhatsApp). La vendedora escribe la venta en un grupo, el bot la registra, la líder la valida y se calcula la comisión.

**Entra en la primera versión:** Telegram, chat simulado, ventas, validación, comisiones, gastos, tablero, varios negocios separados.

**No entra:** WhatsApp, Instagram, TikTok, Jarvis, cobro de suscripciones, inventario, audios y fotos.

**Restricción:** construir y probar sin pagar. Solo datos de prueba mientras se use Gemini y Vercel gratis.

## 2. Enfoques

| Enfoque | A favor | En contra |
|---|---|---|
| **Next.js + Supabase + Vercel** (elegido) | Un solo proyecto, gratis para probar | Vender exige plan de pago o migrar |
| Python + SQLite local | Más simple | Habría que rehacerlo para vender |
| Partir del código de Driony | Más funciones | Licencia AGPL; se pidió hacerlo desde cero |

## 3. Tecnología y librerías

| Para qué | Qué |
|---|---|
| Panel y servidor | Next.js, React, TypeScript, Tailwind CSS |
| Datos y usuarios | `@supabase/supabase-js`, `@supabase/ssr` |
| Validar datos que entran | `zod` |
| IA de respaldo | `@google/genai` (Gemini) |
| Telegram | Sin librería: llamadas directas a su API |
| Gráficas | Barras con CSS, sin librería |
| Pruebas | `node:test`, incluido en Node |

Ya están instalados Node 26, npm y Git. Las librerías las instala Claude al crear el proyecto.

**Cuentas que creas tú:** Supabase, Google AI Studio, bot en `@BotFather` y Vercel.

## 4. Estructura

```
arm/
├─ src/
│  ├─ app/
│  │  ├─ login/
│  │  ├─ (panel)/
│  │  │  ├─ por-validar/
│  │  │  ├─ ventas/
│  │  │  ├─ gastos/
│  │  │  ├─ tablero/
│  │  │  ├─ ajustes/        comisión y código para vincular el grupo
│  │  │  └─ simulador/      chat de prueba
│  │  └─ api/telegram/      recibe los mensajes
│  └─ lib/
│     ├─ canales/telegram.ts
│     ├─ ventas/parser.ts   reglas sin IA
│     ├─ ventas/ia.ts       Gemini
│     ├─ ventas/registrar.ts
│     └─ supabase/
├─ supabase/migrations/     tablas y permisos
├─ tests/parser.test.ts
└─ .env.local               claves (no se sube a Git)
```

Cada canal convierte su mensaje a `{ canal, chatId, mensajeId, autorId, autorNombre, texto }`. WhatsApp se agrega después como otro archivo en `canales/`.

## 5. Datos

| Tabla | Guarda |
|---|---|
| `negocios` | nombre, % de comisión, zona horaria |
| `miembros` | usuario, negocio, rol (dueño o líder) |
| `chats` | grupo vinculado a un negocio |
| `vendedores` | nombre e identificador en Telegram |
| `ventas` | número, ciudad, referencia, valor, medio de pago, estado, comisión, mensaje original |
| `gastos` | categoría, valor, fecha |

Todas, salvo `negocios`, llevan `negocio_id`. Los valores son pesos en números enteros.

## 6. Lógica

**Venta**
1. Llega un mensaje. Si el grupo no está vinculado, se ignora (salvo `/vincular CODIGO`).
2. Si ese mensaje ya se procesó, se ignora.
3. Las reglas leen `ciudad, referencia, valor, medio de pago`. Aceptan `50000`, `50.000`, `50 mil`, `50k`.
4. Si no lo entienden y el texto tiene un número, se pregunta a Gemini. Si no es una venta, el bot calla. Si Gemini falla, muestra un ejemplo del formato.
5. Se guarda como `por_validar` y el bot responde con el resumen y "¿Quedó bien?".
6. La vendedora puede responder "no" para anular su última venta sin validar.

**Validación**
1. La líder valida, corrige o rechaza en el panel.
2. Al validar: comisión = valor × % del negocio. Queda guardada, así un cambio de % no altera ventas pasadas.
3. El bot avisa. La comisión va por mensaje privado si la vendedora ya inició el bot; si no, el grupo solo ve "Venta #14 validada".

**Tablero:** ventas validadas por mes, gastos por categoría y ventas contra gastos.

## 7. Seguridad
- Cada negocio ve solo sus datos, con las reglas de acceso por fila (RLS) de Supabase.
- El receptor de Telegram verifica un token secreto.
- Las claves van en `.env.local` y en la configuración de Vercel, nunca en el código ni en el chat.
- Lo que devuelve Gemini se valida antes de guardarlo, y siempre lo revisa una persona.

## 8. Orden de construcción

| Paso | Resultado que puedes probar |
|---|---|
| 1 | Reglas que leen ventas, con pruebas |
| 2 | Base de datos y acceso al panel |
| 3 | Simulador y "Por validar" |
| 4 | Comisiones, gastos y tablero |
| 5 | Gemini de respaldo |
| 6 | Publicación en Vercel y grupo real de Telegram con datos de prueba |
