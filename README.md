# 🖊️ Pizarra Interactiva QA

> **Automatización conversacional de pruebas con Inteligencia Artificial**  
> Un QA escribe instrucciones en lenguaje natural → la IA las interpreta → Playwright las ejecuta sobre el sistema real.

---

## 📋 Tabla de Contenidos

1. [¿Qué es la Pizarra Interactiva QA?](#qué-es)
2. [Arquitectura del Sistema](#arquitectura)
3. [Componentes del Proyecto](#componentes)
4. [Tecnologías Utilizadas](#tecnologías)
5. [Estructura de Carpetas](#estructura)
6. [Requisitos Previos](#requisitos)
7. [Instalación y Configuración](#instalación)
8. [Ejecución del Sistema](#ejecución)
9. [Uso de la Pizarra](#uso)
10. [Catálogo de Instrucciones](#catálogo)
11. [Sistema Sujeto a Prueba (SUT)](#sut)
12. [API y WebSocket](#api)
13. [Informes y Reportes](#reportes)
14. [Docker (despliegue completo)](#docker)
15. [Flujo de Datos](#flujo)
16. [Buenas Prácticas Implementadas](#buenas-prácticas)
17. [Solución de Problemas](#troubleshooting)

---

## ¿Qué es? <a name="qué-es"></a>

La **Pizarra Interactiva QA** es un framework de automatización de pruebas conversacional que permite a un tester interactuar con cualquier aplicación web **en tiempo real**, usando **lenguaje natural** en lugar de código.

### ¿Cómo funciona?

```
QA escribe:  "Valida que el título dice Bienvenido a ShopDemo"
    ↓
Motor IA (GPT-4o) interpreta la instrucción
    ↓
Genera acción estructurada: { type: "ASSERT_TEXT", selector: "#hero-title", expectedText: "Bienvenido a ShopDemo" }
    ↓
Playwright ejecuta la aserción sobre el navegador real
    ↓
Resultado en tiempo real: ✅ Aserción PASÓ | Texto real: "Bienvenido a ShopDemo"
    ↓
Screenshot automático del estado del SUT
```

### Casos de uso

| Escenario | Ejemplo de instrucción |
|-----------|----------------------|
| Validar texto visible | `"Verifica que el título dice Bienvenido a ShopDemo"` |
| Navegar entre páginas | `"Ve a la sección de Productos"` |
| Llenar formularios | `"Escribe admin@shopdemo.com en el campo de correo"` |
| Probar login | `"Inicia sesión con las credenciales de administrador"` |
| Validar elementos | `"Comprueba que el botón Iniciar Sesión está habilitado"` |
| Inspeccionar datos | `"Dime qué precio tiene el primer producto"` |
| Flujos completos | `"Agrega la Laptop Pro X1 al carrito y procede al pago"` |

---

## Arquitectura del Sistema <a name="arquitectura"></a>

```
┌─────────────────────────────────────────────────────────────────────┐
│                     PIZARRA INTERACTIVA QA                          │
│                                                                     │
│  ┌─────────────────┐    WebSocket    ┌──────────────────────────┐   │
│  │                 │◄───────────────►│                          │   │
│  │   FRONTEND      │                 │       BACKEND            │   │
│  │  (React + Vite) │                 │      (NestJS)            │   │
│  │                 │                 │                          │   │
│  │ • Chat QA       │                 │  ┌─────────────────┐     │   │
│  │ • SUT Viewer    │                 │  │  QA Gateway     │     │   │
│  │ • Log Panel     │                 │  │  (WebSocket)    │     │   │
│  │ • Resultados    │                 │  └────────┬────────┘     │   │
│  └─────────────────┘                 │           │              │   │
│                                      │  ┌────────▼────────┐     │   │
│                                      │  │  AI Engine      │     │   │
│                                      │  │  (GPT-4o)       │     │   │
│                                      │  └────────┬────────┘     │   │
│                                      │           │              │   │
│                                      │  ┌────────▼────────┐     │   │
│                                      │  │  Playwright     │     │   │
│                                      │  │  Runner         │     │   │
│                                      │  └────────┬────────┘     │   │
│                                      └───────────┼──────────────┘   │
│                                                  │ HTTP/Browser      │
│  ┌──────────────────────────────────┐            │                  │
│  │         SUT (ShopDemo)           │◄───────────┘                  │
│  │  Tienda Online Demo              │                               │
│  │  - Express.js + HTML/JS          │                               │
│  │  - Productos, Login, Carrito     │                               │
│  └──────────────────────────────────┘                               │
└─────────────────────────────────────────────────────────────────────┘
```

### Diagrama de Secuencia

```
QA (Usuario)     Frontend       Backend/Gateway    AI Engine      Playwright      SUT
     │               │                │                │               │            │
     │─instrucción──►│                │                │               │            │
     │               │──emit(instruct)►│                │               │            │
     │               │◄──RECEIVED─────│                │               │            │
     │               │                │─parseInstruct─►│               │            │
     │               │                │◄──ParsedAction─│               │            │
     │               │◄──ACTION_PARSED│                │               │            │
     │               │                │─executeAction──────────────────►│            │
     │               │                │                │               │─Playwright─►│
     │               │                │                │               │◄──result───│
     │               │◄──ACTION_RESULT│                │               │            │
     │               │◄──SCREENSHOT───│                │               │            │
     │◄──resultado───│                │                │               │            │
```

---

## Componentes del Proyecto <a name="componentes"></a>

### 1. 🎨 Frontend — Pizarra Interactiva
Interfaz React con comunicación WebSocket en tiempo real.

| Componente | Descripción |
|------------|-------------|
| `PizarraBoard` | Layout principal (2 paneles: Chat + SUT Viewer) |
| `ChatMessage` | Burbujas de chat con Markdown, badges de estado, tiempos de ejecución |
| `InstructionInput` | Textarea con autocompletado inteligente y sugerencias |
| `SutViewer` | Panel que muestra screenshots del SUT en tiempo real |
| `LogPanel` | Consola técnica con los logs del WebSocket |
| `useQaSocket` | Hook que gestiona toda la comunicación Socket.IO |
| `pizarraStore` | Estado global con Zustand |

### 2. ⚙️ Backend — API NestJS
Servidor que orquesta la IA y Playwright.

| Módulo | Descripción |
|--------|-------------|
| `QaGateway` | WebSocket Gateway — punto de entrada de instrucciones |
| `AiEngineService` | Llama a GPT-4o y devuelve `ParsedAction` estructurado |
| `PlaywrightRunnerService` | Ejecuta las acciones sobre el browser real |
| `SessionsService` | Gestiona el ciclo de vida de las sesiones de prueba |
| `ReportsService` | Genera reportes con resumen IA de cada sesión |

### 3. 🛒 SUT — ShopDemo (Sistema Sujeto a Prueba)
Tienda online funcional diseñada para ser probada con la Pizarra.

| Sección | URL | Descripción |
|---------|-----|-------------|
| Inicio | `/` | Hero, estadísticas, productos destacados |
| Productos | `/#products` | Catálogo con filtros y búsqueda |
| Carrito | `/#cart` | Gestión de ítems, totales |
| Login | `/#login` | Formulario autenticado con validaciones |
| Registro | `/#register` | Formulario con validaciones complejas |
| Dashboard | `/#dashboard` | Historial de pedidos, estadísticas de usuario |

---

## Tecnologías Utilizadas <a name="tecnologías"></a>

| Capa | Tecnología | Versión | Propósito |
|------|-----------|---------|-----------|
| **Frontend** | React | 18.x | UI interactiva |
| **Frontend** | Vite | 5.x | Build tool |
| **Frontend** | TypeScript | 5.x | Tipado estático |
| **Frontend** | Socket.IO Client | 4.x | WebSocket en tiempo real |
| **Frontend** | Zustand | 4.x | Estado global |
| **Frontend** | React Markdown | 9.x | Renderizado Markdown en chat |
| **Backend** | NestJS | 10.x | Framework backend modular |
| **Backend** | Socket.IO | 4.x | WebSocket server |
| **Backend** | OpenAI SDK | 4.x | Integración GPT-4o |
| **Backend** | Playwright | 1.x | Automatización del browser |
| **SUT** | Express.js | 4.x | Servidor HTTP |
| **SUT** | HTML/CSS/JS | Vanilla | SPA sin dependencias |
| **Infra** | Docker Compose | 3.9 | Orquestación de servicios |

---

## Estructura de Carpetas <a name="estructura"></a>

```
PizarraInteractivaQA/
│
├── 📄 README.md                    ← Este manual
├── 📄 .env.example                 ← Variables de entorno (plantilla)
├── 📄 .gitignore
├── 📄 docker-compose.yml           ← Orquestación Docker
├── 📄 package.json                 ← Scripts raíz (monorepo)
│
├── 🎨 frontend/                    ← Pizarra Interactiva (React)
│   ├── src/
│   │   ├── components/
│   │   │   ├── PizarraBoard.tsx    ← Layout principal
│   │   │   ├── ChatMessage.tsx     ← Burbujas de chat
│   │   │   ├── InstructionInput.tsx← Input con sugerencias
│   │   │   ├── SutViewer.tsx       ← Visor de screenshots
│   │   │   └── LogPanel.tsx        ← Consola de logs
│   │   ├── hooks/
│   │   │   └── useQaSocket.ts      ← Hook WebSocket
│   │   ├── store/
│   │   │   └── pizarraStore.ts     ← Estado global Zustand
│   │   ├── types/
│   │   │   └── index.ts            ← Tipos TypeScript compartidos
│   │   └── main.tsx                ← Entry point
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── Dockerfile
│   └── nginx.conf
│
├── ⚙️ backend/                     ← API NestJS
│   ├── src/
│   │   ├── ai-engine/
│   │   │   ├── ai-engine.module.ts
│   │   │   └── ai-engine.service.ts← GPT-4o integration
│   │   ├── gateway/
│   │   │   ├── gateway.module.ts
│   │   │   └── qa.gateway.ts       ← WebSocket Gateway
│   │   ├── playwright-runner/
│   │   │   ├── playwright-runner.module.ts
│   │   │   └── playwright-runner.service.ts ← Ejecutor Playwright
│   │   ├── sessions/
│   │   │   ├── sessions.module.ts
│   │   │   └── sessions.service.ts ← Gestión de sesiones
│   │   ├── reports/
│   │   │   ├── reports.module.ts
│   │   │   ├── reports.service.ts  ← Generación de reportes
│   │   │   └── reports.controller.ts
│   │   ├── shared/
│   │   │   └── types.ts            ← Tipos compartidos backend
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── Dockerfile
│
└── 🛒 sut/                         ← Sistema Sujeto a Prueba
    ├── src/
    │   └── server.js               ← Express server + API REST mock
    ├── public/
    │   └── index.html              ← ShopDemo SPA completa
    ├── package.json
    └── Dockerfile
```

---

## Requisitos Previos <a name="requisitos"></a>

| Herramienta | Versión mínima | Verificar con |
|-------------|---------------|--------------|
| Node.js | 20.x | `node --version` |
| npm | 9.x | `npm --version` |
| Git | 2.x | `git --version` |
| Docker Desktop | 4.x | `docker --version` (solo para Docker) |
| OpenAI API Key | — | [platform.openai.com](https://platform.openai.com/api-keys) |

> **Nota:** Necesitas una **OpenAI API Key** con acceso a `gpt-4o` para que el motor de IA funcione. El modelo interpreta las instrucciones en lenguaje natural.

---

## Instalación y Configuración <a name="instalación"></a>

### Paso 1 — Clonar el repositorio

```bash
git clone https://github.com/CarlosGC123/PizarraInteractivaQA.git
cd PizarraInteractivaQA
```

### Paso 2 — Configurar variables de entorno

```bash
# Copia la plantilla
cp .env.example .env
```

Abre `.env` y configura al menos:

```env
# Tu clave de OpenAI (REQUERIDO)
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Puertos (valores por defecto funcionan para desarrollo local)
PORT=3001
SUT_PORT=4000
FRONTEND_URL=http://localhost:3000
SUT_URL=http://localhost:4000
VITE_BACKEND_URL=http://localhost:3001
```

### Paso 3 — Instalar dependencias

```bash
# Instala todas las dependencias de los 3 proyectos
npm run install:all
```

Equivale a:
```bash
npm install --prefix backend
npm install --prefix frontend
npm install --prefix sut
```

### Paso 4 — Instalar Playwright y Chromium

```bash
npm run install:playwright
```

> Este comando descarga el navegador Chromium que usará Playwright para automatizar el SUT. Puede tardar unos minutos según la conexión.

---

## Ejecución del Sistema <a name="ejecución"></a>

Necesitas **3 terminales** abiertas simultáneamente (o usa las tareas de VS Code):

### Terminal 1 — SUT (Puerto 4000)
```bash
npm run dev:sut
# → 🛒 ShopDemo SUT corriendo en: http://localhost:4000
```

### Terminal 2 — Backend (Puerto 3001)
```bash
npm run dev:backend
# → 🚀 Pizarra QA Backend corriendo en: http://localhost:3001
# → 🔌 WebSocket Gateway activo en: ws://localhost:3001
```

### Terminal 3 — Frontend (Puerto 3000)
```bash
npm run dev:frontend
# → VITE ready in xxx ms
# → http://localhost:3000/
```

### Verificar que todo está activo

| Servicio | URL | Estado esperado |
|---------|-----|-----------------|
| Pizarra Interactiva | http://localhost:3000 | Interfaz con chat |
| Backend API | http://localhost:3001 | NestJS activo |
| SUT ShopDemo | http://localhost:4000 | Tienda online |
| Reportes API | http://localhost:3001/reports | Lista de sesiones |

---

## Uso de la Pizarra <a name="uso"></a>

### Interfaz Principal

```
┌─────────────────────────────────────────────────────────────┐
│  🖊️ Pizarra Interactiva QA    [URL SUT: ________] [▶ Iniciar]│
├──────────────────────────┬──────────────────────────────────┤
│  💬 Chat QA │ ⚡ Logs    │                                   │
│─────────────────────────│   🔴 🟡 🟢  ShopDemo — SUT       │
│                         │                                   │
│  🤖 Sesión iniciada...  │   ┌─────────────────────────┐    │
│                         │   │                         │    │
│  👤 Valida que el título│   │   [Screenshot del SUT]  │    │
│     dice "Bienvenido"   │   │                         │    │
│                         │   │                         │    │
│  ✅ Aserción PASÓ       │   └─────────────────────────┘    │
│     Texto: "Bienvenido" │                                   │
│                         │              [🔄 Capturar]        │
├──────────────────────────┴──────────────────────────────────┤
│  ✏️ Escribe tu instrucción aquí...              [Enviar →]  │
└─────────────────────────────────────────────────────────────┘
```

### Pasos para iniciar una sesión

1. **Abre** http://localhost:3000
2. **Verifica** que el SUT URL muestra `http://localhost:4000`
3. **Haz clic** en `▶ Iniciar sesión`
4. Espera el mensaje `✅ Sesión iniciada. Navegando a http://localhost:4000`
5. El panel derecho mostrará el **screenshot inicial** del SUT
6. ¡Ya puedes escribir instrucciones en el campo inferior!

---

## Catálogo de Instrucciones <a name="catálogo"></a>

La IA entiende instrucciones en **español natural**. A continuación el catálogo completo por categoría:

### 🔍 Validaciones de Texto (`ASSERT_TEXT`)

```
"Valida que el título dice 'Bienvenido a ShopDemo'"
"Verifica que el texto del botón es 'Ver Productos'"
"Comprueba que el precio del primer producto muestra '$1,299.99'"
"Confirma que el mensaje de error dice 'Credenciales incorrectas'"
"Asegúrate de que el hero-title contiene la palabra 'ShopDemo'"
```

### 👁️ Validaciones de Visibilidad (`ASSERT_VISIBLE` / `ASSERT_HIDDEN`)

```
"Verifica que el formulario de login es visible"
"Comprueba que el botón de logout se está mostrando"
"Asegúrate de que el mensaje de error NO está visible"
"Confirma que la tabla de productos está en pantalla"
```

### 🖱️ Interacción — Clics (`CLICK`)

```
"Haz clic en el botón 'Ver Productos'"
"Presiona el botón 'Iniciar Sesión'"
"Clickea en el enlace de Registro"
"Haz clic en 'Agregar' del primer producto"
"Presiona el botón de cerrar sesión"
```

### ✍️ Interacción — Escritura (`FILL`)

```
"Escribe 'admin@shopdemo.com' en el campo de correo"
"Ingresa 'admin123' en el campo de contraseña"
"Rellena el campo de búsqueda con 'Laptop'"
"Escribe 'Juan Pérez' en el campo nombre"
```

### 🧭 Navegación (`NAVIGATE`)

```
"Navega a http://localhost:4000"
"Ve a la sección de productos"
"Abre la página de registro"
"Navega de vuelta a la página anterior"
```

### 📊 Validaciones Avanzadas

```
# Validar URL actual
"Verifica que la URL contiene 'localhost:4000'"

# Validar título de la pestaña
"Confirma que el título de la página es 'ShopDemo — Tienda Online'"

# Validar estado de botón
"Comprueba que el botón de pago está habilitado"
"Verifica que el campo de email está deshabilitado"

# Contar elementos
"Verifica que hay 6 productos en la lista"
"Confirma que existen 3 filas en la tabla de pedidos"

# Obtener texto
"Dime qué texto tiene el elemento con id 'hero-title'"
"Obtén el precio del primer producto"
```

### 📸 Captura y Control

```
"Toma una captura de pantalla"
"Muéstrame cómo se ve la página ahora"
"Haz scroll hacia abajo"
"Espera 3 segundos"
"Recarga la página"
```

### 🧪 Flujos de Prueba Completos

```
# Flujo de Login completo:
1. "Haz clic en Login en el menú de navegación"
2. "Escribe 'admin@shopdemo.com' en el campo de correo"
3. "Escribe 'admin123' en el campo de contraseña"
4. "Haz clic en el botón Iniciar Sesión"
5. "Verifica que el mensaje de bienvenida al Administrador es visible"
6. "Confirma que el Dashboard se muestra correctamente"

# Flujo de compra:
1. "Ve a la sección de Productos"
2. "Verifica que el primer producto es Laptop Pro X1"
3. "Haz clic en Agregar del primer producto"
4. "Verifica que el contador del carrito cambió a 1"
5. "Navega al carrito"
6. "Confirma que el total es $1,299.99"
```

---

## Sistema Sujeto a Prueba (SUT) <a name="sut"></a>

**ShopDemo** es la aplicación de prueba incluida. Es una tienda online con:

### Páginas y elementos testeables

#### 🏠 Inicio (`/`)
| Elemento | ID/Selector | Descripción |
|----------|-------------|-------------|
| Título hero | `#hero-title` | "Bienvenido a ShopDemo" |
| Subtítulo | `#hero-subtitle` | Texto descriptivo |
| Botón CTA | `button:has-text("Ver Productos")` | Navega a productos |
| Stats | `.stat-value` | Cifras de la tienda |
| Productos destacados | `#featured-products` | 3 productos |

#### 🛍️ Productos (`#products`)
| Elemento | ID/Selector | Descripción |
|----------|-------------|-------------|
| Lista | `#product-list` | Grid de 6 productos |
| Buscador | `#search-input` | Filtro en tiempo real |
| Categorías | `#category-filter` | Select de categorías |
| Ordenamiento | `#sort-filter` | Ordenar por precio/rating |
| Tarjeta producto | `.product-card` | Cada producto |
| Precio | `.product-price` | Precio formateado |

#### 🔐 Login (`#login`)
| Elemento | ID | Descripción |
|----------|-----|-------------|
| Formulario | `#login-form` | Formulario completo |
| Email | `#login-email` | Campo correo |
| Password | `#login-password` | Campo contraseña |
| Botón | `#btn-login` | Enviar formulario |
| Error | `#login-error` | Mensaje de error |
| Éxito | `#login-success` | Mensaje de éxito |

**Credenciales de prueba:**
| Usuario | Email | Contraseña | Rol |
|---------|-------|-----------|-----|
| Admin | `admin@shopdemo.com` | `admin123` | admin |
| Demo | `user@shopdemo.com` | `user123` | user |

#### 📝 Registro (`#register`)
Formulario con validaciones:
- Nombre completo (mín. 2 caracteres)
- Usuario (mín. 3 caracteres)
- Email (formato válido)
- Contraseña (mín. 6 caracteres)
- Confirmación de contraseña (debe coincidir)
- País (obligatorio)

#### 📊 Dashboard (`#dashboard`)
- Estadísticas del usuario
- Tabla de historial de pedidos (`#orders-table`)
- Badges de estado: Entregado, En camino, Procesando

---

## API y WebSocket <a name="api"></a>

### WebSocket Events (Backend → Frontend)

| Evento | Descripción | Payload |
|--------|-------------|---------|
| `session_created` | Sesión iniciada / conectado | `{ sessionId, sutUrl, message }` |
| `instruction_received` | Instrucción recibida | `{ instruction, timestamp }` |
| `action_parsed` | IA interpretó la acción | `{ parsedAction, message }` |
| `action_executing` | Playwright ejecutando | `{ message }` |
| `action_result` | Resultado de la acción | `ActionResult` |
| `screenshot` | Imagen del SUT | `{ screenshot: base64, message }` |
| `error` | Error del sistema | `{ message }` |

### WebSocket Events (Frontend → Backend)

| Evento | Descripción | Payload |
|--------|-------------|---------|
| `start_session` | Iniciar nueva sesión | `{ sutUrl }` |
| `instruction` | Enviar instrucción | `{ instruction }` |
| `screenshot` | Solicitar captura | — |

### REST API (Backend)

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/reports` | Lista todas las sesiones |
| `GET` | `/reports/:sessionId` | Reporte completo de una sesión |
| `GET` | `/reports/:sessionId?summary=false` | Reporte sin resumen IA |

### Estructura `ParsedAction`

```typescript
{
  type: "ASSERT_TEXT",           // Tipo de acción
  selector: "#hero-title",       // Selector CSS o texto
  expectedText: "Bienvenido",    // Texto esperado (aserciones)
  value: "admin@shopdemo.com",   // Valor para inputs
  url: "http://...",             // URL para navegación
  description: "Validar título"  // Descripción legible
}
```

### Tipos de Acción Disponibles

```
NAVIGATE, GO_BACK, RELOAD
CLICK, FILL, SELECT, CLEAR, PRESS_KEY
ASSERT_TEXT, ASSERT_VISIBLE, ASSERT_HIDDEN
ASSERT_ENABLED, ASSERT_DISABLED, ASSERT_VALUE
ASSERT_URL, ASSERT_TITLE, ASSERT_COUNT, ASSERT_ATTRIBUTE
SCREENSHOT, GET_TEXT
WAIT, SCROLL, HOVER
UNKNOWN
```

---

## Informes y Reportes <a name="reportes"></a>

Al finalizar una sesión de prueba, puedes obtener un reporte completo:

### Obtener reporte de una sesión

```bash
# Listar todas las sesiones
curl http://localhost:3001/reports

# Obtener reporte completo (con resumen IA)
curl http://localhost:3001/reports/{sessionId}

# Obtener reporte sin resumen IA (más rápido)
curl http://localhost:3001/reports/{sessionId}?summary=false
```

### Ejemplo de reporte

```json
{
  "sessionId": "a1b2c3d4-...",
  "createdAt": "2026-03-29T10:00:00Z",
  "sutUrl": "http://localhost:4000",
  "totalActions": 8,
  "passedAssertions": 5,
  "failedAssertions": 1,
  "successRate": 83,
  "aiSummary": "Se realizaron 8 acciones sobre el sistema ShopDemo. Se validó correctamente el título de la página, la visibilidad del formulario de login y el proceso de autenticación. La aserción sobre el precio del producto falló porque el texto real incluye el símbolo de moneda. Se recomienda ajustar el texto esperado para incluir '$'.",
  "events": [
    {
      "instruction": "Valida que el título dice Bienvenido a ShopDemo",
      "actionType": "ASSERT_TEXT",
      "success": true,
      "assertionPassed": true,
      "elementText": "Bienvenido a ShopDemo",
      "executionTimeMs": 312
    }
  ]
}
```

---

## Docker (despliegue completo) <a name="docker"></a>

Para ejecutar todo el sistema con Docker:

```bash
# 1. Asegúrate de tener .env configurado con OPENAI_API_KEY
# 2. Construir y levantar todos los servicios
npm run docker:up

# 3. Ver logs en tiempo real
npm run docker:logs

# 4. Detener todo
npm run docker:down
```

### Servicios Docker

| Servicio | Contenedor | Puerto |
|---------|-----------|--------|
| SUT | `pizarra-sut` | 4000 |
| Backend | `pizarra-backend` | 3001 |
| Frontend | `pizarra-frontend` | 3000 |

> **Nota Docker:** El backend necesita `cap_add: [SYS_ADMIN]` y `shm_size: 2gb` para que Chromium funcione en modo headless dentro del contenedor.

---

## Flujo de Datos <a name="flujo"></a>

### Ciclo de vida de una instrucción

```
1. El QA escribe: "Valida que el precio es $1,299.99"
   └─ Frontend emite: socket.emit('instruction', { instruction })

2. Backend/QaGateway recibe el evento
   └─ Emite al cliente: WsEventType.INSTRUCTION_RECEIVED

3. AiEngineService.parseInstruction() llama a GPT-4o
   └─ System prompt especializado en QA
   └─ GPT-4o responde:
      { type: "ASSERT_TEXT", selector: ".product-price", expectedText: "$1,299.99" }
   └─ Backend emite: WsEventType.ACTION_PARSED

4. PlaywrightRunnerService.executeAction() ejecuta la aserción
   └─ Localiza el elemento .product-price
   └─ Obtiene texto: "$1,299.99"
   └─ Compara con expectedText
   └─ Resultado: assertionPassed = true

5. Backend emite: WsEventType.ACTION_RESULT
   └─ { success: true, assertionPassed: true, elementText: "$1,299.99", executionTimeMs: 287 }

6. PlaywrightRunnerService toma screenshot automático
   └─ Backend emite: WsEventType.SCREENSHOT (base64 PNG)

7. Frontend muestra:
   └─ Burbuja verde: ✅ Aserción PASÓ
   └─ Screenshot actualizado en SUT Viewer
   └─ Log técnico: ✅ Resultado: Exitoso (287ms)

8. SessionsService registra el evento en el historial
```

---

## Buenas Prácticas Implementadas <a name="buenas-prácticas"></a>

### Arquitectura
- ✅ **Separación de responsabilidades** (SRP): cada servicio tiene una sola responsabilidad
- ✅ **Inversión de dependencias**: módulos NestJS con inyección de dependencias
- ✅ **Arquitectura modular**: `AiEngineModule`, `PlaywrightRunnerModule`, `SessionsModule`, `ReportsModule`
- ✅ **Tipos compartidos**: `shared/types.ts` como fuente única de verdad

### Código
- ✅ **TypeScript estricto** en frontend y backend
- ✅ **Enums** para tipos de acción (`ActionType`) y eventos WS (`WsEventType`)
- ✅ **Interfaces bien definidas**: `ParsedAction`, `ActionResult`, `QASession`, `SessionEvent`
- ✅ **Manejo de errores** en todos los niveles (try/catch + fallback `UNKNOWN`)
- ✅ **Logging** estructurado con `@nestjs/common Logger`

### Frontend
- ✅ **Custom Hook** (`useQaSocket`) para aislar la lógica de WebSocket
- ✅ **Estado global** con Zustand (no prop drilling)
- ✅ **Autocompletado** inteligente con instrucciones de ejemplo
- ✅ **Feedback visual** en tiempo real para cada estado del proceso

### Testing / QA
- ✅ **20+ tipos de aserción** soportados nativamente
- ✅ **Screenshots automáticos** en cada acción
- ✅ **Historial de sesión** persistente durante la ejecución
- ✅ **Reporte con IA** que resume y analiza los resultados
- ✅ **SUT representativo** con formularios, tablas, login, validaciones reales

### Infraestructura
- ✅ **Docker Compose** con networking entre servicios
- ✅ **Variables de entorno** en `.env` (nunca hardcoded)
- ✅ **Lifecycle hooks** de NestJS (`OnModuleInit/Destroy`) para gestión del browser

---

## Solución de Problemas <a name="troubleshooting"></a>

### ❌ Error: `Cannot connect to WebSocket`
- Verifica que el backend está corriendo en el puerto 3001
- Revisa que `VITE_BACKEND_URL=http://localhost:3001` en `.env`
- Asegúrate de que no hay firewall bloqueando el puerto

### ❌ Error: `OPENAI_API_KEY is not defined`
- Verifica que copiaste `.env.example` como `.env`
- Comprueba que tu API Key es válida en https://platform.openai.com/api-keys
- Reinicia el backend tras modificar `.env`

### ❌ Error: `Playwright browser not found`
- Ejecuta: `npm run install:playwright`
- En Linux/Docker: Asegúrate de tener las dependencias del sistema: `npx playwright install-deps`

### ❌ Error: `Element not found` en aserciones
- El selector puede no coincidir; intenta ser más específico en la instrucción
- Usa `"Obtén el texto del elemento con id 'hero-title'"` para inspeccionar el DOM
- Toma una captura antes: `"Toma una captura de pantalla"` para ver el estado actual

### ❌ La IA no interpreta bien mi instrucción
- Sé más específico con el nombre del elemento
- Incluye el texto exacto entre comillas: `"Valida que el botón dice 'Iniciar Sesión'"`
- Usa el formato `"Verifica que el elemento #btn-login está visible"` con selector explícito

### ❌ Error en Docker: `Cannot allocate memory`
- Aumenta la memoria de Docker Desktop (Settings → Resources → Memory ≥ 4GB)
- El `shm_size: 2gb` en `docker-compose.yml` es requerido por Chromium

---

## 📄 Licencia

MIT License — © 2026 PizarraInteractivaQA

---

*Construido con ❤️ para la comunidad QA — Automatización que habla tu idioma.*
