const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// ===============================
// DATOS EN MEMORIA
// ===============================

const usuarios = [
  {
    id: 1,
    nombre: "Cliente Demo",
    correo: "cliente@demo.com",
    password: "123456",
    rol: "cliente"
  },
  {
    id: 2,
    nombre: "Restaurante Demo",
    correo: "restaurante@demo.com",
    password: "123456",
    rol: "restaurante"
  },
  {
    id: 3,
    nombre: "Repartidor Demo",
    correo: "repartidor@demo.com",
    password: "123456",
    rol: "repartidor"
  },
  {
    id: 4,
    nombre: "Administrador Demo",
    correo: "admin@demo.com",
    password: "123456",
    rol: "admin"
  }
];

const productos = [
  {
    id: 1,
    nombre: "Pollo Broaster",
    restaurante: "Riko Pollo",
    precio: 15.0
  },
  {
    id: 2,
    nombre: "Hamburguesa Royal",
    restaurante: "Burger House",
    precio: 12.0
  },
  {
    id: 3,
    nombre: "Pizza Personal",
    restaurante: "Pizza Max",
    precio: 18.0
  },
  {
    id: 4,
    nombre: "Salchipapa",
    restaurante: "La Esquina",
    precio: 10.0
  }
];

let pedidos = [];

// ===============================
// RUTAS API
// ===============================

app.get("/api/test", (req, res) => {
  res.json({
    mensaje: "Middleware funcionando correctamente"
  });
});

app.post("/api/login", (req, res) => {
  const { correo, password } = req.body;

  const usuario = usuarios.find(
    user => user.correo === correo && user.password === password
  );

  if (!usuario) {
    return res.status(401).json({
      ok: false,
      mensaje: "Credenciales incorrectas"
    });
  }

  res.json({
    ok: true,
    usuario: {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol
    }
  });
});

app.get("/api/productos", (req, res) => {
  res.json(productos);
});

app.get("/api/pedidos", (req, res) => {
  res.json(pedidos);
});

app.post("/api/pedidos", (req, res) => {
  const { clienteId, clienteNombre, productoId, direccion } = req.body;

  const producto = productos.find(p => p.id === Number(productoId));

  if (!producto) {
    return res.status(404).json({
      ok: false,
      mensaje: "Producto no encontrado"
    });
  }

  const nuevoPedido = {
    id: pedidos.length + 1,
    clienteId,
    clienteNombre,
    productoId: producto.id,
    productoNombre: producto.nombre,
    restaurante: producto.restaurante,
    precio: producto.precio,
    direccion,
    estado: "pendiente",
    repartidor: null,
    fecha: new Date().toLocaleString()
  };

  pedidos.push(nuevoPedido);

  io.emit("pedido_creado", nuevoPedido);
  io.emit("pedidos_actualizados", pedidos);

  res.json({
    ok: true,
    mensaje: "Pedido creado correctamente",
    pedido: nuevoPedido
  });
});

app.put("/api/pedidos/:id/estado", (req, res) => {
  const { id } = req.params;
  const { estado, repartidor } = req.body;

  const pedido = pedidos.find(p => p.id === Number(id));

  if (!pedido) {
    return res.status(404).json({
      ok: false,
      mensaje: "Pedido no encontrado"
    });
  }

  pedido.estado = estado;

  if (repartidor) {
    pedido.repartidor = repartidor;
  }

  io.emit("pedido_actualizado", pedido);
  io.emit("pedidos_actualizados", pedidos);

  res.json({
    ok: true,
    mensaje: "Estado actualizado correctamente",
    pedido
  });
});

// ===============================
// SOCKET.IO
// ===============================

io.on("connection", socket => {
  console.log("Usuario conectado:", socket.id);

  socket.emit("pedidos_actualizados", pedidos);

  socket.on("disconnect", () => {
    console.log("Usuario desconectado:", socket.id);
  });
});

// ===============================
// INICIAR SERVIDOR
// ===============================

server.listen(PORT, () => {
  console.log(`Servidor middleware corriendo en http://localhost:${PORT}`);
});