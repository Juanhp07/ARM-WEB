---
name: bitszone-ui
description: Estilo visual del player de Bitszone (cristal difuminado, docks, menus contextuales, dialogos, toasts, pestañas liquidas, microinteracciones). Usar cuando el usuario pida "estilo Bitszone", "como en Bitszone", "usa la skill bitszone", o quiera un dock, menu contextual, blur o componente igual al de Bitszone, en cualquier proyecto.
---
# Bitszone Player — Design System

Guía para replicar la interfaz del player en otros proyectos. Arriba están las reglas y recetas; abajo (Apéndice), el código real.

**Stack:** React 19 · Tailwind 3 · framer-motion · lucide-react. Fuentes: Inter (UI), Sora (títulos), JetBrains Mono.

## 1. Principios

1. Fondo casi negro y el color lo pone la portada que suena, no la interfaz.
2. Todo lo flotante es cristal: desenfoque + sombra grande y suave. Menús y docks sin contorno duro.
3. Formas redondas: píldoras (`rounded-full`) para acciones, `rounded-3xl` para menús y diálogos, `rounded-2xl` para portadas.
4. El movimiento responde al dedo: se hunde al presionar y vuelve con un pequeño rebote.
5. En táctil no hay hover: nada se expande ni depende de pasar el ratón.

## 2. Tokens

| Uso | Valor |
|---|---|
| Fondo | `#08080C` (`canvas`) / `#0a0a0f` |
| Superficies | `#0E0F17`, `#161726` |
| Marca | `#55108d`, `#2d1491`, acento `#a855f7`, claro `#d8b4fe` |
| Texto | `white` · `white/75` · `white/55` · `white/40` |
| Peligro | `text-red-300`, `bg-red-500/15`, confirmación `bg-red-600` |
| Foco | `focus-visible:ring-2 focus-visible:ring-purple-400` |
| Toque mínimo | 44 px (`w-11 h-11`) |
| Capas | diálogos `z-300` · menús `z-9999` |

## 3. Recetas de cristal

| Receta | Para qué | Cómo |
|---|---|---|
| **Menú / dock oscuro** | menú contextual, barra de selección | `background: rgba(0,0,0,.4–.45)`, `backdrop-filter: blur(28px) saturate(1.15)`, `box-shadow: 0 24px 60px -12px rgba(0,0,0,.55)`, sin borde |
| **Tarjeta de diálogo** | modales | `cardStyle` (blur 24 px, borde lila 18 %, brillo interior) sobre un velo `bg-black/60 backdrop-blur-xl` |
| **Teñido por portada, suave** | pestañas, botón de play | `coverGlass` + `<CoverGlassFill>` |
| **Teñido por portada, dock** | corazón · descargar · ⋯ | `bg-black/20 backdrop-blur-2xl backdrop-saturate-[1.8] border-white/30` + portada `blur-xl saturate-[2.2] brightness-[0.85] opacity-80` (ver `AlbumView`) |
| **Vidrio ahumado** | píldoras oscuras con color del álbum | `<SmokedGlass>` |
| **Botón circular** | atrás, minimizar | `bg-white/10 border-white/20 backdrop-blur-2xl` (`BackButton`) |
| **Refracción líquida** | notificaciones | `GlassSurface` |

Contenedor de un cristal teñido: `relative isolate overflow-hidden`, el relleno primero y el contenido con `relative z-10`.

Trampa conocida: un `filter` en el mismo elemento que `backdrop-filter` apaga el desenfoque.

## 4. Movimiento

| Momento | Valor |
|---|---|
| Rebote (iconos, botones) | `cubic-bezier(0.34, 1.56, 0.64, 1)`, 200–380 ms |
| Salida suave | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Paneles y sidebar | `cubic-bezier(0.32, 0.72, 0, 1)`, 300–700 ms |
| Menú contextual | spring 460 / 36 / 0.7; ítems escalonados 22 ms |
| Diálogo | spring 320 / 28; entra con `scale .94, y 12` |
| Dock de selección | spring 380 / 30 |
| Pestañas deslizantes | spring 420 / 32 / 0.7 |
| Toast | spring 230 / 17 / 0.8; cae como una gota |

Microinteracciones:
- **Presionar:** `installPressFx()` una vez en la app; hunde cualquier clicable según su tamaño. Se excluye con `data-no-pressfx`.
- **Cambiar de icono** (play/pausa): `PopSwap`.
- **Corazón:** clase `pop-in`.
- **Sonando:** `EqBars` (`eq-bar-*`) y fila `aurora-fill` con `--album-tint`.
- **Vinilo:** `animate-spin` de 12 s en el botón y 6 s en el disco; se detiene con `animationPlayState`.
- **Título largo:** `marquee-slide` dentro de `marquee-hover-scope`.
- **Modo edición:** `jiggle`.
- Respeta siempre `prefers-reduced-motion`.

## 5. Comportamiento que hay que conservar

- Menús: se cierran con Escape, clic fuera, scroll y resize; se voltean si no caben.
- Diálogos: portal a `body`, Escape y clic en el velo. Reinicia el formulario solo al abrir (dependencia `[open]`), nunca por `onClose`.
- Toasts: máximo 3, 4,5 s; el repetido suma `×2`. Se lanzan con `window.dispatchEvent(new CustomEvent('show-toast', { detail: 'Texto' }))`.
- Acciones destructivas: confirmar (`ConfirmDialog`) o mantener pulsado (`HoldButton`).

## 6. Cómo aplicarlo en un proyecto

1. Mira el stack del proyecto. Con React + Tailwind, copia de `code/` (junto a este archivo) solo los componentes pedidos y sus imports locales; ajusta las rutas.
2. Instala lo que importen (`framer-motion`, `lucide-react`). Pide permiso antes de instalar.
3. Colores y fuentes: `code/tailwind.config.mjs`. Animaciones CSS: `code/animations.css`.
4. Sin React o sin Tailwind: reproduce las recetas de la sección 3 y los tiempos de la sección 4 con la tecnología del proyecto.
5. Los componentes que dependen del player (`TrackMenu`, `CreatePlaylistDialog`, `MobileTabBar`) sirven como ejemplo: quita sus contextos y datos de música.
6. El dock de la portada está en `code/SongDock.example.tsx`.