# LabAdmin (Lovable)

App web de laboratorio dental lista para **cargar en Lovable**.

## Stack (compatible Lovable)

- Vite
- React 18 + TypeScript
- React Router
- Tailwind CSS
- localStorage (funciona sin backend)
- SQL opcional para Supabase / Lovable Cloud
- xlsx (export Excel)
- sonner (toasts)
- lucide-react (íconos)

## Cómo cargarla en Lovable

Leé **[LOVABLE.md](./LOVABLE.md)** — ahí están los 3 métodos (GitHub, prompt, zip).

## Local

```bash
npm install
npm run dev
```

http://localhost:8080

1. **/register** — creá tu cuenta  
2. **Tipos de trabajo** — agregá los tuyos  
3. **Doctores** — cargá el listado  
4. **Trabajos** — administrá casos  
5. **Excel** y **Notificaciones**

## Estructura

```
src/
  pages/         Login, Register, Dashboard, Trabajos, Doctores, Tipos, Notificaciones
  components/    Layout, Modal, Badges...
  context/       Estado global + localStorage
  lib/           Excel, utils, constants
supabase/        Migración SQL opcional para Cloud
```
