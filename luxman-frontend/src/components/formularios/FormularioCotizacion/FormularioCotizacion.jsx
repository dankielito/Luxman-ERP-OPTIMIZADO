import { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Calculator, Layers, ShieldCheck } from "lucide-react";
import "../../LandingPage.css";
import Planos from "../../Planos";
import {
  crearFormularioInicial, mapearRegistroAFormulario, calcularParametrosTanque,
  guardarCalculo, descargarPdfCalculo, listarHistorial, listarPapelera,
  moverAPapelera, restaurarDePapelera, eliminarDefinitivo, listarClientes,
} from "./calculosApi";
import FormCalculo from "./subcomponentes/FormCalculo";
import ResultadoCalculo from "./subcomponentes/ResultadoCalculo";
import HistorialCalculos from "./subcomponentes/HistorialCalculos";

function FormularioCotizacion({ alVolver }) {
  const [pestanaActiva, setPestanaActiva] = useState("calculo");
  const [form, setForm] = useState(crearFormularioInicial);
  const [clientes, setClientes] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState("");
  const [ultimoGuardado, setUltimoGuardado] = useState(null);
  const [pestanaHistorial, setPestanaHistorial] = useState("guardados");
  const [historial, setHistorial] = useState([]);
  const [papelera, setPapelera] = useState([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(true);
  const [errorHistorial, setErrorHistorial] = useState("");
  const [avisoHistorial, setAvisoHistorial] = useState("");
  const [idDescargandoPdf, setIdDescargandoPdf] = useState(null);

  const calculo = useMemo(() => calcularParametrosTanque(form), [form]);
  const clienteSeleccionado = useMemo(
    () => clientes.find((c) => String(c.id_cliente) === String(form.id_cliente)) || null,
    [clientes, form.id_cliente]
  );

  const cargarHistorial = useCallback(async () => {
    setCargandoHistorial(true);
    try {
      const [activos, eliminados] = await Promise.all([listarHistorial(), listarPapelera()]);
      setHistorial(Array.isArray(activos) ? activos : []);
      setPapelera(Array.isArray(eliminados) ? eliminados : []);
      setErrorHistorial("");
    } catch {
      setErrorHistorial("No se pudo conectar con el servidor para cargar el historial de medidas.");
    } finally {
      setCargandoHistorial(false);
    }
  }, []);

  useEffect(() => {
    listarClientes().then((d) => Array.isArray(d) && setClientes(d)).catch(() => {});
    cargarHistorial();
  }, [cargarHistorial]);

  useEffect(() => {
    if (!calculo.hayMedidasValidas && pestanaActiva === "planos") setPestanaActiva("calculo");
  }, [calculo.hayMedidasValidas, pestanaActiva]);

  const actualizarForm = (cambios) => { setForm((prev) => ({ ...prev, ...cambios })); setMensajeError(""); };

  const cambiarModo = (nuevoModo) => {
    if (nuevoModo === form.modo_calculo) return;
    const extra = nuevoModo === "por_capacidad" && calculo.radioManualNumero > 0 && calculo.longitudNumero > 0 && !form.litros_deseados
      ? { litros_deseados: (Math.PI * calculo.radioManualNumero ** 2 * calculo.longitudNumero * 1000).toFixed(0) }
      : nuevoModo === "por_medidas" && calculo.radioCalculado > 0 ? { radio_m: calculo.radioCalculado.toFixed(4) } : {};
    actualizarForm({ modo_calculo: nuevoModo, ...extra });
  };

  const manejarGuardar = async (e) => {
    e.preventDefault();
    if (!calculo.hayMedidasValidas) {
      return setMensajeError(form.modo_calculo === "por_capacidad"
        ? "Ingresa los litros deseados y la longitud/altura en metros mayores a cero."
        : "Ingresa el radio y la longitud/altura en metros mayores a cero.");
    }
    setGuardando(true); setMensajeError(""); setUltimoGuardado(null);
    try {
      setUltimoGuardado(await guardarCalculo(form, calculo));
      setPestanaHistorial("guardados"); setAvisoHistorial("");
      await cargarHistorial();
    } catch (err) {
      setMensajeError(err instanceof TypeError ? "No se pudo conectar con la API de Luxman. Verifica que el backend esté activo." : err.message);
    } finally { setGuardando(false); }
  };

  const manejarDescargarPdf = async (idCalculo) => {
    setIdDescargandoPdf(idCalculo);
    try { await descargarPdfCalculo(idCalculo); }
    catch (err) { setMensajeError("No se pudo descargar el PDF de medidas: " + err.message); }
    finally { setIdDescargandoPdf(null); }
  };

  const manejarMoverAPapelera = async (item) => {
    const folio = `CALC-${String(item.numero_folio || item.id_calculo).padStart(5, "0")}`;
    if (!window.confirm(`¿Deseas mover ${folio} a la papelera?`)) return;
    try {
      await moverAPapelera(item.id_calculo);
      if (ultimoGuardado?.id_calculo === item.id_calculo) setUltimoGuardado(null);
      setAvisoHistorial(`${folio} movido a la papelera.`); await cargarHistorial();
    } catch (err) { setErrorHistorial("No se pudo mover a la papelera: " + err.message); }
  };

  const manejarRestaurar = async (item) => {
    try {
      const res = await restaurarDePapelera(item.id_calculo);
      setAvisoHistorial(`Registro restaurado en Guardados como CALC-${String(res.numero_folio || res.id_calculo).padStart(5, "0")}.`);
      await cargarHistorial();
    } catch (err) { setErrorHistorial("No se pudo restaurar el registro: " + err.message); }
  };

  const manejarEliminarDefinitivo = async (item) => {
    const folio = `CALC-${String(item.numero_folio || item.id_calculo).padStart(5, "0")}`;
    if (!window.confirm(`¿Eliminar ${folio} de forma permanente? Esta acción no se puede deshacer.`)) return;
    try { await eliminarDefinitivo(item.id_calculo); setAvisoHistorial(`${folio} eliminado permanentemente.`); await cargarHistorial(); }
    catch (err) { setErrorHistorial("No se pudo eliminar definitivamente: " + err.message); }
  };

  return (
    <div className="p-3 p-md-4">
      <div className="mx-auto" style={{ maxWidth: "1120px" }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 no-imprimir-plano">
          <div>
            <h3 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2"><Calculator size={24} strokeWidth={2.2} className="text-primary" /><span>Calculadora Técnica de Tanques Inoxidables</span></h3>
            <p className="text-secondary small mb-0">Dimensionamiento geométrico, cuantificación de lámina/materiales y generación de planos CAD 1:1.</p>
          </div>
          {alVolver && <button type="button" onClick={alVolver} className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"><ArrowLeft size={15} /><span>Volver</span></button>}
        </div>
        <ul className="nav nav-tabs mb-4 border-bottom">
          <li className="nav-item"><button type="button" onClick={() => setPestanaActiva("calculo")} className={`nav-link d-inline-flex align-items-center gap-2 fw-semibold ${pestanaActiva === "calculo" ? "active text-primary" : "text-secondary"}`}><Calculator size={16} /><span>1. Cálculo y Materiales</span></button></li>
          <li className="nav-item"><button type="button" disabled={!calculo.hayMedidasValidas} onClick={() => calculo.hayMedidasValidas && setPestanaActiva("planos")} className={`nav-link d-inline-flex align-items-center gap-2 fw-semibold ${pestanaActiva === "planos" ? "active text-primary" : calculo.hayMedidasValidas ? "text-dark" : "disabled text-muted"}`}>{calculo.hayMedidasValidas ? <Layers size={16} /> : <ShieldCheck size={15} />}<span>2. Planos y Diseño</span>{!calculo.hayMedidasValidas && <span className="badge text-bg-secondary fw-normal" style={{ fontSize: "0.68rem" }}>Requiere medidas</span>}</button></li>
        </ul>
        {pestanaActiva === "planos" && calculo.hayMedidasValidas ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Planos radio_m={calculo.radioCalculado} longitud_m={calculo.longitudNumero} diametro_m={calculo.diametro_m} volumen_cilindro_m3={calculo.volumen_cilindro_m3} volumen_fondo_m3={calculo.volumen_fondo_m3} volumen_total_m3={calculo.volumen_total_m3} litros_tanque={calculo.litros_tanque} perimetro_m={calculo.perimetro_m} area_lamina_m2={calculo.area_lamina_m2} medida_hoja={form.medida_hoja} cantidad_hojas={calculo.cantidad_hojas} tipo_fondo={form.tipo_fondo} materiales_seleccionados={calculo.materiales_seleccionados} nombre_cliente={clienteSeleccionado?.nombre_cliente || ""} />
          </motion.div>
        ) : (
          <>
            <FormCalculo form={form} calculo={calculo} clientes={clientes} guardando={guardando} alActualizarForm={actualizarForm} alCambiarModo={cambiarModo} alGuardarCalculo={manejarGuardar} alReiniciar={() => { setForm(crearFormularioInicial()); setMensajeError(""); setUltimoGuardado(null); }} alAbrirPlanos={() => setPestanaActiva("planos")} alClienteCreado={(c) => { setClientes((p) => [...p.filter((x) => x.id_cliente !== c.id_cliente), c].sort((a, b) => a.nombre_cliente.localeCompare(b.nombre_cliente, "es"))); actualizarForm({ id_cliente: String(c.id_cliente) }); }} alClienteEliminado={async (id) => { setClientes((p) => p.filter((c) => String(c.id_cliente) !== String(id))); actualizarForm({ id_cliente: "" }); await cargarHistorial(); }} />
            <ResultadoCalculo form={form} calculo={calculo} mensajeError={mensajeError} ultimoGuardado={ultimoGuardado} idDescargandoPdf={idDescargandoPdf} alAbrirPlanos={() => setPestanaActiva("planos")} alDescargarPdf={manejarDescargarPdf} />
            <HistorialCalculos historial={historial} papelera={papelera} pestanaHistorial={pestanaHistorial} alCambiarPestana={(t) => { setPestanaHistorial(t); setAvisoHistorial(""); }} cargando={cargandoHistorial} error={errorHistorial} aviso={avisoHistorial} idDescargandoPdf={idDescargandoPdf} alActualizar={cargarHistorial} alVerPlano={(reg) => { setForm(mapearRegistroAFormulario(reg)); setPestanaActiva("planos"); window.scrollTo({ top: 0, behavior: "smooth" }); }} alDescargarPdf={manejarDescargarPdf} alMoverAPapelera={manejarMoverAPapelera} alRestaurar={manejarRestaurar} alEliminarDefinitivo={manejarEliminarDefinitivo} />
          </>
        )}
      </div>
    </div>
  );
}

export default FormularioCotizacion;
