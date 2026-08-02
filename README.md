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

1. **/register** o **Continuar con Google** — creá tu cuenta  
2. **Tipos de trabajo** — agregá los tuyos  
3. **Doctores** — cargá el listado  
4. **Trabajos** — administrá casos  
5. **Excel** y **Notificaciones**

### Datos por cuenta

Doctores, tipos y trabajos se guardan **por usuario**. Si cerrás sesión y entrás con otra cuenta (mismo u otro dispositivo/navegador con localStorage), no se mezclan los datos.

### Google Sign-In

Copiá `.env.example` a `.env` y elegí una opción:

- **Supabase** (recomendado): `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`, con el proveedor Google activo y redirect URL `…/login`
- **Google Cloud GIS**: `VITE_GOOGLE_CLIENT_ID` (origen JS autorizado = tu dominio)

## Estructura

```
src/
  pages/         Login, Register, Dashboard, Trabajos, Doctores, Tipos, Notificaciones
  components/    Layout, Modal, Badges...
  context/       Estado global + localStorage
  lib/           Excel, utils, constants
supabase/        Migración SQL opcional para Cloud
```
