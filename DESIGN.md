# Diseño del ARM: estilo Bitszone

Todo lo visual sigue el estilo Bitszone. La guía completa y el código de referencia están en
`.claude/skills/bitszone-ui/` (`SKILL.md` + carpeta `code/` con componentes listos para copiar).
Claude Code carga esa skill solo cuando abres el proyecto: pídele "usa la skill bitszone-ui".

## Reglas rápidas
1. Fondo casi negro. Todo lo flotante (menús, docks, diálogos) es cristal: desenfoque + sombra suave, sin contorno duro.
2. Formas redondas: `rounded-full` para acciones, `rounded-3xl` para menús y diálogos.
3. Al presionar, el elemento se hunde y vuelve con un pequeño rebote.
4. En celular no hay hover: nada depende de pasar el ratón.
5. Toque mínimo 44 px. Foco visible: `focus-visible:ring-2 focus-visible:ring-purple-400`.

## Colores
| Uso | Valor |
|---|---|
| Fondo | `#08080C` / `#0a0a0f` |
| Superficies | `#0E0F17`, `#161726` |
| Acento | `#a855f7` (claro `#d8b4fe`) |
| Texto | `white`, `white/75`, `white/55`, `white/40` |
| Peligro | `text-red-300`, `bg-red-500/15`, confirmar `bg-red-600` |

## Cómo mantenerlo
- Antes de crear un componente nuevo, busca uno parecido en `src/components/` y en `.claude/skills/bitszone-ui/code/`. Cópialo y adáptalo; no inventes otro estilo.
- Fuente Inter a propósito (excepción registrada en `.impeccable/config.json`).
- Stack: React, Tailwind 3, framer-motion, lucide-react.
