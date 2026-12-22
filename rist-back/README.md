# RIST Backend — API del Asistente WhatsApp

Backend Nest.js + Prisma + MySQL para el sistema de ventas automatizadas por WhatsApp.

## Requisitos

- Node.js 18+
- MySQL 8.0+
- npm o yarn

## Instalación

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Editar .env con tus datos de MySQL y una clave JWT segura

# 3. Crear la base de datos MySQL
mysql -u root -p -e "CREATE DATABASE rist_db;"

# 4. Ejecutar migraciones
npx prisma migrate dev --name init

# 5. Cargar datos de prueba
npm run prisma:seed

# 6. Iniciar en modo desarrollo
npm run start:dev
```

## URLs

- **API:** http://localhost:3051/api
- **Swagger:** http://localhost:3051/docs
- **WebSocket:** ws://localhost:3051/assistant

## Credenciales de prueba

| Rol | Email | Contraseña |
|-----|-------|------------|
| Admin | admin@rist.ec | admin123 |
| Cliente | grucoaweb@ejemplo.com | cliente123 |

El token de la extensión se genera automáticamente y se muestra al ejecutar el seed.

## Estructura del proyecto

```
src/
├── main.ts                  # Bootstrap + Swagger
├── app.module.ts            # Módulo principal
├── prisma/                  # Servicio Prisma (global)
├── auth/                    # Login, JWT, guards
├── common/                  # Decoradores y guards compartidos
├── tenants/                 # CRUD de clientes del servicio
├── contacts/                # CRM (contactos de WhatsApp)
├── products/                # Productos y modelos con precios
├── packages/                # Paquetes de media
├── templates/               # Plantillas de mensajes por paso
├── appointments/            # Citas
├── metrics/                 # Eventos y métricas
├── sessions/                # Sesiones de WhatsApp
├── rules/                   # Reglas del asistente
├── promotions/              # Promociones temporales
├── business-hours/          # Horarios de atención
├── ai-config/               # Configuración de IAs (cadena)
└── assistant/               # WebSocket gateway
```

## API Endpoints principales

Todos bajo `/api` y requieren JWT (excepto login y validate-extension):

- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Usuario actual
- `POST /api/auth/validate-extension` — Validar token extensión
- `GET/POST/PATCH/DELETE /api/tenants` — CRUD tenants (solo admin)
- `GET/POST/PATCH/DELETE /api/contacts` — CRM
- `GET /api/contacts/stats` — Estadísticas rápidas
- `GET /api/contacts/levanta` — Contactos para levanta muertos
- `GET/POST/PATCH/DELETE /api/products` — Productos
- `GET /api/products/:slug/prices` — Texto de precios para el asistente
- `POST /api/products/:id/models` — Crear modelo de producto
- `GET/POST/PATCH/DELETE /api/templates` — Plantillas de mensajes
- `POST /api/metrics` — Registrar evento
- `GET /api/metrics/daily` — Resumen del día
- `GET /api/business-hours/is-open` — ¿Está abierto?
- `GET /api/promotions/active` — Promociones vigentes

## WebSocket (Socket.IO)

Namespace: `/assistant`

**Autenticación:**
```js
const socket = io('http://localhost:3051/assistant', {
  auth: { token: 'rist_xxx...' }
});
```

**Eventos del cliente → servidor:**
- `ping` — Mantener conexión viva
- `new-message` — Nuevo mensaje detectado
- `contact-update` — Actualizar datos de contacto

**Eventos del servidor → cliente:**
- `authenticated` — Conexión exitosa
- `send-message` — Comando para enviar mensaje
- `send-media` — Comando para enviar media

## Scripts útiles

```bash
npm run start:dev      # Desarrollo con hot-reload
npm run build          # Compilar para producción
npm run start:prod     # Iniciar en producción
npm run prisma:studio  # UI visual de la base de datos
npm run db:reset       # Resetear BD + seed
```

MAC
grucoaweb@ejemplo.com
admin@rist.ec

admin123

chrome://extensions/?id=dhdgffkkebhmkfjojejmpbldmpobfkfo