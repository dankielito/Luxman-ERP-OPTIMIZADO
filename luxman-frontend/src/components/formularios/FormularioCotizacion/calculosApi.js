import { URL_BASE } from "../../../api";

const URL_API_CALCULOS = `${URL_BASE}/api/calculos_tanques`;
const URL_API_CLIENTES = `${URL_BASE}/api/clientes`;

export const TIPOS_FONDO = ["Plano", "Cónico", "Toriesférico"];
export const HOJAS_COMERCIALES = [
  { valor: "1.22x2.44", etiqueta: "1.22 × 2.44 m (4' × 8' • 2.98 m²)", area_m2: 1.22 * 2.44 },
  { valor: "1.22x3.05", etiqueta: "1.22 × 3.05 m (4' × 10' • 3.72 m²)", area_m2: 1.22 * 3.05 },
  { valor: "1.52x3.05", etiqueta: "1.52 × 3.05 m (5' × 10' • 4.64 m²)", area_m2: 1.52 * 3.05 },
];
export const MEDIDAS_REFERENCIA = [
  { capacidad: "200 L", radio_m: "0.28", longitud_m: "0.85" }, { capacidad: "500 L", radio_m: "0.36", longitud_m: "1.22" },
  { capacidad: "1,000 L", radio_m: "0.51", longitud_m: "1.22" }, { capacidad: "2,000 L", radio_m: "0.65", longitud_m: "1.52" },
  { capacidad: "5,000 L", radio_m: "0.81", longitud_m: "2.44" }, { capacidad: "10,000 L", radio_m: "1.14", longitud_m: "2.44" },
];
export const ESTILO_TARJETA = {
  background: "#ffffff", color: "#0f172a", borderRadius: "0.9rem",
  border: "1px solid rgba(226, 232, 240, 0.95)", boxShadow: "0 4px 16px -4px rgba(15, 23, 42, 0.06)",
};
export const formatearMoneda = (monto) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(monto || 0);
export const formatearMedida = (valor, dec = 4) => Number(valor || 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: dec });

const BASE_MATERIALES = [
  ["lamina_inoxidable", "Lámina de acero inoxidable", "hojas", "1", true],
  ["fondos_tapas", "Fondos / Tapas (superior e inferior)", "pzas", "2", false],
  ["soldadura_argon", "Soldadura TIG y Gas Argón", "lote", "1", false],
  ["consumibles_acabado", "Consumibles de acabado sanitario (discos, lijas, pasta decapante)", "lote", "1", false],
  ["patas_soportes", "Patas / Soportes estructurales", "pzas", "4", false],
  ["boquillas", "Boquillas, codos y férulas (Clamp / NPT)", "pzas", "3", false],
  ["valvulas", "Válvulas de descarga", "pza", "1", false],
  ["manway", "Registro hombre (Manway) con empaque", "pza", "1", false],
  ["tornilleria_empaques", "Tornillería, bridas y empaques", "lote", "1", false],
  ["accesorios_opcionales", "Accesorios opcionales (indicador de nivel, mirilla, bola CIP, agitación)", "lote", "1", false],
];

// Parámetros de entrada: ninguno | Salida: arreglo inicial de materiales de fabricación
export const crearMaterialesIniciales = () =>
  BASE_MATERIALES.map(([clave, concepto, unidad, cantidad, es_lamina]) => ({
    clave, concepto, unidad, cantidad, es_lamina, seleccionado: es_lamina, es_personalizado: false, precio_unitario: "",
  }));

// Parámetros de entrada: ninguno | Salida: objeto con el estado inicial limpio del formulario
export const crearFormularioInicial = () => ({
  modo_calculo: "por_medidas", radio_m: "", longitud_m: "", litros_deseados: "",
  tipo_fondo: "Plano", medida_hoja: "1.22x2.44", listaMateriales: crearMaterialesIniciales(), id_cliente: "", notas: "",
});

// Parámetros de entrada: reg (registro del historial) | Salida: objeto form listo para cargar en calculadora
export function mapearRegistroAFormulario(reg) {
  const base = crearMaterialesIniciales().map((m) => ({ ...m, seleccionado: false }));
  const extras = [];
  (Array.isArray(reg.materiales_json) ? reg.materiales_json : []).forEach((gm, idx) => {
    const ex = base.find((b) => b.clave === gm.clave);
    if (ex) Object.assign(ex, { seleccionado: true, cantidad: ex.es_lamina ? ex.cantidad : String(gm.cantidad), precio_unitario: gm.precio_unitario > 0 ? String(gm.precio_unitario) : "" });
    else extras.push({ clave: gm.clave || `personalizado_hist_${idx}`, concepto: gm.concepto, unidad: gm.unidad || "pza", seleccionado: true, es_lamina: false, es_personalizado: true, cantidad: String(gm.cantidad || 1), precio_unitario: gm.precio_unitario > 0 ? String(gm.precio_unitario) : "" });
  });
  return { modo_calculo: "por_medidas", radio_m: String(reg.radio_m), longitud_m: String(reg.longitud_m), litros_deseados: "", tipo_fondo: reg.tipo_fondo || "Plano", medida_hoja: reg.medida_hoja || "1.22x2.44", id_cliente: reg.id_cliente ? String(reg.id_cliente) : "", notas: reg.notas || "", listaMateriales: extras.length || base.some((b) => b.seleccionado) ? [...base, ...extras] : crearMaterialesIniciales() };
}

async function peticionJson(url, opciones, msgError) {
  const res = await fetch(url, opciones);
  if (!res.ok) throw new Error((await res.text()) || msgError);
  const texto = await res.text();
  return texto ? JSON.parse(texto) : {};
}

// Parámetros de entrada: form (medidas, fondo, hoja y materiales) | Salida: objeto con geometría, hojas y costos calculados
export function calcularParametrosTanque(form) {
  const longitudNumero = Math.max(0, parseFloat(form.longitud_m) || 0);
  const litrosDeseadosNumero = Math.max(0, parseFloat(form.litros_deseados) || 0);
  const radioManualNumero = Math.max(0, parseFloat(form.radio_m) || 0);
  const radioCalculado = form.modo_calculo === "por_capacidad"
    ? (longitudNumero > 0 && litrosDeseadosNumero > 0 ? Math.sqrt(litrosDeseadosNumero / 1000 / (Math.PI * longitudNumero)) : 0) : radioManualNumero;
  const hayMedidasValidas = radioCalculado > 0 && longitudNumero > 0;
  const diametro_m = hayMedidasValidas ? 2 * radioCalculado : 0;
  const volumen_cilindro_m3 = hayMedidasValidas ? Math.PI * radioCalculado ** 2 * longitudNumero : 0;
  const volumen_fondo_m3 = !hayMedidasValidas ? 0 : form.tipo_fondo === "Cónico" ? (1 / 3) * Math.PI * radioCalculado ** 2 * (0.25 * diametro_m) : form.tipo_fondo === "Toriesférico" ? 0.0847 * diametro_m ** 3 : 0;
  const volumen_total_m3 = hayMedidasValidas ? volumen_cilindro_m3 + volumen_fondo_m3 : 0;
  const litros_tanque = hayMedidasValidas ? volumen_total_m3 * 1000 : 0;
  const perimetro_m = hayMedidasValidas ? Math.PI * diametro_m : 0;
  const area_lamina_m2 = hayMedidasValidas ? perimetro_m * longitudNumero : 0;
  const hoja = HOJAS_COMERCIALES.find((h) => h.valor === form.medida_hoja) || HOJAS_COMERCIALES[0];
  const cantidad_hojas = hayMedidasValidas ? Math.max(1, Math.ceil(area_lamina_m2 / hoja.area_m2)) : 0;
  const materialesConSubtotal = form.listaMateriales.map((mat) => {
    const cantidad_efectiva = mat.es_lamina ? cantidad_hojas : Math.max(0, parseFloat(mat.cantidad) || 0);
    const precio_efectivo = Math.max(0, parseFloat(mat.precio_unitario) || 0);
    return { ...mat, cantidad_efectiva, precio_efectivo, subtotal: mat.seleccionado ? Math.round(cantidad_efectiva * precio_efectivo * 100) / 100 : 0 };
  });
  const materiales_seleccionados = materialesConSubtotal.filter((m) => m.seleccionado && m.concepto.trim() !== "").map((m) => ({
    clave: m.clave, concepto: m.es_lamina ? `${m.concepto} (${form.medida_hoja} m)` : m.concepto.trim(),
    unidad: m.unidad, cantidad: m.es_lamina ? Math.max(1, cantidad_hojas) : m.cantidad_efectiva, precio_unitario: m.precio_efectivo, subtotal: m.subtotal,
  }));
  const costo_total_materiales = Math.round(materialesConSubtotal.reduce((s, m) => s + m.subtotal, 0) * 100) / 100;
  return { longitudNumero, litrosDeseadosNumero, radioManualNumero, radioCalculado, hayMedidasValidas, diametro_m, volumen_cilindro_m3, volumen_fondo_m3, volumen_total_m3, litros_tanque, perimetro_m, area_lamina_m2, cantidad_hojas, materialesConSubtotal, materiales_seleccionados, costo_total_materiales };
}

// Parámetros de entrada: form y calculo | Salida: promesa con el cálculo guardado en PostgreSQL
export async function guardarCalculo(form, calculo) {
  const lamina = calculo.materialesConSubtotal.find((m) => m.es_lamina);
  const payload = {
    id_cliente: form.id_cliente ? parseInt(form.id_cliente, 10) : null, modo_calculo: form.modo_calculo,
    litros_deseados: form.modo_calculo === "por_capacidad" ? Number(calculo.litrosDeseadosNumero.toFixed(2)) : 0,
    radio_m: Number(calculo.radioCalculado.toFixed(4)), longitud_m: Number(calculo.longitudNumero.toFixed(4)),
    tipo_fondo: form.tipo_fondo, diametro_m: Number(calculo.diametro_m.toFixed(4)),
    volumen_cilindro_m3: Number(calculo.volumen_cilindro_m3.toFixed(4)), volumen_fondo_m3: Number(calculo.volumen_fondo_m3.toFixed(4)),
    volumen_total_m3: Number(calculo.volumen_total_m3.toFixed(4)), litros_tanque: Number(calculo.litros_tanque.toFixed(2)),
    perimetro_m: Number(calculo.perimetro_m.toFixed(4)), area_lamina_m2: Number(calculo.area_lamina_m2.toFixed(4)),
    medida_hoja: form.medida_hoja, cantidad_hojas: calculo.cantidad_hojas,
    precio_hoja: Number((lamina ? lamina.precio_efectivo : 0).toFixed(2)), costo_total_lamina: Number((lamina && lamina.seleccionado ? lamina.subtotal : 0).toFixed(2)),
    materiales_json: calculo.materiales_seleccionados, costo_total_materiales: Number(calculo.costo_total_materiales.toFixed(2)), notas: form.notas.trim() || null,
  };
  return peticionJson(URL_API_CALCULOS, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }, "No se pudieron guardar los datos.");
}

// Parámetros de entrada: idCalculo (number) | Salida: promesa void que descarga en el navegador la ficha PDF
export async function descargarPdfCalculo(idCalculo) {
  const res = await fetch(`${URL_API_CALCULOS}/${idCalculo}/pdf`);
  if (!res.ok) throw new Error((await res.text()) || `Error ${res.status} al generar el PDF.`);
  const match = (res.headers.get("Content-Disposition") || "").match(/filename="?([^";]+)"?/);
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), { href: url, target: "_blank", rel: "noopener noreferrer", download: match ? match[1] : `Ficha_Medidas_Luxman_CALC-${String(idCalculo).padStart(5, "0")}.pdf` });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// Parámetros de entrada: ninguno | Salida: promesa con arreglo de cálculos activos guardados
export const listarHistorial = () => peticionJson(URL_API_CALCULOS, undefined, "Error al consultar historial.");
// Parámetros de entrada: ninguno | Salida: promesa con arreglo de cálculos en la papelera
export const listarPapelera = () => peticionJson(`${URL_API_CALCULOS}/papelera`, undefined, "Error al consultar papelera.");
// Parámetros de entrada: idCalculo (number) | Salida: promesa con confirmación de envío a papelera
export const moverAPapelera = (idCalculo) => peticionJson(`${URL_API_CALCULOS}/${idCalculo}/eliminar`, { method: "PATCH" }, "No se pudo mover a papelera.");
// Parámetros de entrada: idCalculo (number) | Salida: promesa con el registro restaurado
export const restaurarDePapelera = (idCalculo) => peticionJson(`${URL_API_CALCULOS}/${idCalculo}/restaurar`, { method: "PATCH" }, "No se pudo restaurar.");
// Parámetros de entrada: idCalculo (number) | Salida: promesa con confirmación de borrado permanente
export const eliminarDefinitivo = (idCalculo) => peticionJson(`${URL_API_CALCULOS}/${idCalculo}`, { method: "DELETE" }, "No se pudo eliminar definitivamente.");
// Parámetros de entrada: ninguno | Salida: promesa con arreglo del catálogo de clientes
export const listarClientes = () => peticionJson(URL_API_CLIENTES, undefined, "Error al cargar clientes.");
// Parámetros de entrada: nombreCliente (string) | Salida: promesa con el cliente creado en PostgreSQL
export const crearCliente = (nombreCliente) => peticionJson(URL_API_CLIENTES, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nombre_cliente: nombreCliente.trim() }) }, "No se pudo registrar el cliente.");
// Parámetros de entrada: idCliente (number|string) | Salida: promesa con confirmación de eliminación del cliente
export const eliminarCliente = (idCliente) => peticionJson(`${URL_API_CLIENTES}/${idCliente}`, { method: "DELETE" }, "No se pudo eliminar el cliente.");
