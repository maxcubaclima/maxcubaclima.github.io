import { randomUUID } from 'node:crypto';

const DATABASE_ID = '6b1432cd000d1582012d';
const TABLE_ID = '6b1a08a30027ba1ad3ce';
const OWNER_USER_ID = '6b1472a000137aac0ad5';
const ALLOWED_ORIGIN = 'https://maxcubaclima.github.io';

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': ALLOWED_ORIGIN,
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'Content-Type',
      'vary': 'Origin',
      'cache-control': 'no-store'
    }
  });
}

export default async ({ req, log, error }) => {
  const origin = req.headers?.origin || '';

  if (origin && origin !== ALLOWED_ORIGIN) {
    return json({ ok: false, message: 'Origen no permitido.' }, 403);
  }

  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'access-control-allow-origin': ALLOWED_ORIGIN,
        'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': 'Content-Type',
        'vary': 'Origin'
      }
    });
  }

  if (req.method !== 'POST') {
    return json({ ok: false, message: 'Método no permitido.' }, 405);
  }

  // Appwrite injects a short-lived function API key in this request header.
  const apiKey = req.headers?.['x-appwrite-key'];
  const projectId = process.env.APPWRITE_FUNCTION_PROJECT_ID;
  const endpoint = (process.env.APPWRITE_FUNCTION_API_ENDPOINT || 'https://nyc.cloud.appwrite.io/v1').replace(/\/$/, '');

  if (!apiKey || !projectId) {
    error('Falta la clave temporal de ejecución o el ID del proyecto.');
    return json({ ok: false, message: 'La función no está configurada correctamente.' }, 500);
  }

  let input;
  try {
    input = req.bodyJson;
    if (typeof input === 'string') input = JSON.parse(input);
    if (!input && req.bodyRaw) input = JSON.parse(req.bodyRaw);
  } catch {
    return json({ ok: false, message: 'Envía los datos en formato JSON.' }, 400);
  }

  const nombre = typeof input?.nombre === 'string' ? input.nombre.trim() : '';
  const comentario = typeof input?.comentario === 'string' ? input.comentario.trim() : '';
  const puntuacion = Number(input?.puntuacion);

  if (nombre.length < 2 || nombre.length > 40) {
    return json({ ok: false, message: 'El nombre debe tener entre 2 y 40 caracteres.' }, 400);
  }
  if (comentario.length < 5 || comentario.length > 1000) {
    return json({ ok: false, message: 'El comentario debe tener entre 5 y 1000 caracteres.' }, 400);
  }
  if (!Number.isInteger(puntuacion) || puntuacion < 1 || puntuacion > 5) {
    return json({ ok: false, message: 'La puntuación debe ser un número del 1 al 5.' }, 400);
  }

  const url = `${endpoint}/tablesdb/${DATABASE_ID}/tables/${TABLE_ID}/rows`;
  const payload = {
    rowId: randomUUID().replaceAll('-', ''),
    data: {
      nombre,
      comentario,
      puntuacion,
      estado: 'pendiente',
      fecha: new Date().toISOString()
    },
    permissions: [
      `read("user:${OWNER_USER_ID}")`,
      `update("user:${OWNER_USER_ID}")`,
      `delete("user:${OWNER_USER_ID}")`
    ]
  };

  try {
    const result = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-appwrite-project': projectId,
        'x-appwrite-key': apiKey
      },
      body: JSON.stringify(payload)
    });

    if (!result.ok) {
      const details = await result.text();
      error(`Appwrite createRow failed (${result.status}): ${details}`);
      return json({ ok: false, message: 'No se pudo guardar la opinión. Inténtalo más tarde.' }, 502);
    }

    log('Opinión recibida y guardada como pendiente de aprobación.');
    return json({ ok: true, message: 'Gracias. Tu opinión quedó pendiente de revisión.' }, 201);
  } catch (e) {
    error(`Error al enviar opinión: ${e?.message || 'unknown error'}`);
    return json({ ok: false, message: 'No se pudo enviar la opinión. Inténtalo más tarde.' }, 500);
  }
};
