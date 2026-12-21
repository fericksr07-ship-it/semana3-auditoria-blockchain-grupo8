import { ABI_SOLICITUD, denegar, enteroDecimal, mismaDireccion, contieneSecretos,
  hashRegistro, claveEvento } from './utilidades.mjs';

/** T4. Completar según el contrato de precios del caso. */
export function evaluarOraculo(lote, politica, ahora) {
  if (!lote || typeof lote !== 'object' || lote.activo !== politica.activo || !Array.isArray(lote.fuentes))
    return denegar('ACTIVO');
  if (!Number.isSafeInteger(ahora)) return denegar('TIEMPO');

  let spot;
  try { spot = enteroDecimal(lote.spot); } catch { return denegar('PRECIO'); }
  if (spot === 0n) return denegar('PRECIO');

  const ids = new Set();
  const grupos = new Set();
  const precios = [];
  for (const f of lote.fuentes) {
    if (!f || typeof f.id !== 'string' || !Object.hasOwn(politica.fuentes, f.id) || ids.has(f.id))
      return denegar('FUENTE');
    ids.add(f.id);
    grupos.add(politica.fuentes[f.id]);
    if (f.decimales !== politica.decimales) return denegar('DECIMALES');
    if (!Number.isSafeInteger(f.actualizado) || f.actualizado <= 0 ||
        f.actualizado > ahora || ahora - f.actualizado > politica.edadMaxima) return denegar('VIGENCIA');
    let precio;
    try { precio = enteroDecimal(f.precio); } catch { return denegar('PRECIO'); }
    if (precio === 0n) return denegar('PRECIO');
    precios.push(precio);
  }

  if (precios.length === 0 || grupos.size < politica.minimoFuentes) return denegar('QUORUM');

  const menor = precios.reduce((a, b) => (a < b ? a : b));
  const mayor = precios.reduce((a, b) => (a > b ? a : b));
  const bps = BigInt(politica.desviacionBps);
  if ((mayor - menor) * 10000n > menor * bps) return denegar('DESACUERDO');

  const referencia = precios.reduce((a, b) => a + b, 0n) / BigInt(precios.length);
  const diferencia = spot > referencia ? spot - referencia : referencia - spot;
  if (diferencia * 10000n > referencia * bps) return denegar('DESVIACION');

  return { permitido: true, codigo: 'OK', precioReferencia: referencia.toString() };
}

/** T5. Decodificar y validar la solicitud antes de cualquier firma. */
export function validarSolicitud(solicitud, politica, ahora) {
  const s = solicitud;
  const p = politica;
  if (!s || typeof s !== 'object' || Array.isArray(s)) return denegar('ESTRUCTURA');
  if (contieneSecretos(s)) return denegar('SECRETOS');
  if (s.origen !== p.origen) return denegar('ORIGEN');
  if (s.chainId !== p.chainId) return denegar('RED');
  if (!mismaDireccion(s.cuenta, p.cuenta)) return denegar('CUENTA');
  if (!Number.isSafeInteger(s.vence) || !Number.isSafeInteger(ahora) || s.vence <= ahora) return denegar('VENCIDA');
  if (typeof s.nonce !== 'string' || s.nonce === '' || (p.noncesUsados ?? []).includes(s.nonce)) return denegar('NONCE');
  const haciaBoveda = mismaDireccion(s.destino, p.boveda);
  const haciaToken = mismaDireccion(s.destino, p.token);
  if (!haciaBoveda && !haciaToken) return denegar('DESTINO');

  let valor, llamada;
  try {
    valor = enteroDecimal(s.valor);
    if (typeof s.datos !== 'string') return denegar('DATOS');
    llamada = ABI_SOLICITUD.parseTransaction({ data: s.datos });
    if (!llamada) return denegar('DATOS');
    const recodificado = ABI_SOLICITUD.encodeFunctionData(llamada.fragment, llamada.args);
    if (recodificado.toLowerCase() !== s.datos.toLowerCase()) return denegar('DATOS');
  } catch { return denegar('DATOS'); }

  const accion = llamada.name;
  let cantidad = 0n;
  let spender = null;
  if (accion === 'approve') {
    if (!haciaToken) return denegar('ACCION');
    if (valor !== 0n) return denegar('VALOR');
    [spender, cantidad] = llamada.args;
    if (!mismaDireccion(spender, p.spender)) return denegar('SPENDER');
    if (cantidad === 0n || cantidad > BigInt(p.maximoAprobacion)) return denegar('APROBACION');
  } else if (accion === 'depositar') {
    if (!haciaBoveda) return denegar('ACCION');
    if (valor === 0n || valor > BigInt(p.maximoDeposito)) return denegar('VALOR');
    cantidad = valor;
  } else if (accion === 'retirarTodo') {
    if (!haciaBoveda) return denegar('ACCION');
    if (valor !== 0n) return denegar('VALOR');
  } else {
    return denegar('ACCION');
  }

  const i = s.intencion;
  if (!i || typeof i !== 'object' || i.accion !== accion) return denegar('INTENCION');
  try { if (enteroDecimal(i.cantidad) !== cantidad) return denegar('INTENCION'); } catch { return denegar('INTENCION'); }
  if (spender !== null) {
    if (!mismaDireccion(i.spender, spender)) return denegar('INTENCION');
  } else if (i.spender !== undefined && i.spender !== null) {
    return denegar('INTENCION');
  }

  return { permitido: true, codigo: 'OK', resumen: { red: s.chainId, cuenta: s.cuenta,
    destino: s.destino, accion, valorWei: valor.toString(), cantidad: cantidad.toString(), spender } };
}

/** T6. Clasificar, deduplicar y correlacionar eventos confirmados. */
export function clasificarEventos(eventos, politica) {
  const p = politica;
  const vacio = { procesados: 0, alertas: [], incidentes: [] };
  if (!Array.isArray(eventos)) return vacio;
  const vistos = new Set();
  const alertas = [];
  const cambios = Array.isArray(p.cambios) ? p.cambios : [];
  const ordenados = eventos
    .filter(e => e && typeof e === 'object' && Number.isSafeInteger(e.bloque) &&
      Number.isSafeInteger(e.logIndex) && typeof e.txHash === 'string')
    .sort((a, b) => a.bloque - b.bloque || a.logIndex - b.logIndex);

  for (const e of ordenados) {
    if (e.chainId !== p.chainId || !mismaDireccion(e.contrato, p.contrato)) continue;
    if (e.removed === true) continue;
    if (e.bloque > p.cabeza) continue;
    if (p.cabeza - e.bloque + 1 < p.confirmaciones) continue;
    const clave = claveEvento(e);
    if (vistos.has(clave)) continue;
    vistos.add(clave);

    let codigo, severidad;
    if (e.tipo === 'Pausa') {
      [codigo, severidad] = mismaDireccion(e.actor, p.pausador)
        ? ['PAUSA', 'MEDIA'] : ['PAUSA_NO_AUTORIZADA', 'CRITICA'];
    } else if (e.tipo === 'Actualizacion') {
      const aprobada = cambios.some(c => mismaDireccion(e.actor, c.actor) &&
        e.txHash.toLowerCase() === String(c.txHash).toLowerCase() &&
        e.bloque >= c.desde && e.bloque <= c.hasta);
      if (!aprobada) [codigo, severidad] = ['ACTUALIZACION_NO_APROBADA', 'CRITICA'];
    } else if (e.tipo === 'RolConcedido') {
      if (e.rol === 'ADMIN' && !mismaDireccion(e.actor, p.administrador)) [codigo, severidad] = ['ESCALAMIENTO', 'CRITICA'];
    } else if (e.tipo === 'Transferencia') {
      try {
        if (enteroDecimal(e.cantidad) > BigInt(p.umbralTransferencia)) [codigo, severidad] = ['TRANSFERENCIA_ALTA', 'ALTA'];
      } catch { }
    }
    if (codigo) {
      alertas.push({ clave, codigo, severidad, bloque: e.bloque, contrato: e.contrato,
        responsable: 'Equipo de respuesta', procedimiento: 'docs/RESPUESTA.md' });
    }
  }

  const incidentes = [];
  for (const a of alertas.filter(x => x.codigo === 'ACTUALIZACION_NO_APROBADA')) {
    const b = alertas.find(x => x.codigo === 'ESCALAMIENTO' && Math.abs(x.bloque - a.bloque) <= p.ventanaBloques);
    if (b) {
      incidentes.push({ severidad: 'CRITICA', evidencias: [a.clave, b.clave],
        accion: 'Preservar evidencia y solicitar pausa al responsable autorizado' });
    }
  }
  return { procesados: vistos.size, alertas, incidentes };
}

/** T7. Verificar secuencia y checkpoint externo de la bitácora. */
export function verificarBitacora(registros, checkpoint) {
  if (!Array.isArray(registros) || !checkpoint || registros.length !== checkpoint.cantidad)
    return { valida: false, codigo: 'LONGITUD' };
  let anterior = '0'.repeat(64);
  for (let i = 0; i < registros.length; i++) {
    const r = registros[i];
    try {
      if (!r || r.indice !== i || r.anterior !== anterior || r.hash !== hashRegistro(i, anterior, r.evento))
        return { valida: false, codigo: 'CADENA' };
    } catch { return { valida: false, codigo: 'CADENA' }; }
    anterior = r.hash;
  }
  if (anterior !== checkpoint.ultimoHash) return { valida: false, codigo: 'CHECKPOINT' };
  return { valida: true, codigo: 'OK' };
}
