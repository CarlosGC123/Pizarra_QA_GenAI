# ??? Pizarra Interactiva QA

Una herramienta que permite a un QA interactuar con una aplicación web usando **lenguaje natural** — sin escribir código. Tú le dices qué quieres validar, la IA lo entiende y lo ejecuta automáticamente sobre el navegador.

---

## ¿Cómo funciona?

```
Tú escribes ?  "Valida que el título dice Bienvenido a ShopDemo"
                            ?
                   La IA interpreta tu instrucción
                            ?
              Playwright la ejecuta en el navegador real
                            ?
         Resultado inmediato + captura de pantalla automática
```

---

## Requisitos

- **Node.js** v18 o superior ? https://nodejs.org
- **Cuenta OpenAI** con acceso a GPT-4o ? https://platform.openai.com/api-keys
- **Git**

---

## Instalación (3 pasos)

### Paso 1 — Clonar y entrar al proyecto

```bash
git clone https://github.com/CarlosGC123/PizarraInteractivaQA.git
cd PizarraInteractivaQA
```

### Paso 2 — Configurar la API Key de OpenAI

Crea el archivo `.env` en la raíz del proyecto:

```bash
# Windows PowerShell
Copy-Item .env.example .env
```

Abre `.env` y reemplaza el valor con tu clave de OpenAI:

```
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxx
```

### Paso 3 — Instalar dependencias

```bash
cd backend  ;  npm install
cd ../frontend  ;  npm install
cd ../sut  ;  npm install
```

---

## Ejecutar el sistema

Abre **3 terminales** y ejecuta uno en cada una:

**Terminal 1 — Tienda demo (SUT):**
```bash
cd sut
npm start
# Disponible en http://localhost:4000
```

**Terminal 2 — Backend (API + IA):**
```bash
cd backend
npm run start:dev
# Disponible en http://localhost:3001
```

**Terminal 3 — Pizarra (Interfaz):**
```bash
cd frontend
npm run dev
# Disponible en http://localhost:3000
```

Luego abre tu navegador en **http://localhost:3000** ??

---

## Cómo usar la Pizarra

1. Ingresa la URL del SUT en el campo superior (por defecto ya tiene `http://localhost:4000`)
2. Haz clic en **"? Iniciar sesión"** — el sistema abre la tienda demo automáticamente
3. Escribe tu instrucción en el cuadro inferior y presiona Enter

---

## Instrucciones de ejemplo

| Lo que quieres hacer | Instrucción de ejemplo |
|---|---|
| Validar un texto | `Valida que el título dice "Bienvenido a ShopDemo"` |
| Ir a otra sección | `Ve a la sección de Productos` |
| Hacer clic | `Haz clic en el botón "Ver Productos"` |
| Llenar un campo | `Escribe "admin@shopdemo.com" en el campo de correo` |
| Ver si algo existe | `Verifica que el botón de Iniciar Sesión está visible` |
| Leer un valor | `Dime cuál es el precio de la Laptop Pro X1` |
| Iniciar sesión | `Inicia sesión con admin@shopdemo.com y contraseña admin123` |
| Tomar captura | `Toma una captura de pantalla` |
| Validar la URL | `Verifica que la URL contiene "localhost:4000"` |
| Validar título | `Comprueba que el título de la página dice "ShopDemo"` |

---

## La tienda demo (SUT)

Es una tienda llamada **ShopDemo** creada para ser probada. Tiene:

- **Inicio** — título, estadísticas y productos destacados
- **Productos** — catálogo con búsqueda y filtros
- **Carrito** — agregar, quitar y vaciar productos
- **Login** — usuario: `admin@shopdemo.com` / contraseña: `admin123`
- **Registro** — formulario con validaciones
- **Dashboard** — historial de pedidos del usuario

---

## Ver reportes

Al terminar tu sesión puedes ver el reporte generado por la IA en:

```
http://localhost:3001/reports
http://localhost:3001/reports/{sessionId}
```

Incluye: acciones ejecutadas, aserciones exitosas/fallidas, % de éxito y un resumen redactado por la IA.

---

## Estructura del proyecto

```
PizarraInteractivaQA/
+-- frontend/     ? Interfaz de la Pizarra (React + Vite)
+-- backend/      ? Servidor API + Motor IA + Playwright (NestJS)
+-- sut/          ? Tienda demo para probar (Express + HTML)
+-- .env.example  ? Plantilla de variables de entorno
+-- docker-compose.yml
```

---

## Con Docker (opcional)

```bash
# Asegúrate de tener el .env configurado primero
docker-compose up --build
```

---

## Problemas frecuentes

**El frontend no conecta con el backend**
? Verifica que el backend esté corriendo en el puerto 3001.

**Error de scripts en PowerShell**
? Ejecuta: `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`

**La IA dice "No pude interpretar la instrucción"**
? Sé más específico. En vez de "valida el texto" escribe "valida que el elemento con el título principal dice Bienvenido".

**Playwright no encuentra el elemento**
? Verifica que el SUT esté corriendo en `http://localhost:4000` antes de iniciar sesión en la Pizarra.
