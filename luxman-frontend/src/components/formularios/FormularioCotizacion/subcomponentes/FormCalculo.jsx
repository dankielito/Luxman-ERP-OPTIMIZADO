import { useState } from "react";
import { Settings2, Layers, Trash2, Building2, User, FileCheck2, RotateCcw, Loader2 } from "lucide-react";
import { TIPOS_FONDO, HOJAS_COMERCIALES, MEDIDAS_REFERENCIA, ESTILO_TARJETA, formatearMoneda, crearCliente, eliminarCliente } from "../calculosApi";

const bloquearSignos = (e) => ["-", "+", "e", "E"].includes(e.key) && e.preventDefault();

function FormCalculo({ form, calculo, clientes, guardando, alActualizarForm, alCambiarModo, alGuardarCalculo, alReiniciar, alAbrirPlanos, alClienteCreado, alClienteEliminado }) {
  const [mostrandoNuevo, setMostrandoNuevo] = useState(false);
  const [nombreNuevo, setNombreNuevo] = useState("");
  const [ocupadoCliente, setOcupadoCliente] = useState(false);
  const [errorCliente, setErrorCliente] = useState("");
  const esPorMedidas = form.modo_calculo === "por_medidas";

  const cambiarPositivo = (campo) => (e) => (e.target.value === "" || parseFloat(e.target.value) >= 0) && alActualizarForm({ [campo]: e.target.value });
  const actualizarMat = (clave, cambios) => alActualizarForm({ listaMateriales: form.listaMateriales.map((m) => (m.clave === clave ? { ...m, ...cambios } : m)) });
  const agregarMatLibre = () => alActualizarForm({ listaMateriales: [...form.listaMateriales, { clave: `personalizado_${Date.now()}`, concepto: "", unidad: "pza", seleccionado: true, es_lamina: false, es_personalizado: true, cantidad: "1", precio_unitario: "" }] });
  const quitarMatLibre = (clave) => alActualizarForm({ listaMateriales: form.listaMateriales.filter((m) => m.clave !== clave) });

  const guardarNuevoCliente = async () => {
    if (!nombreNuevo.trim()) return setErrorCliente("Escribe el nombre del cliente.");
    setOcupadoCliente(true); setErrorCliente("");
    try { alClienteCreado(await crearCliente(nombreNuevo)); setNombreNuevo(""); setMostrandoNuevo(false); }
    catch (err) { setErrorCliente(err.message || "Error al guardar el cliente."); }
    finally { setOcupadoCliente(false); }
  };
  const borrarClienteSeleccionado = async () => {
    if (!form.id_cliente) return;
    const sel = clientes.find((c) => String(c.id_cliente) === String(form.id_cliente));
    if (!window.confirm(`¿Eliminar definitivamente a "${sel?.nombre_cliente || "este cliente"}" del catálogo de clientes?`)) return;
    setOcupadoCliente(true); setErrorCliente("");
    try { await eliminarCliente(form.id_cliente); await alClienteEliminado(form.id_cliente); }
    catch (err) { setErrorCliente(err.message || "Error al eliminar el cliente."); }
    finally { setOcupadoCliente(false); }
  };
  return (
    <form onSubmit={alGuardarCalculo}>
      <div className="p-4 mb-3" style={ESTILO_TARJETA}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2"><Settings2 size={19} className="text-primary" /><span>Bloque 1 — Dimensionamiento Geométrico</span></h5>
          <div className="btn-group btn-group-sm" role="group" aria-label="Modo de cálculo">
            <button type="button" onClick={() => alCambiarModo("por_medidas")} className={`btn fw-semibold ${esPorMedidas ? "btn-primary" : "btn-outline-primary"}`}>Por medidas (r y L)</button>
            <button type="button" onClick={() => alCambiarModo("por_capacidad")} className={`btn fw-semibold ${!esPorMedidas ? "btn-primary" : "btn-outline-primary"}`}>Por capacidad deseada (Lts y L)</button>
          </div>
        </div>
        <div className="row g-3 mb-3">
          <div className="col-md-4">
            <label htmlFor={esPorMedidas ? "input-radio-m" : "input-litros-deseados"} className="form-label fw-semibold small text-dark mb-1">{esPorMedidas ? "Radio del tanque (m)" : "Capacidad deseada del cilindro (L)"} <span className="text-danger">*</span></label>
            <div className="input-group">
              <input id={esPorMedidas ? "input-radio-m" : "input-litros-deseados"} name={esPorMedidas ? "radio_m" : "litros_deseados"} type="number" min={esPorMedidas ? "0.01" : "1"} step="any" className="form-control" value={esPorMedidas ? form.radio_m : form.litros_deseados} onKeyDown={bloquearSignos} onChange={cambiarPositivo(esPorMedidas ? "radio_m" : "litros_deseados")} placeholder={esPorMedidas ? "Ej. 0.51" : "Ej. 1000"} />
              <span className="input-group-text">{esPorMedidas ? "m" : "Litros"}</span>
            </div>
          </div>
          <div className="col-md-4">
            <label htmlFor="input-longitud-m" className="form-label fw-semibold small text-dark mb-1">Longitud / Altura comercial (m) <span className="text-danger">*</span></label>
            <div className="input-group">
              <input id="input-longitud-m" name="longitud_m" type="number" min="0.01" step="any" className="form-control" value={form.longitud_m} onKeyDown={bloquearSignos} onChange={cambiarPositivo("longitud_m")} placeholder="Ej. 1.22" />
              <span className="input-group-text">m</span>
            </div>
          </div>
          <div className="col-md-4">
            <label htmlFor="select-tipo-fondo" className="form-label fw-semibold small text-dark mb-1">Tipo de fondo <span className="text-danger">*</span></label>
            <select id="select-tipo-fondo" name="tipo_fondo" className="form-select" value={form.tipo_fondo} onChange={(e) => alActualizarForm({ tipo_fondo: e.target.value })}>
              {TIPOS_FONDO.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
        </div>
        <div className="pt-2 border-top">
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
            <span className="fw-bold text-dark small"><Layers size={16} className="text-primary me-1" />Medidas rápidas de referencia</span>
            {calculo.hayMedidasValidas && <button type="button" onClick={alAbrirPlanos} className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"><Layers size={14} /><span>Ver Plano Técnico CAD</span></button>}
          </div>
          <div className="row g-2">
            {MEDIDAS_REFERENCIA.map((p) => {
              const activo = esPorMedidas && form.radio_m === p.radio_m && form.longitud_m === p.longitud_m;
              return (
                <div className="col-6 col-md-4 col-lg-2" key={p.capacidad}>
                  <button type="button" onClick={() => alActualizarForm({ modo_calculo: "por_medidas", radio_m: p.radio_m, longitud_m: p.longitud_m })} className={`btn w-100 text-start p-2 rounded-3 border ${activo ? "btn-primary text-white border-primary" : "btn-light text-dark"}`}>
                    <div className="fw-bold small">{p.capacidad}</div>
                    <div style={{ fontSize: "0.75rem" }} className={activo ? "text-white-50" : "text-secondary"}>r={p.radio_m}, L={p.longitud_m}</div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="p-4 mb-3" style={ESTILO_TARJETA}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
          <h5 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2"><Layers size={19} className="text-primary" /><span>Bloque 2 — Materiales y Costeo de Fabricación</span></h5>
          <select id="select-medida-hoja" aria-label="Formato de hoja comercial" style={{ maxWidth: "290px" }} className="form-select form-select-sm" value={form.medida_hoja} onChange={(e) => alActualizarForm({ medida_hoja: e.target.value })}>
            {HOJAS_COMERCIALES.map((h) => <option key={h.valor} value={h.valor}>{h.etiqueta}</option>)}
          </select>
        </div>
        <div className="table-responsive">
          <table className="table align-middle mb-2 small">
            <thead className="table-light"><tr><th style={{ width: "42px" }}>Usar</th><th>Material / Concepto</th><th style={{ width: "140px" }}>Cantidad</th><th style={{ width: "180px" }}>Precio Unitario</th><th className="text-end" style={{ width: "140px" }}>Subtotal</th><th style={{ width: "40px" }} /></tr></thead>
            <tbody>
              {calculo.materialesConSubtotal.map((mat) => (
                <tr key={mat.clave} className={mat.seleccionado ? "" : "opacity-50"}>
                  <td><input type="checkbox" className="form-check-input" checked={mat.seleccionado} onChange={(e) => actualizarMat(mat.clave, { seleccionado: e.target.checked })} /></td>
                  <td>{mat.es_personalizado ? <input type="text" className="form-control form-control-sm" placeholder="Concepto del material..." value={mat.concepto} onChange={(e) => actualizarMat(mat.clave, { concepto: e.target.value, seleccionado: true })} /> : <span className="fw-semibold text-dark">{mat.concepto}</span>}</td>
                  <td>{mat.es_lamina ? <div className="input-group input-group-sm"><input type="text" className="form-control bg-light fw-bold text-primary" value={calculo.cantidad_hojas} readOnly /><span className="input-group-text">hojas</span></div> : <div className="input-group input-group-sm"><input type="number" min="0" step="any" disabled={!mat.seleccionado} className="form-control" value={mat.cantidad} onKeyDown={bloquearSignos} onChange={(e) => actualizarMat(mat.clave, { cantidad: e.target.value })} /><span className="input-group-text">{mat.unidad}</span></div>}</td>
                  <td><div className="input-group input-group-sm"><span className="input-group-text">$</span><input type="number" min="0" step="any" disabled={!mat.seleccionado} className="form-control" placeholder="0.00" value={mat.precio_unitario} onKeyDown={bloquearSignos} onChange={(e) => actualizarMat(mat.clave, { precio_unitario: e.target.value })} /></div></td>
                  <td className="text-end fw-bold text-dark">{mat.seleccionado ? formatearMoneda(mat.subtotal) : "—"}</td>
                  <td className="text-end">{mat.es_personalizado && <button type="button" onClick={() => quitarMatLibre(mat.clave)} className="btn btn-link btn-sm text-danger p-1"><Trash2 size={15} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 pt-2 border-top">
          <button type="button" onClick={agregarMatLibre} className="btn btn-outline-primary btn-sm fw-semibold">+ Agregar otro material</button>
          <div className="bg-light border rounded-3 px-3 py-1"><span className="fw-semibold text-secondary small me-2">Costo total materiales:</span><strong className="fs-6 text-primary">{formatearMoneda(calculo.costo_total_materiales)}</strong></div>
        </div>
      </div>

      <div className="p-4 mb-3" style={ESTILO_TARJETA}>
        <h5 className="fw-bold text-dark mb-2 d-flex align-items-center gap-2"><Building2 size={19} className="text-primary" /><span>Bloque 3 — Cliente, Notas y Guardado</span></h5>
        <div className="row g-3 mb-3">
          <div className="col-md-6">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label htmlFor="select-id-cliente" className="form-label fw-semibold small text-dark mb-0">Cliente</label>
              <button type="button" onClick={() => { setMostrandoNuevo((v) => !v); setErrorCliente(""); }} className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold"><User size={14} className="me-1" />{mostrandoNuevo ? "Cancelar" : "+ Nuevo cliente"}</button>
            </div>
            <div className="d-flex gap-2">
              <select id="select-id-cliente" className="form-select" value={form.id_cliente} onChange={(e) => alActualizarForm({ id_cliente: e.target.value })}>
                <option value="">— Sin cliente específico (uso interno) —</option>
                {clientes.map((cl) => <option key={cl.id_cliente} value={cl.id_cliente}>{cl.nombre_cliente}</option>)}
              </select>
              <button type="button" disabled={!form.id_cliente || ocupadoCliente} onClick={borrarClienteSeleccionado} className="btn btn-outline-danger text-nowrap d-inline-flex align-items-center gap-1"><Trash2 size={15} /><span>Eliminar</span></button>
            </div>
          </div>
          <div className="col-md-6">
            <label htmlFor="input-notas" className="form-label fw-semibold small text-dark mb-1">Notas adicionales</label>
            <input id="input-notas" type="text" className="form-control" value={form.notas} onChange={(e) => alActualizarForm({ notas: e.target.value })} placeholder="Ej. Calibre 12, acabado sanitario espejo..." />
          </div>
        </div>
        {mostrandoNuevo && <div className="bg-light border rounded-3 p-3 mb-3 d-flex gap-2"><input type="text" maxLength={150} className="form-control form-control-sm" placeholder="Nombre del nuevo cliente *" value={nombreNuevo} onChange={(e) => setNombreNuevo(e.target.value)} /><button type="button" disabled={ocupadoCliente} onClick={guardarNuevoCliente} className="btn btn-success btn-sm px-3">Guardar</button></div>}
        {errorCliente && <div className="text-danger small mb-2">{errorCliente}</div>}
        <div className="d-flex flex-wrap gap-2">
          <button type="submit" disabled={guardando} className="btn btn-primary px-4 py-2 fw-semibold d-inline-flex align-items-center gap-2">{guardando ? <><Loader2 size={18} className="mb-spinner" /><span>Guardando...</span></> : <><FileCheck2 size={18} /><span>Guardar medidas y materiales</span></>}</button>
          <button type="button" onClick={alReiniciar} className="btn btn-outline-secondary px-3 py-2 d-inline-flex align-items-center gap-2"><RotateCcw size={16} /><span>Reiniciar formulario</span></button>
        </div>
      </div>
    </form>
  );
}

export default FormCalculo;
