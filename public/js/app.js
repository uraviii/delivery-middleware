// ===============================
// CONEXIÓN CON SOCKET.IO
// ===============================

const socket = io();

// ===============================
// VARIABLES GLOBALES
// ===============================

let usuarioActual = null;
let productos = [];
let pedidos = [];
let productoSeleccionado = null;

// ===============================
// ELEMENTOS DEL DOM
// ===============================

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const loginForm = document.getElementById("loginForm");

const correoInput = document.getElementById("correo");
const passwordInput = document.getElementById("password");

const usuarioInfo = document.getElementById("usuarioInfo");
const panelTitulo = document.getElementById("panelTitulo");
const socketStatus = document.getElementById("socketStatus");

const btnCliente = document.getElementById("btnCliente");
const btnRestaurante = document.getElementById("btnRestaurante");
const btnRepartidor = document.getElementById("btnRepartidor");
const btnAdmin = document.getElementById("btnAdmin");

const panelCliente = document.getElementById("panelCliente");
const panelRestaurante = document.getElementById("panelRestaurante");
const panelRepartidor = document.getElementById("panelRepartidor");
const panelAdmin = document.getElementById("panelAdmin");

const productosContainer = document.getElementById("productosContainer");
const misPedidosContainer = document.getElementById("misPedidosContainer");
const pedidosRestauranteContainer = document.getElementById("pedidosRestauranteContainer");
const pedidosRepartidorContainer = document.getElementById("pedidosRepartidorContainer");
const pedidosAdminContainer = document.getElementById("pedidosAdminContainer");

const direccionInput = document.getElementById("direccion");

const totalPedidos = document.getElementById("totalPedidos");
const pedidosPendientes = document.getElementById("pedidosPendientes");
const pedidosEntregados = document.getElementById("pedidosEntregados");

// ===============================
// SOCKET.IO - ESTADO DE CONEXIÓN
// ===============================

socket.on("connect", () => {
  socketStatus.textContent = "Conectado";
  socketStatus.classList.remove("desconectado");
  socketStatus.classList.add("conectado");
});

socket.on("disconnect", () => {
  socketStatus.textContent = "Desconectado";
  socketStatus.classList.remove("conectado");
  socketStatus.classList.add("desconectado");
});

socket.on("pedidos_actualizados", (listaPedidos) => {
  pedidos = listaPedidos;
  renderizarTodo();
});

socket.on("pedido_creado", (pedido) => {
  console.log("Nuevo pedido recibido:", pedido);
});

socket.on("pedido_actualizado", (pedido) => {
  console.log("Pedido actualizado:", pedido);
});

// ===============================
// LOGIN
// ===============================

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const correo = correoInput.value.trim();
  const password = passwordInput.value.trim();

  await iniciarSesion(correo, password);
});

async function iniciarSesion(correo, password) {
  try {
    const respuesta = await fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ correo, password })
    });

    const data = await respuesta.json();

    if (!data.ok) {
      alert(data.mensaje || "Credenciales incorrectas");
      return;
    }

    usuarioActual = data.usuario;

    loginSection.classList.add("oculto");
    dashboardSection.classList.remove("oculto");

    usuarioInfo.textContent = `${usuarioActual.nombre} · ${usuarioActual.rol}`;

    configurarMenuPorRol(usuarioActual.rol);

    await cargarProductos();
    await cargarPedidos();

    mostrarPanel(usuarioActual.rol);

  } catch (error) {
    console.error(error);
    alert("Error al iniciar sesión. Revisa que el servidor esté corriendo.");
  }
}

function loginDemo(correo) {
  correoInput.value = correo;
  passwordInput.value = "123456";
  iniciarSesion(correo, "123456");
}

// ===============================
// CONFIGURACIÓN DE MENÚ POR ROL
// ===============================

function configurarMenuPorRol(rol) {
  btnCliente.classList.add("oculto");
  btnRestaurante.classList.add("oculto");
  btnRepartidor.classList.add("oculto");
  btnAdmin.classList.add("oculto");

  if (rol === "cliente") {
    btnCliente.classList.remove("oculto");
  }

  if (rol === "restaurante") {
    btnRestaurante.classList.remove("oculto");
  }

  if (rol === "repartidor") {
    btnRepartidor.classList.remove("oculto");
  }

  if (rol === "admin") {
    btnCliente.classList.remove("oculto");
    btnRestaurante.classList.remove("oculto");
    btnRepartidor.classList.remove("oculto");
    btnAdmin.classList.remove("oculto");
  }
}

// ===============================
// MOSTRAR PANELES
// ===============================

function mostrarPanel(panel) {
  panelCliente.classList.add("oculto");
  panelRestaurante.classList.add("oculto");
  panelRepartidor.classList.add("oculto");
  panelAdmin.classList.add("oculto");

  btnCliente.classList.remove("activo");
  btnRestaurante.classList.remove("activo");
  btnRepartidor.classList.remove("activo");
  btnAdmin.classList.remove("activo");

  if (panel === "cliente") {
    panelCliente.classList.remove("oculto");
    btnCliente.classList.add("activo");
    panelTitulo.textContent = "Panel Cliente";
  }

  if (panel === "restaurante") {
    panelRestaurante.classList.remove("oculto");
    btnRestaurante.classList.add("activo");
    panelTitulo.textContent = "Panel Restaurante";
  }

  if (panel === "repartidor") {
    panelRepartidor.classList.remove("oculto");
    btnRepartidor.classList.add("activo");
    panelTitulo.textContent = "Panel Repartidor";
  }

  if (panel === "admin") {
    panelAdmin.classList.remove("oculto");
    btnAdmin.classList.add("activo");
    panelTitulo.textContent = "Panel Administrador";
  }

  renderizarTodo();
}

// ===============================
// CARGAR DATOS
// ===============================

async function cargarProductos() {
  const respuesta = await fetch("/api/productos");
  productos = await respuesta.json();

  renderizarProductos();
}

async function cargarPedidos() {
  const respuesta = await fetch("/api/pedidos");
  pedidos = await respuesta.json();

  renderizarTodo();
}

// ===============================
// PRODUCTOS
// ===============================

function renderizarProductos() {
  productosContainer.innerHTML = "";

  productos.forEach((producto) => {
    const card = document.createElement("div");
    card.className = "producto-card";

    if (productoSeleccionado === producto.id) {
      card.classList.add("seleccionado");
    }

    card.innerHTML = `
      <h3>${producto.nombre}</h3>
      <p>Restaurante: ${producto.restaurante}</p>
      <strong>S/ ${producto.precio.toFixed(2)}</strong>
      <button onclick="seleccionarProducto(${producto.id})">
        ${productoSeleccionado === producto.id ? "Seleccionado" : "Seleccionar"}
      </button>
    `;

    productosContainer.appendChild(card);
  });
}

function seleccionarProducto(id) {
  productoSeleccionado = id;
  renderizarProductos();
}

// ===============================
// CREAR PEDIDO
// ===============================

async function crearPedido() {
  if (!productoSeleccionado) {
    alert("Selecciona un producto primero.");
    return;
  }

  const direccion = direccionInput.value.trim();

  if (!direccion) {
    alert("Ingresa una dirección de entrega.");
    return;
  }

  const nuevoPedido = {
    clienteId: usuarioActual.id,
    clienteNombre: usuarioActual.nombre,
    productoId: productoSeleccionado,
    direccion
  };

  try {
    const respuesta = await fetch("/api/pedidos", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(nuevoPedido)
    });

    const data = await respuesta.json();

    if (!data.ok) {
      alert(data.mensaje || "No se pudo crear el pedido.");
      return;
    }

    direccionInput.value = "";
    productoSeleccionado = null;

    renderizarProductos();

    alert("Pedido creado correctamente.");

  } catch (error) {
    console.error(error);
    alert("Error al crear pedido.");
  }
}

// ===============================
// ACTUALIZAR ESTADO
// ===============================

async function actualizarEstadoPedido(id, estado) {
  try {
    const body = { estado };

    if (usuarioActual && usuarioActual.rol === "repartidor") {
      body.repartidor = usuarioActual.nombre;
    }

    const respuesta = await fetch(`/api/pedidos/${id}/estado`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    const data = await respuesta.json();

    if (!data.ok) {
      alert(data.mensaje || "No se pudo actualizar el pedido.");
    }

  } catch (error) {
    console.error(error);
    alert("Error al actualizar estado.");
  }
}

// ===============================
// RENDER GENERAL
// ===============================

function renderizarTodo() {
  renderizarMisPedidos();
  renderizarPedidosRestaurante();
  renderizarPedidosRepartidor();
  renderizarPedidosAdmin();
}

// ===============================
// PANEL CLIENTE
// ===============================

function renderizarMisPedidos() {
  if (!usuarioActual) return;

  const misPedidos = pedidos.filter(
    pedido => pedido.clienteId === usuarioActual.id
  );

  if (misPedidos.length === 0) {
    misPedidosContainer.innerHTML = `<div class="empty">Todavía no tienes pedidos.</div>`;
    return;
  }

  misPedidosContainer.innerHTML = misPedidos
    .map(pedido => crearCardPedido(pedido))
    .join("");
}

// ===============================
// PANEL RESTAURANTE
// ===============================

function renderizarPedidosRestaurante() {
  const pedidosRestaurante = pedidos.filter(
    pedido => pedido.estado === "pendiente" || pedido.estado === "preparando"
  );

  if (pedidosRestaurante.length === 0) {
    pedidosRestauranteContainer.innerHTML = `<div class="empty">No hay pedidos pendientes para preparar.</div>`;
    return;
  }

  pedidosRestauranteContainer.innerHTML = pedidosRestaurante
    .map(pedido => {
      let acciones = "";

      if (pedido.estado === "pendiente") {
        acciones += `
          <button class="btn-warning" onclick="actualizarEstadoPedido(${pedido.id}, 'preparando')">
            Preparar
          </button>
        `;
      }

      if (pedido.estado === "preparando") {
        acciones += `
          <button class="btn-success" onclick="actualizarEstadoPedido(${pedido.id}, 'listo')">
            Marcar listo
          </button>
        `;
      }

      return crearCardPedido(pedido, acciones);
    })
    .join("");
}

// ===============================
// PANEL REPARTIDOR
// ===============================

function renderizarPedidosRepartidor() {
  const pedidosRepartidor = pedidos.filter(
    pedido =>
      pedido.estado === "listo" ||
      pedido.estado === "en camino"
  );

  if (pedidosRepartidor.length === 0) {
    pedidosRepartidorContainer.innerHTML = `<div class="empty">No hay pedidos disponibles para reparto.</div>`;
    return;
  }

  pedidosRepartidorContainer.innerHTML = pedidosRepartidor
    .map(pedido => {
      let acciones = "";

      if (pedido.estado === "listo") {
        acciones += `
          <button class="btn-primary" onclick="actualizarEstadoPedido(${pedido.id}, 'en camino')">
            Aceptar reparto
          </button>
        `;
      }

      if (pedido.estado === "en camino") {
        acciones += `
          <button class="btn-success" onclick="actualizarEstadoPedido(${pedido.id}, 'entregado')">
            Marcar entregado
          </button>
        `;
      }

      return crearCardPedido(pedido, acciones);
    })
    .join("");
}

// ===============================
// PANEL ADMIN
// ===============================

function renderizarPedidosAdmin() {
  totalPedidos.textContent = pedidos.length;

  pedidosPendientes.textContent = pedidos.filter(
    pedido => pedido.estado !== "entregado"
  ).length;

  pedidosEntregados.textContent = pedidos.filter(
    pedido => pedido.estado === "entregado"
  ).length;

  if (pedidos.length === 0) {
    pedidosAdminContainer.innerHTML = `<div class="empty">Aún no existen pedidos registrados.</div>`;
    return;
  }

  pedidosAdminContainer.innerHTML = pedidos
    .map(pedido => crearCardPedido(pedido))
    .join("");
}

// ===============================
// COMPONENTE CARD PEDIDO
// ===============================

function crearCardPedido(pedido, acciones = "") {
  return `
    <div class="pedido-card">
      <div class="pedido-header">
        <h3>Pedido #${pedido.id}</h3>
        <span class="badge ${claseEstado(pedido.estado)}">${pedido.estado}</span>
      </div>

      <p><strong>Cliente:</strong> ${pedido.clienteNombre}</p>
      <p><strong>Producto:</strong> ${pedido.productoNombre}</p>
      <p><strong>Restaurante:</strong> ${pedido.restaurante}</p>
      <p><strong>Dirección:</strong> ${pedido.direccion}</p>
      <p><strong>Precio:</strong> S/ ${pedido.precio.toFixed(2)}</p>
      <p><strong>Repartidor:</strong> ${pedido.repartidor || "Sin asignar"}</p>
      <p><strong>Fecha:</strong> ${pedido.fecha}</p>

      ${
        acciones
          ? `<div class="acciones">${acciones}</div>`
          : ""
      }
    </div>
  `;
}

function claseEstado(estado) {
  return estado.replace(" ", "-");
}

// ===============================
// CERRAR SESIÓN
// ===============================

function cerrarSesion() {
  usuarioActual = null;
  productoSeleccionado = null;

  correoInput.value = "";
  passwordInput.value = "";

  dashboardSection.classList.add("oculto");
  loginSection.classList.remove("oculto");
}