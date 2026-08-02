# Cómo cargar LabAdmin en Lovable

Esta carpeta es un proyecto **Vite + React + TypeScript + Tailwind**, el stack que usa Lovable.

## Opción A — GitHub (recomendada)

1. Subí esta carpeta a un repositorio de GitHub:
   ```bash
   cd C:\Proyectos\labadmin-lovable
   git init
   git add .
   git commit -m "LabAdmin para Lovable"
   # Creá el repo en GitHub y:
   git remote add origin https://github.com/TU_USUARIO/labadmin-lovable.git
   git branch -M main
   git push -u origin main
   ```
2. En [lovable.dev](https://lovable.dev) → **Settings / GitHub** conectá tu cuenta.
3. Creá un proyecto o usá **Git sync** e importá el repo `labadmin-lovable`.
4. Cuando aparezca el preview, la app ya corre.

## Opción B — Prompt en un proyecto nuevo de Lovable

1. Creá un proyecto vacío en Lovable.
2. Pegá este prompt (y opcionalmente subí el zip del repo):

```
Quiero una app de laboratorio dental llamada LabAdmin con:
- Registro y login
- Dashboard
- CRUD de trabajos, doctores y tipos de trabajo (tipos y doctores los cargo yo, sin precarga)
- Exportar Excel
- Notificaciones in-app y del navegador
- UI moderna en español, teal/slate
Usá Vite + React + React Router + Tailwind + localStorage para empezar.
```

3. Si ya tenés el código en GitHub, pedile:
```
Sincronizá / importá el código del repo labadmin-lovable y dejalo corriendo.
```

## Opción C — ZIP / Code mode

1. Comprimí la carpeta `labadmin-lovable` (sin `node_modules`).
2. En Lovable abrí **Code** / importá archivos, o pedile al chat que reconstruya a partir del zip si tu plan lo permite.
3. O mejor: usá GitHub (opción A).

## Qué trae la app

| Función | Detalle |
|---------|---------|
| `/register` | Crear cuenta |
| `/login` | Iniciar sesión |
| Dashboard | Resumen del lab |
| Trabajos | Alta, estados, filtros |
| Doctores | Agregar / editar / desactivar |
| Tipos de trabajo | Catálogo manual (vacío al inicio) |
| Excel | Export en cada sección |
| Notificaciones | In-app + permiso del navegador |

## Datos

Por defecto guarda todo en **localStorage** del navegador (funciona al toque en el preview de Lovable, sin configurar backend).

**Aislamiento por cuenta:** doctores, tipos de trabajo y trabajos tienen `userId`. Al cambiar de cuenta solo ves tus datos (no se mezclan con otra cuenta del mismo navegador).

**Google Sign-In:** botón en login/registro. Configurá en `.env`:

- Supabase Auth con proveedor Google (`VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`), o
- `VITE_GOOGLE_CLIENT_ID` (Google Cloud OAuth web client)

Si querés base en la nube (sync entre dispositivos):

1. En Lovable activá **Cloud / Supabase**.
2. Corré el SQL de `supabase/migrations/001_labadmin.sql`.
3. Pedile a Lovable:
   ```
   Migrá el storage local a Supabase Auth + las tablas del SQL de supabase/migrations.
   ```

## Local

```bash
cd C:\Proyectos\labadmin-lovable
npm install
npm run dev
```

Abre http://localhost:8080

## Publish en Lovable

Cuando el preview esté bien:

1. Botón **Publish** en Lovable  
2. Opcional: dominio propio  

Listo: registro → tipos → doctores → trabajos → Excel y notificaciones.
