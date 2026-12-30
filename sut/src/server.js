const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.SUT_PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// ─── API REST del SUT (datos mock) ────────────────────────────────────────────

const products = [
  { id: 1, name: 'Laptop Pro X1', price: 1299.99, category: 'Electrónica', stock: 15, rating: 4.8 },
  { id: 2, name: 'Teclado Mecánico RGB', price: 89.99, category: 'Periféricos', stock: 42, rating: 4.5 },
  { id: 3, name: 'Monitor 4K 27"', price: 449.99, category: 'Electrónica', stock: 8, rating: 4.7 },
  { id: 4, name: 'Mouse Inalámbrico', price: 39.99, category: 'Periféricos', stock: 100, rating: 4.3 },
  { id: 5, name: 'Auriculares Premium', price: 199.99, category: 'Audio', stock: 25, rating: 4.9 },
  { id: 6, name: 'Webcam Full HD', price: 79.99, category: 'Periféricos', stock: 30, rating: 4.1 },
];

const users = [
  { id: 1, email: 'admin@shopdemo.com', password: 'admin123', name: 'Administrador', role: 'admin' },
  { id: 2, email: 'user@shopdemo.com', password: 'user123', name: 'Usuario Demo', role: 'user' },
];

let cart = [];

// Productos
app.get('/api/products', (req, res) => res.json(products));
app.get('/api/products/:id', (req, res) => {
  const p = products.find((x) => x.id === parseInt(req.params.id));
  p ? res.json(p) : res.status(404).json({ error: 'Producto no encontrado' });
});

// Autenticación
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const user = users.find((u) => u.email === email && u.password === password);
  if (user) {
    const { password: _, ...safeUser } = user;
    res.json({ success: true, user: safeUser, token: `mock-token-${user.id}` });
  } else {
    res.status(401).json({ success: false, error: 'Credenciales incorrectas' });
  }
});

// Carrito
app.get('/api/cart', (req, res) => res.json(cart));
app.post('/api/cart', (req, res) => {
  const { productId, quantity } = req.body;
  const product = products.find((p) => p.id === productId);
  if (!product) return res.status(404).json({ error: 'Producto no encontrado' });
  const existing = cart.find((i) => i.productId === productId);
  if (existing) {
    existing.quantity += quantity || 1;
  } else {
    cart.push({ productId, quantity: quantity || 1, name: product.name, price: product.price });
  }
  res.json({ success: true, cart });
});
app.delete('/api/cart', (req, res) => {
  cart = [];
  res.json({ success: true, message: 'Carrito vaciado' });
});

// Wildcard → index.html (SPA)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.listen(PORT, () => {
  console.log(`🛒 ShopDemo SUT corriendo en: http://localhost:${PORT}`);
});
