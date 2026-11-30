
"use strict";

const CLAVE_ALIMENTOS = "fridgefeast_alimentos_v1";

let alimentos = cargarAlimentos();

function cargarAlimentos() {
  try {
    const guardados = localStorage.getItem(CLAVE_ALIMENTOS);
    const datos = guardados ? JSON.parse(guardados) : [];
    return Array.isArray(datos) ? datos : [];
  } catch (error) {
    console.error("No se pudieron cargar los alimentos:", error);
    return [];
  }
}

function guardarAlimentos() {
  try {
    localStorage.setItem(CLAVE_ALIMENTOS, JSON.stringify(alimentos));
    return true;
  } catch (error) {
    console.error("No se pudieron guardar los alimentos:", error);
    mostrarMensaje("No se pudieron guardar los datos en este navegador.", "error");
    return false;
  }
}

function mostrarSeccion(nombre) {
  const secciones = document.querySelectorAll(".seccion");
  const botones = document.querySelectorAll(".nav-btn");
  const destino = document.getElementById(nombre);

  if (!destino) return;

  secciones.forEach(seccion => seccion.classList.remove("activa"));
  botones.forEach(boton => boton.classList.remove("active"));

  destino.classList.add("activa");

  const botonActivo = document.querySelector(
    `.nav-btn[data-seccion="${nombre}"]`
  );

  if (botonActivo) botonActivo.classList.add("active");

  if (nombre === "heladera") renderizarAlimentos();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function fechaLocal(fecha = new Date()) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

function calcularDias(fecha) {
  if (!fecha) return null;

  const partes = fecha.split("-").map(Number);
  if (partes.length !== 3 || partes.some(Number.isNaN)) return null;

  const vencimiento = Date.UTC(partes[0], partes[1] - 1, partes[2]);
  const hoy = new Date();
  const hoyUTC = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());

  return Math.round((vencimiento - hoyUTC) / 86400000);
}

function obtenerEstado(fecha) {
  const dias = calcularDias(fecha);

  if (dias === null) return { clase: "bien", texto: "Sin fecha válida" };
  if (dias < 0) return { clase: "vencido", texto: "Fecha vencida" };
  if (dias <= 3) return { clase: "pronto", texto: dias === 0 ? "Vence hoy" : `Vence en ${dias} día(s)` };

  return { clase: "bien", texto: "Vigente" };
}

function escaparHTML(valor) {
  return String(valor).replace(/[&<>"']/g, caracter => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[caracter]);
}

function mostrarMensaje(texto, tipo = "exito") {
  const mensaje = document.getElementById("mensajeFormulario");
  if (!mensaje) return;

  mensaje.textContent = texto;
  mensaje.className = `mensaje ${tipo}`;
}

function registrarAlimento(evento) {
  evento.preventDefault();

  const nombre = document.getElementById("nombre").value.trim();
  const categoria = document.getElementById("categoria").value;
  const cantidad = Number(document.getElementById("cantidad").value);
  const vencimiento = document.getElementById("vencimiento").value;

  if (!nombre || !categoria || !vencimiento) {
    mostrarMensaje("Completá todos los campos.", "error");
    return;
  }

  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 999) {
    mostrarMensaje("La cantidad debe ser un número entre 1 y 999.", "error");
    return;
  }

  const dias = calcularDias(vencimiento);

  if (dias === null) {
    mostrarMensaje("Ingresá una fecha de vencimiento válida.", "error");
    return;
  }

  const nuevoAlimento = {
    id: crearId(),
    nombre,
    categoria,
    cantidad,
    vencimiento,
    creado: new Date().toISOString()
  };

  alimentos.push(nuevoAlimento);

  if (!guardarAlimentos()) {
    alimentos.pop();
    return;
  }

  document.getElementById("formAlimento").reset();
  document.getElementById("cantidad").value = "1";

  mostrarMensaje("¡Alimento registrado correctamente!", "exito");
  renderizarTodo();
}

function crearId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function eliminarAlimento(id) {
  const alimento = alimentos.find(item => item.id === id);
  if (!alimento) return;

  if (!confirm(`¿Querés eliminar "${alimento.nombre}" de tu heladera?`)) {
    return;
  }

  const anteriores = alimentos;
  alimentos = alimentos.filter(item => item.id !== id);

  if (!guardarAlimentos()) {
    alimentos = anteriores;
    return;
  }

  renderizarTodo();
}

function obtenerAlimentosFiltrados() {
  const buscador = document.getElementById("buscador");
  const filtroCategoria = document.getElementById("filtroCategoria");
  const filtroEstado = document.getElementById("filtroEstado");

  const texto = buscador ? buscador.value.trim().toLowerCase() : "";
  const categoria = filtroCategoria ? filtroCategoria.value : "";
  const estado = filtroEstado ? filtroEstado.value : "";

  return alimentos.filter(alimento => {
    const coincideNombre = alimento.nombre.toLowerCase().includes(texto);
    const coincideCategoria = !categoria || alimento.categoria === categoria;
    const estadoAlimento = obtenerEstado(alimento.vencimiento).clase;
    const coincideEstado = !estado || estadoAlimento === estado;

    return coincideNombre && coincideCategoria && coincideEstado;
  });
}

function renderizarAlimentos() {
  const contenedor = document.getElementById("listaAlimentos");
  if (!contenedor) return;

  const filtrados = obtenerAlimentosFiltrados();

  document.getElementById("contadorAlimentos").textContent =
    `${alimentos.length} ${alimentos.length === 1 ? "alimento" : "alimentos"}`;

  if (filtrados.length === 0) {
    contenedor.innerHTML = `<p class="vacio">${
      alimentos.length === 0
        ? "Todavía no registraste alimentos. ¡Agregá el primero!"
        : "No se encontraron alimentos con esos filtros."
    }</p>`;
    return;
  }

  contenedor.innerHTML = filtrados.map(alimento => {
    const estado = obtenerEstado(alimento.vencimiento);

    return `
      <article class="alimento-card">
        <h3>🧺 ${escaparHTML(alimento.nombre)}</h3>
        <p><strong>Categoría:</strong> ${escaparHTML(alimento.categoria)}</p>
        <p><strong>Cantidad:</strong> ${escaparHTML(alimento.cantidad)}</p>
        <p><strong>Vencimiento:</strong> ${escaparHTML(alimento.vencimiento)}</p>
        <span class="estado ${estado.clase}">${escaparHTML(estado.texto)}</span>
        <br>
        <button class="btn-eliminar" type="button"
          onclick="eliminarAlimento('${escaparHTML(alimento.id)}')">
          Eliminar
        </button>
      </article>
    `;
  }).join("");
}

function renderizarInicio() {
  const total = document.getElementById("totalInicio");
  const porVencer = document.getElementById("porVencerInicio");
  const recetas = document.getElementById("recetasInicio");

  if (total) total.textContent = alimentos.length;

  if (porVencer) {
    porVencer.textContent = alimentos.filter(alimento =>
      obtenerEstado(alimento.vencimiento).clase === "pronto"
    ).length;
  }

  if (recetas) recetas.textContent = "4";
}

function renderizarTodo() {
  renderizarAlimentos();
  renderizarInicio();
}

function iniciarAplicacion() {
  const formulario = document.getElementById("formAlimento");

  if (formulario) {
    formulario.addEventListener("submit", registrarAlimento);
  }

  ["buscador", "filtroCategoria", "filtroEstado"].forEach(id => {
    const control = document.getElementById(id);
    if (control) {
      control.addEventListener("input", renderizarAlimentos);
      control.addEventListener("change", renderizarAlimentos);
    }
  });

  const campoVencimiento = document.getElementById("vencimiento");
  if (campoVencimiento) {
    campoVencimiento.min = fechaLocal();
  }

  renderizarTodo();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciarAplicacion);
} else {
  iniciarAplicacion();
}
