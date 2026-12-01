import { History, FileCheck2, Trash2, Eye, FileDown, Loader2, RotateCcw, AlertTriangle } from "lucide-react";
import { ESTILO_TARJETA, formatearMedida, formatearMoneda } from "../calculosApi";

const formatearFecha = (fechaIso) => {
  if (!fechaIso) return "—";
  const normalizada = fechaIso.endsWith("Z") ? fechaIso : `${fechaIso}Z`;
  return new Date(normalizada).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" });
};

function HistorialCalculos({
  historial, papelera, pestanaHistorial, alCambiarPestana, cargando, error, aviso,
  idDescargandoPdf, alActualizar, alVerPlano, alDescargarPdf, alMoverAPapelera, alRestaurar, alEliminarDefinitivo,
}) {
  const listaActiva = pestanaHistorial === "guardados" ? historial : papelera;

  return (
    <div className="p-3 p-md-4" style={ESTILO_TARJETA}>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div className="d-flex align-items-center gap-2">
          <History size={19} className="text-primary" />
          <div>
            <h5 className="fw-bold text-dark mb-0">Historial de Medidas y Materiales Guardados</h5>
            <small className="text-secondary">
              Los folios liberados se reutilizan automáticamente empezando desde el menor disponible.
            </small>
          </div>
        </div>
        <button type="button" onClick={alActualizar} disabled={cargando} className="btn btn-outline-secondary btn-sm">
          Actualizar
        </button>
      </div>

      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button
            type="button"
            onClick={() => alCambiarPestana("guardados")}
            className={`nav-link d-inline-flex align-items-center gap-2 fw-semibold ${
              pestanaHistorial === "guardados" ? "active text-primary" : "text-secondary"
            }`}
          >
            <FileCheck2 size={15} /><span>Guardados</span>
            <span className="badge text-bg-light border text-dark">{historial.length}</span>
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            onClick={() => alCambiarPestana("papelera")}
            className={`nav-link d-inline-flex align-items-center gap-2 fw-semibold ${
              pestanaHistorial === "papelera" ? "active text-danger" : "text-secondary"
            }`}
          >
            <Trash2 size={15} /><span>Papelera</span>
            <span className="badge text-bg-light border text-dark">{papelera.length}</span>
          </button>
        </li>
      </ul>

      {aviso && <div className="alert alert-info py-2 small mb-3">{aviso}</div>}
      {error && <div className="alert alert-warning py-2 small mb-3">{error}</div>}

      <div className="table-responsive">
        <table className="table table-hover align-middle mb-0 small">
          <thead className="table-light">
            <tr>
              <th>Folio / Fecha</th><th>Cliente / Notas</th><th>Geometría y Fondo</th>
              <th>Capacidad Total</th><th>Lámina</th><th>Costo Materiales</th><th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {cargando && (
              <tr><td colSpan="7" className="text-center text-secondary py-4">Cargando registros...</td></tr>
            )}
            {!cargando && listaActiva.map((item) => (
              <tr key={item.id_calculo}>
                <td className="text-nowrap">
                  <div className="fw-bold text-dark">CALC-{String(item.numero_folio || item.id_calculo).padStart(5, "0")}</div>
                  <div className="text-secondary" style={{ fontSize: "0.75rem" }}>{formatearFecha(item.fecha_creacion)}</div>
                </td>
                <td>
                  <div className="fw-semibold text-dark">
                    {item.nombre_cliente || item.nombre_referencia || <span className="text-secondary fw-normal">Uso interno</span>}
                  </div>
                  {item.notas && (
                    <div className="text-secondary text-truncate" style={{ maxWidth: "210px", fontSize: "0.75rem" }} title={item.notas}>
                      {item.notas}
                    </div>
                  )}
                </td>
                <td className="text-nowrap">
                  <div>Ø {formatearMedida(item.diametro_m, 3)} m × L {formatearMedida(item.longitud_m, 3)} m</div>
                  <div className="text-secondary" style={{ fontSize: "0.75rem" }}>Fondo: <strong>{item.tipo_fondo}</strong></div>
                </td>
                <td className="text-nowrap">
                  <div className="fw-bold text-primary">{formatearMedida(item.litros_tanque, 2)} L</div>
                  <div className="text-secondary" style={{ fontSize: "0.75rem" }}>{formatearMedida(item.volumen_total_m3 || item.volumen_m3, 4)} m³</div>
                </td>
                <td className="text-nowrap">
                  <span className="badge text-bg-success-subtle text-success border border-success-subtle">
                    {item.cantidad_hojas} {item.cantidad_hojas === 1 ? "hoja" : "hojas"} ({item.medida_hoja})
                  </span>
                  <div className="text-secondary" style={{ fontSize: "0.75rem" }}>Área: {formatearMedida(item.area_lamina_m2, 2)} m²</div>
                </td>
                <td className="text-nowrap">
                  <div className="fw-bold text-dark">{item.costo_total_materiales > 0 ? formatearMoneda(item.costo_total_materiales) : "—"}</div>
                  <div className="text-secondary" style={{ fontSize: "0.75rem" }}>
                    {Array.isArray(item.materiales_json) && item.materiales_json.length > 0 ? `${item.materiales_json.length} insumo(s)` : "Solo dimensionamiento"}
                  </div>
                </td>
                <td className="text-end text-nowrap">
                  {pestanaHistorial === "guardados" ? (
                    <div className="d-inline-flex gap-1">
                      <button type="button" onClick={() => alVerPlano(item)} className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1" title="Cargar en calculadora y abrir plano CAD"><Eye size={14} /><span>Plano</span></button>
                      <button type="button" onClick={() => alDescargarPdf(item.id_calculo)} disabled={idDescargandoPdf === item.id_calculo} className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1">
                        {idDescargandoPdf === item.id_calculo ? <><Loader2 size={14} className="mb-spinner" /><span>PDF...</span></> : <><FileDown size={14} /><span>Descargar PDF de Medidas</span></>}
                      </button>
                      <button type="button" onClick={() => alMoverAPapelera(item)} className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"><Trash2 size={14} /><span>Borrar</span></button>
                    </div>
                  ) : (
                    <div className="d-inline-flex gap-1">
                      <button type="button" onClick={() => alRestaurar(item)} className="btn btn-outline-success btn-sm d-inline-flex align-items-center gap-1"><RotateCcw size={14} /><span>Restaurar</span></button>
                      <button type="button" onClick={() => alEliminarDefinitivo(item)} className="btn btn-danger btn-sm d-inline-flex align-items-center gap-1"><AlertTriangle size={14} /><span>Eliminar definitivo</span></button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {!cargando && listaActiva.length === 0 && (
              <tr><td colSpan="7" className="text-center text-secondary py-4">{pestanaHistorial === "guardados" ? "Aún no hay cálculos guardados activos." : "La papelera está vacía."}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default HistorialCalculos;
