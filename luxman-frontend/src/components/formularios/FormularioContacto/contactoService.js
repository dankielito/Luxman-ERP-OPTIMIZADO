import { URL_BASE } from '../../../api';

const URL_SOLICITUDES = `${URL_BASE}/api/solicitudes`;

export const TIPOS_EQUIPO = [
  'Tanque de almacenamiento',
  'Tanque con agitación',
  'Sistema de proceso',
  'Mesas y estructuras',
  'Otro / No estoy seguro',
];

export const FORMULARIO_CONTACTO_VACIO = {
  nombre: '',
  empresa: '',
  correo: '',
  telefono: '',
  tipo_equipo: '',
  mensaje: '',
};

/**
 * Parámetros de entrada: datos ({ nombre, empresa, correo, telefono, tipo_equipo, mensaje }).
 * Salida: Promesa con la respuesta JSON de /api/solicitudes ({ id_solicitud, folio }).
 */
export async function enviarSolicitudContacto(datos) {
  const payload = {
    nombre: (datos.nombre || '').trim(),
    empresa: (datos.empresa || '').trim(),
    correo: (datos.correo || '').trim(),
    telefono: (datos.telefono || '').trim(),
    tipo_equipo: datos.tipo_equipo || '',
    mensaje: (datos.mensaje || '').trim(),
  };

  try {
    const respuesta = await fetch(URL_SOLICITUDES, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!respuesta.ok) {
      const texto = await respuesta.text();
      throw new Error(texto || 'No se pudo enviar tu solicitud.');
    }

    const textoRespuesta = await respuesta.text();
    return textoRespuesta ? JSON.parse(textoRespuesta) : {};
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        'No pudimos conectar con el servidor. Intenta de nuevo o contáctanos por teléfono.'
      );
    }
    throw error;
  }
}
