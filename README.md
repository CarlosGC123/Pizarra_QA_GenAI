# Pizarra Interactiva QA

Herramienta de automatizacion QA controlada por voz e IA. Escribe o habla una instruccion en lenguaje natural y el sistema la ejecuta automaticamente sobre el sitio web de prueba.

---

## Requisitos previos

- Node.js 18+
- npm 9+
- Una API Key de OpenAI (GPT-4o)

---

## Configuracion inicial

1. Crea el archivo `.env` en la raiz del proyecto:

```env
OPENAI_API_KEY=sk-...
FRONTEND_URL=http://localhost:3000
PORT=3001
```

2. Instala dependencias en cada carpeta:

```bash
cd backend   && npm install
cd ../frontend && npm install
cd ../sut    && npm install
```

---

## Levantar el sistema (3 terminales)

| Terminal | Carpeta      | Comando            | Puerto |
|----------|--------------|--------------------|--------|
| 1        | `sut/`       | `npm start`        | 4000   |
| 2        | `backend/`   | `npm run start:dev`| 3001   |
| 3        | `frontend/`  | `npm run dev`      | 3000   |

Abre `http://localhost:3000` en tu navegador.

---

## Como usarlo

1. En el campo **URL del SUT** ingresa `http://localhost:4000` y presiona **Conectar**.
2. Escribe o dicta una instruccion en lenguaje natural.
3. El sistema la interpreta, la ejecuta en el navegador y muestra el resultado.

### Ejemplos de instrucciones

| Instruccion                                    | Que hace                                      |
|------------------------------------------------|-----------------------------------------------|
| `Ve a la tienda`                               | Navega a la pagina de productos               |
| `Haz clic en el boton de login`                | Click sobre `#btn-login`                      |
| `Inicia sesion con admin y 1234`               | Rellena usuario, contrasena y envia el form   |
| `Agrega la laptop al carrito`                  | Localiza el producto y lo agrega              |
| `Verifica que el titulo diga Bienvenido`        | Asercion sobre el texto visible               |
| `Toma una captura de pantalla`                 | Devuelve screenshot del estado actual         |
| `Ve a ofertas`                                 | Navega a `#page-offers`                       |
| `Agrega la auriculares a la lista de deseos`   | Click en `#btn-wish-5`                        |

---

## Paginas del sitio de prueba (ShopDemo)

| Ancla            | Descripcion                              |
|------------------|------------------------------------------|
| `#page-home`     | Inicio                                   |
| `#page-products` | Catalogo de productos                    |
| `#page-cart`     | Carrito de compras                       |
| `#page-login`    | Login (`admin` / `1234`)                 |
| `#page-register` | Registro de usuario                      |
| `#page-dashboard`| Panel post-login                         |
| `#page-offers`   | Ofertas con precios rebajados            |
| `#page-wishlist` | Lista de deseos                          |
| `#page-contact`  | Formulario de contacto                   |
| `#page-profile`  | Perfil de usuario (requiere login)       |

---

## Reportes

Una vez terminada la sesion los reportes estan disponibles via REST:

```
GET http://localhost:3001/reports
GET http://localhost:3001/reports/:sessionId
```

---

## Documentacion tecnica

Para entender la arquitectura, los patrones de diseno y las decisiones tecnicas consulta:  
[docs/README.TECHNICAL.md](docs/README.TECHNICAL.md)