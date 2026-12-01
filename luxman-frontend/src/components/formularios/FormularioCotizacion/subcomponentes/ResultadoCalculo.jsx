import { useState } from "react";
import { motion } from "framer-motion";
import { Calculator, AlertTriangle, CheckCircle2, FileDown, Layers } from "lucide-react";
import { ESTILO_TARJETA, formatearMedida, formatearMoneda } from "../calculosApi";

function ResultadoCalculo({
  form,
  calculo,
  mensajeError,
  ultimoGuardado,
  idDescargandoPdf,
  alAbrirPlanos,
  alDescargarPdf,
}) {
  const [mostrarFormulas, setMostrarFormulas] = useState(false);

  const metricasSecundarias = [
    { etiqueta: "Diámetro", valor: `${formatearMedida(calculo.diametro_m, 4)} m` },
    { etiqueta: "Volumen cilindro", valor: `${formatearMedida(calculo.volumen_cilindro_m3, 4)} m³` },
    { etiqueta: `Volumen fondo (${form.tipo_fondo})`, valor: `${formatearMedida(calculo.volumen_fondo_m3, 4)} m³` },
    { etiqueta: "Volumen total", valor: `${formatearMedida(calculo.volumen_total_m3, 4)} m³` },
  ];

  return (
    <div className="p-4 mb-4" style={ESTILO_TARJETA}>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div className="d-flex align-items-center flex-wrap gap-2">
          <Calculator size={18} strokeWidth={2} className="text-primary" />
          <h5 className="fw-bold text-dark mb-0">Resultados Geométricos y Costeo en Tiempo Real</h5>
          {form.modo_calculo === "por_capacidad" && calculo.hayMedidasValidas && (
            <span className="badge text-bg-primary">
              Radio despejado: r = {formatearMedida(calculo.radioCalculado, 4)} m
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMostrarFormulas((prev) => !prev)}
          aria-expanded={mostrarFormulas}
          title={mostrarFormulas ? "Ocultar fórmulas matemáticas" : "Mostrar fórmulas matemáticas"}
          className={`btn btn-sm d-inline-flex align-items-center justify-content-center fw-bold ${
            mostrarFormulas ? "btn-primary" : "btn-outline-secondary"
          }`}
          style={{ width: "32px", height: "32px", borderRadius: "50%", padding: 0, fontStyle: "italic" }}
        >
          fx
        </button>
      </div>

      {mostrarFormulas && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="bg-light border rounded-3 p-3 mb-3 small">
          <div className="fw-semibold text-primary mb-2">Fórmulas matemáticas activas (Fondo: {form.tipo_fondo}):</div>
          <div className="row g-2 text-secondary">
            {form.modo_calculo === "por_capacidad" && (
              <div className="col-12 text-dark bg-white p-2 rounded border-start border-3 border-primary">
                <strong>Despeje de radio:</strong> r = √(V / (π · L)), donde V = litros_deseados / 1,000
              </div>
            )}
            <div className="col-sm-6 col-md-4"><strong className="text-dark">Diámetro:</strong> D = 2 · r</div>
            <div className="col-sm-6 col-md-4"><strong className="text-dark">Vol. cilindro:</strong> V_cil = π · r² · L</div>
            <div className="col-sm-12 col-md-4">
              <strong className="text-dark">Vol. fondo ({form.tipo_fondo}):</strong>{" "}
              {form.tipo_fondo === "Plano" && "V_fondo = 0"}
              {form.tipo_fondo === "Cónico" && "V_fondo = (1/3) · π · r² · h_c (h_c = 0.25·D)"}
              {form.tipo_fondo === "Toriesférico" && "V_fondo = 0.0847 · D³ (ASME F&D)"}
            </div>
            <div className="col-sm-6 col-md-4"><strong className="text-dark">Vol. total:</strong> V_total = V_cil + V_fondo</div>
            <div className="col-sm-6 col-md-4"><strong className="text-dark">Desarrollo:</strong> P = π · D</div>
            <div className="col-sm-6 col-md-4"><strong className="text-dark">Área cuerpo:</strong> A = P · L</div>
          </div>
        </motion.div>
      )}

      <div className="row g-2 g-md-3 mb-3">
        {metricasSecundarias.map((m) => (
          <div className="col-6 col-md-3" key={m.etiqueta}>
            <div className="bg-light rounded-3 p-2 px-3 border h-100">
              <span className="text-secondary d-block" style={{ fontSize: "0.75rem" }}>{m.etiqueta}</span>
              <strong className="text-dark fs-6">{m.valor}</strong>
            </div>
          </div>
        ))}
        <div className="col-12 col-md-4">
          <div className="rounded-3 p-2 px-3 border h-100" style={{ background: "#eff6ff", borderColor: "#bfdbfe" }}>
            <span className="text-primary d-block fw-semibold" style={{ fontSize: "0.75rem" }}>Capacidad total (litros_tanque)</span>
            <strong className="text-primary fs-5">{formatearMedida(calculo.litros_tanque, 2)} L</strong>
          </div>
        </div>
        <div className="col-6 col-md-4">
          <div className="bg-light rounded-3 p-2 px-3 border h-100">
            <span className="text-secondary d-block" style={{ fontSize: "0.75rem" }}>Desarrollo / Área cuerpo</span>
            <strong className="text-dark fs-6">{formatearMedida(calculo.perimetro_m, 3)} m • {formatearMedida(calculo.area_lamina_m2, 3)} m²</strong>
          </div>
        </div>
        <div className="col-6 col-md-4">
          <div className="bg-light rounded-3 p-2 px-3 border h-100">
            <span className="text-secondary d-block" style={{ fontSize: "0.75rem" }}>Lámina ({form.medida_hoja}) y Costo</span>
            <strong className="text-dark fs-6">{calculo.cantidad_hojas} hoja(s) • {formatearMoneda(calculo.costo_total_materiales)}</strong>
          </div>
        </div>
      </div>

      {mensajeError && (
        <div className="alert alert-danger d-flex align-items-center gap-2 py-2 mb-0">
          <AlertTriangle size={18} className="flex-shrink-0" />
          <span className="small">{mensajeError}</span>
        </div>
      )}

      {ultimoGuardado && (
        <div className="alert alert-success d-flex flex-wrap justify-content-between align-items-center gap-2 py-2 mb-0 mt-2">
          <div className="d-flex align-items-center gap-2 small">
            <CheckCircle2 size={18} className="flex-shrink-0" />
            <span>
              Guardado en PostgreSQL como <strong>CALC-{String(ultimoGuardado.numero_folio || ultimoGuardado.id_calculo).padStart(5, "0")}</strong>
              {ultimoGuardado.nombre_cliente ? ` • ${ultimoGuardado.nombre_cliente}` : ""}.
            </span>
          </div>
          <div className="d-flex gap-2">
            <button type="button" onClick={alAbrirPlanos} className="btn btn-sm btn-outline-success d-inline-flex align-items-center gap-1">
              <Layers size={14} /><span>Ver Planos</span>
            </button>
            <button
              type="button"
              onClick={() => alDescargarPdf(ultimoGuardado.id_calculo)}
              disabled={idDescargandoPdf === ultimoGuardado.id_calculo}
              className="btn btn-sm btn-success d-inline-flex align-items-center gap-1"
            >
              <FileDown size={15} /><span>Descargar PDF de Medidas</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ResultadoCalculo;
