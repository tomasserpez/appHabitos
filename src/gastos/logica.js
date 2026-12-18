/**
 * Cálculos del gestor de gastos (módulo de la pestaña Gastos).
 *
 * Todo opera sobre un objeto `db` con una lista por tabla: Config, Tarjetas,
 * Resumenes, Cuotas, Movimientos, Fijos y CambiosFijos (ver ESQUEMA). Son
 * funciones puras que no tocan IndexedDB ni el DOM, así se prueban con datos
 * inventados. Un "periodo" (AAAA-MM) es el mes en que VENCE un resumen de
 * tarjeta. Las fechas son texto AAAA-MM-DD y los meses AAAA-MM.
 */
export const ESQUEMA = {
  Config: ['clave', 'valor'],
  Tarjetas: ['id', 'nombre', 'tem', 'iva', 'plan', 'consumoEstimado', 'diaCierre', 'diaVto', 'fijosDesde'],
  Resumenes: ['id', 'tarjeta', 'periodo', 'cierre', 'vto', 'totalArs', 'totalUsd', 'minimo', 'plan'],
  Cuotas: ['id', 'tarjeta', 'fecha', 'detalle', 'categoria', 'monto', 'moneda', 'cantidad', 'primerPeriodo', 'primerNumero', 'totalCuotas'],
  Movimientos: ['id', 'fecha', 'tipo', 'categoria', 'detalle', 'medio', 'tarjeta', 'monto', 'moneda', 'periodo', 'mes', 'fijoId'],
  CambiosFijos: ['id', 'fijoId', 'desde', 'monto', 'moneda'],
  Fijos: ['id', 'nombre', 'tipo', 'monto', 'moneda', 'medio', 'categoria', 'activo', 'soloMes', 'nota']
};
export const COLUMNAS_NUMERICAS = ['tem', 'iva', 'consumoEstimado', 'diaCierre', 'diaVto', 'totalArs', 'totalUsd', 'minimo', 'monto', 'cantidad', 'primerNumero', 'totalCuotas'];
export const MEDIOS = ['Efectivo', 'Débito/Transferencia', 'Billetera'];
export const CATEGORIAS = ['Supermercado', 'Comida y delivery', 'Transporte', 'Compras', 'Suscripciones', 'Salud', 'Mascotas', 'Educación', 'Hogar', 'Servicios', 'Ocio', 'Otros'];
export const HORIZONTE = 48;

export function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
export function vacio(v) { return v === '' || v === null || v === undefined; }
export function r2(n) { return Math.round(n * 100) / 100; }
export function dos(n) { return (n < 10 ? '0' : '') + n; }
export function mesDe(fecha) { return String(fecha).slice(0, 7); }
export function sumarMes(ym, n) {
  var t = Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 + n;
  return Math.floor(t / 12) + '-' + dos(t % 12 + 1);
}
export function difMes(a, b) {
  return (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
}
export function config(db, clave) {
  var f = db.Config.filter(function (c) { return c.clave === clave; })[0];
  return f ? f.valor : '';
}
export function enPesos(db, monto, moneda) {
  return moneda === 'USD' ? num(monto) * num(config(db, 'tipoCambio')) : num(monto);
}
export function tarjetaPorId(db, id) { return db.Tarjetas.filter(function (t) { return t.id === id; })[0]; }
export function esTarjeta(db, medio) { return !!tarjetaPorId(db, medio); }
export function sumar(lista, f) { return lista.reduce(function (a, x) { return a + f(x); }, 0); }

/** Monto vigente de un fijo en un mes: el último cambio hecho desde ese mes o antes. */
export function fijoEn(db, x, mes) {
  var c = db.CambiosFijos.filter(function (k) { return k.fijoId === x.id && k.desde <= mes; })
    .sort(function (a, b) { return a.desde < b.desde ? -1 : 1; }).pop();
  return c ? { monto: num(c.monto), moneda: c.moneda } : { monto: num(x.monto), moneda: x.moneda };
}
export function pesosFijo(db, x, mes) { var v = fijoEn(db, x, mes); return enPesos(db, v.monto, v.moneda); }
/** Margen apartado para comida en un mes; los cambios rigen desde el mes en que se hacen. */
export function reservaEn(db, mes) { return fijoEn(db, { id: '_reserva', monto: config(db, 'reservaComida'), moneda: 'ARS' }, mes).monto; }

/* ---------- Fechas de resumen ---------- */

export function fechaDia(ym, dia) {
  var ultimo = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0)).getUTCDate();
  return ym + '-' + dos(Math.min(dia, ultimo));
}
/** Cierre y vencimiento cargados o, si faltan, estimados. */
export function fechasResumen(db, t, periodo) {
  var r = db.Resumenes.filter(function (x) { return x.tarjeta === t.id && x.periodo === periodo; })[0];
  var cierre, vto;
  if (num(t.diaCierre)) {
    cierre = fechaDia(periodo, num(t.diaCierre));
    vto = fechaDia(periodo, num(t.diaVto));
  } else {
    // Sin día fijo: último jueves del mes anterior y vencimiento 8 días después.
    var m = sumarMes(periodo, -1);
    var d = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0));
    while (d.getUTCDay() !== 4) d.setUTCDate(d.getUTCDate() - 1);
    cierre = d.toISOString().slice(0, 10);
    d.setUTCDate(d.getUTCDate() + 8);
    vto = d.toISOString().slice(0, 10);
  }
  var estimadas = !(r && r.cierre && r.vto);
  return { cierre: (r && r.cierre) || cierre, vto: (r && r.vto) || vto, estimadas: estimadas, resumen: r || null };
}
export function primerPeriodo(db, t) {
  var p = db.Resumenes.filter(function (r) { return r.tarjeta === t.id; }).map(function (r) { return r.periodo; });
  db.Cuotas.forEach(function (c) { if (c.tarjeta === t.id) p.push(c.primerPeriodo); });
  db.Movimientos.forEach(function (m) { if (m.tarjeta === t.id && m.periodo) p.push(m.periodo); });
  p.sort();
  return p[0] || mesDe(config(db, 'inicio'));
}
/** Resumen en el que entra una compra: el primero que cierra en esa fecha o después. */
export function periodoDeCompra(db, t, fecha) {
  var p = primerPeriodo(db, t);
  for (var i = 0; i < 240; i++, p = sumarMes(p, 1)) {
    if (fechasResumen(db, t, p).cierre >= fecha) return p;
  }
  return p;
}
/** Resumen al que corresponde un pago: el último ya cerrado en esa fecha. */
export function periodoDePago(db, t, fecha) {
  var p = primerPeriodo(db, t), ultimo = p;
  for (var i = 0; i < 240; i++, p = sumarMes(p, 1)) {
    if (fechasResumen(db, t, p).cierre > fecha) return ultimo;
    ultimo = p;
  }
  return ultimo;
}

/* ---------- Tarjetas y arrastre ---------- */

export function cuotasDelPeriodo(db, t, periodo) {
  return db.Cuotas.filter(function (c) {
    if (c.tarjeta !== t.id) return false;
    var i = difMes(c.primerPeriodo, periodo);
    return i >= 0 && i < num(c.cantidad);
  });
}
/** "maximo" paga lo que alcance y adelanta con lo que sobre; "alcanza" no adelanta. */
export function esMaximo(plan) { var p = String(plan).toLowerCase(); return p === 'maximo' || p === 'alcanza'; }
export function planAMonto(plan, total) {
  if (String(plan).toLowerCase() === 'total' || esMaximo(plan)) return total;
  if (vacio(plan)) return null;
  return Math.min(num(plan), total);
}
/**
 * Línea de tiempo de una tarjeta.
 * saldo anterior + consumos + cuotas + interés = total; total - pago = arrastre.
 * opciones.simularPago reemplaza el plan en todos los resúmenes no vencidos.
 */
export function lineaTarjeta(db, t, hoy, opciones) {
  opciones = opciones || {};
  var pagos = opciones.pagos || (opciones.simularPago === undefined ? planConjunto(db, hoy)[t.id] || {} : {});
  var filas = [], arrastre = 0;
  var p = primerPeriodo(db, t);
  var fin = opciones.hasta || sumarMes(mesDe(hoy), HORIZONTE);
  for (; p <= fin; p = sumarMes(p, 1)) {
    var f = fechasResumen(db, t, p), r = f.resumen;
    var movs = db.Movimientos.filter(function (m) { return m.tarjeta === t.id && m.periodo === p; });
    var consumos = sumar(movs.filter(function (m) { return m.tipo === 'gasto'; }), function (m) { return enPesos(db, m.monto, m.moneda); });
    var cuotas = sumar(cuotasDelPeriodo(db, t, p), function (c) { return enPesos(db, c.monto, c.moneda); });
    var fijos = 0;
    // Suscripciones y fijos con tarjeta: lo consumido un mes se paga en el resumen del mes siguiente.
    var consumo = sumarMes(p, -1);
    var detalleServicios = movs.filter(function (m) { return m.tipo === 'gasto' && m.fijoId; })
      .map(function (m) { return { nombre: m.detalle || m.categoria, monto: r2(enPesos(db, m.monto, m.moneda)) }; });
    if (t.fijosDesde && p >= t.fijosDesde) {
      db.Fijos.forEach(function (x) {
        if (x.activo !== 'SI' || x.tipo !== 'gasto' || x.medio !== t.id) return;
        if (x.soloMes && x.soloMes !== consumo) return;
        if (db.Movimientos.some(function (m) { return m.fijoId === x.id && (m.tarjeta === t.id ? m.periodo === p : m.mes === consumo); })) return;
        var valor = pesosFijo(db, x, consumo);
        fijos += valor;
        if (valor) detalleServicios.push({ nombre: x.nombre, monto: r2(valor) });
      });
    }
    var otros = f.cierre >= hoy && t.fijosDesde && p >= t.fijosDesde ? num(t.consumoEstimado) : 0;
    var interes = arrastre > 0 ? arrastre * num(t.tem) * (1 + num(t.iva)) : 0;
    var estimado = arrastre + consumos + cuotas + fijos + otros + interes;
    var tieneReal = !!r && !(vacio(r.totalArs) && vacio(r.totalUsd));
    var total = tieneReal ? num(r.totalArs) + enPesos(db, r.totalUsd, 'USD') : estimado;
    var pagado = sumar(movs.filter(function (m) { return m.tipo === 'pago'; }), function (m) { return enPesos(db, m.monto, m.moneda); });
    var vencido = f.vto < hoy;
    var plan = r && !vacio(r.plan) ? r.plan : t.plan;
    if (opciones.simularPago !== undefined && !vencido) plan = opciones.simularPago;
    var previsto = vencido ? null : planAMonto(plan, total);
    var pago = previsto === null ? pagado : Math.max(pagado, previsto);
    if (!vencido && pagos[p] !== undefined) pago = pagos[p];
    var anterior = arrastre;
    arrastre = total - pago;
    if (Math.abs(arrastre) < 1) arrastre = 0;
    filas.push({
      servicios: r2(sumar(detalleServicios, function (x) { return x.monto; })), detalleServicios: detalleServicios,
      periodo: p, cierre: f.cierre, vto: f.vto, fechasEstimadas: f.estimadas,
      anterior: r2(anterior), consumos: r2(consumos), cuotas: r2(cuotas), fijos: r2(fijos), otros: r2(otros),
      interes: r2(tieneReal ? 0 : interes), estimado: r2(estimado), total: r2(total), real: tieneReal,
      ajuste: r2(tieneReal && estimado ? total - estimado : 0), pagado: r2(pagado), pago: r2(pago),
      planDefinido: previsto !== null, maximo: !vencido && esMaximo(plan), planTotal: String(plan).toLowerCase() === 'total', vencido: vencido, arrastre: r2(arrastre),
      totalArs: r ? r.totalArs : '', totalUsd: r ? r.totalUsd : '', minimo: r && !vacio(r.minimo) ? r.minimo : '', plan: r ? r.plan : ''
    });
  }
  return filas;
}
/** Cuotas de una tarjeta que se facturan después del resumen `periodo`. */
export function cuotasDespues(db, idTarjeta, periodo) {
  return sumar(db.Cuotas.filter(function (c) { return c.tarjeta === idTarjeta; }), function (c) {
    var quedan = Math.min(num(c.cantidad), difMes(periodo, sumarMes(c.primerPeriodo, num(c.cantidad) - 1)));
    return quedan > 0 ? quedan * enPesos(db, c.monto, c.moneda) : 0;
  });
}
/**
 * Cuando una tarjeta tiene plan "maximo", cada mes la plata disponible se reparte así:
 * 1) las tarjetas con otro plan pagan lo suyo; 2) las "maximo" pagan su resumen hasta donde alcance;
 * 3) lo que sobra adelanta cuotas futuras, en el orden de la hoja Tarjetas.
 * Se calcula mes a mes porque cada pago cambia el resumen siguiente.
 */
export function planConjunto(db, hoy) {
  var usaMaximo = db.Tarjetas.some(function (t) { return esMaximo(t.plan); }) ||
    db.Resumenes.some(function (r) { return esMaximo(r.plan); });
  if (!usaMaximo) return {};
  if (db._cache && db._cache.plan) return db._cache.plan;
  var pagos = {}, anterior = 0, fin = sumarMes(mesDe(hoy), HORIZONTE);
  var adelantar = db.Tarjetas.concat(db.Resumenes).some(function (t) { return String(t.plan).toLowerCase() === 'maximo'; });
  db.Tarjetas.forEach(function (t) { pagos[t.id] = {}; });
  var armar = function (m) {
    return db.Tarjetas.map(function (t) { return { t: t, filas: lineaTarjeta(db, t, hoy, { pagos: pagos[t.id], hasta: m }) }; });
  };
  for (var m = mesDe(config(db, 'inicio')); m <= fin; m = sumarMes(m, 1)) {
    var lineas = armar(m);
    var libre = flujoDelMes(db, m, lineas, anterior).antesDeTarjetas;
    var items = lineas.map(function (l) {
      return { id: l.t.id, f: l.filas.filter(function (x) { return x.periodo === m; })[0] };
    }).filter(function (i) { return i.f; });
    items.forEach(function (i) { if (!i.f.maximo) { i.pago = i.f.pago; libre -= i.pago; } });
    items.forEach(function (i) {
      if (!i.f.maximo) return;
      i.pago = r2(Math.min(Math.max(libre, i.f.pagado), Math.max(i.f.total, i.f.pagado)));
      libre -= i.pago;
    });
    items.forEach(function (i) {
      var adelantable = !i.f.vencido && (i.f.maximo || i.f.planTotal);
      if (!adelantable) return;
      var tope = adelantar ? Math.max(i.f.total + cuotasDespues(db, i.id, m), 0) : 0;
      var extra = r2(Math.min(Math.max(libre, 0), Math.max(tope - i.pago, 0)));
      i.pago = r2(i.pago + extra);
      libre -= extra;
      pagos[i.id][m] = i.pago;
    });
    anterior = r2(libre);
  }
  if (db._cache) db._cache.plan = pagos;
  return pagos;
}
/** Deuda = lo impago del resumen vigente (sin gastos que todavía no ocurrieron) + cuotas sin facturar. */
export function deudaTarjeta(db, t, hoy) {
  var filas = lineaTarjeta(db, t, hoy);
  var actual = filas.filter(function (f) { return f.vto >= hoy; })[0] || filas[filas.length - 1];
  var finCuotas = '';
  db.Cuotas.forEach(function (c) {
    if (c.tarjeta !== t.id) return;
    var ultima = sumarMes(c.primerPeriodo, num(c.cantidad) - 1);
    if (ultima > actual.periodo && ultima > finCuotas) finCuotas = ultima;
  });
  var futuras = cuotasDespues(db, t.id, actual.periodo);
  var proyectado = actual.real ? 0 : actual.fijos + actual.otros;
  // Negativo = pagaste por adelantado: se descuenta de las cuotas que faltan.
  var neto = actual.total - proyectado - actual.pagado;
  var saldo = Math.max(neto, 0), cuotas = Math.max(futuras + Math.min(neto, 0), 0);
  return { saldoResumen: r2(saldo), arrastrado: r2(Math.max(actual.anterior, 0)), cuotasPendientes: r2(cuotas), deuda: r2(saldo + cuotas), finCuotas: finCuotas, actual: actual };
}
/** ¿En qué mes deja de arrastrarse saldo si se paga `monto` por resumen? */
export function simularPago(db, idTarjeta, monto, hoy) {
  var t = tarjetaPorId(db, idTarjeta);
  if (!t) throw new Error('Tarjeta desconocida');
  var filas = lineaTarjeta(db, t, hoy, { simularPago: monto }).filter(function (f) { return !f.vencido; });
  var interes = 0, libre = '', meses = 0;
  for (var i = 0; i < filas.length; i++) {
    interes += filas[i].real ? 0 : filas[i].interes;
    if (filas[i].arrastre <= 0) { libre = filas[i].periodo; meses = i + 1; break; }
  }
  return { libre: libre, meses: meses, interes: r2(libre ? interes : 0), filas: filas.slice(0, libre ? Math.max(meses, 6) : 12) };
}

/* ---------- Simulador: ¿cuánto puedo pagar este mes? ---------- */

/**
 * entradas (todas opcionales; si faltan se usan los datos cargados):
 *   ingresos (sin aguinaldo), aguinaldo, efectivo (gastos extra sin tarjeta), consumoTarjeta (compras nuevas del mes)
 */
export function simularMes(db, idTarjeta, mes, entradas, hoy) {
  var t = tarjetaPorId(db, idTarjeta);
  exigir(t, 'Tarjeta desconocida');
  var filas = lineaTarjeta(db, t, hoy);
  var fila = filas.filter(function (f) { return f.periodo === mes; })[0];
  exigir(fila, 'No hay resumen de ' + t.nombre + ' para ese mes');
  var siguiente = filas[filas.indexOf(fila) + 1];
  var flujo = flujoMes(db, mes, hoy);
  var deAguinaldo = function (x) { return x.fijoId === 'aguinaldo' && x.mes === mes && x.tipo === 'ingreso'; };
  var cobrado = db.Movimientos.filter(deAguinaldo);
  var fijoAg = db.Fijos.filter(function (x) { return x.id === 'aguinaldo' && x.activo === 'SI' && (!x.soloMes || x.soloMes === mes); })[0];
  var agDatos = cobrado.length ? sumar(cobrado, function (m) { return enPesos(db, m.monto, m.moneda); }) : fijoAg ? pesosFijo(db, fijoAg, mes) : 0;
  // Compras sin cuotas del último resumen que tenga consumos cargados.
  var consumoPrevio = 0;
  for (var i = filas.indexOf(fila); i >= 0 && !consumoPrevio; i--) {
    var p = filas[i].periodo;
    consumoPrevio = sumar(db.Movimientos.filter(function (m) {
      return m.tarjeta === t.id && m.periodo === p && m.tipo === 'gasto' && !/\(cuota \d+ de \d+\)/.test(m.detalle);
    }), function (m) { return enPesos(db, m.monto, m.moneda); });
  }
  var usar = function (v, porDefecto) {
    if (vacio(v)) return r2(porDefecto);
    exigir(isFinite(Number(v)) && Number(v) >= 0, 'Hay un número que no es válido');
    return Number(v);
  };
  var e = entradas || {};
  var r = {
    tarjeta: t.id, mes: mes,
    ingresos: usar(e.ingresos, flujo.ingresosCobrados + flujo.ingresosPendientes - agDatos),
    aguinaldo: usar(e.aguinaldo, agDatos),
    efectivo: usar(e.efectivo, 0),
    consumoTarjeta: usar(e.consumoTarjeta, consumoPrevio),
    sobranteAnterior: flujo.sobranteAnterior,
    gastos: r2(flujo.gastado + flujo.fijosPendientes + flujo.comidaPendiente),
    comidaPendiente: flujo.comidaPendiente,
    otrasTarjetas: r2(sumar(flujo.tarjetas.filter(function (x) { return x.id !== t.id; }), function (x) { return x.pago - x.adelanto; })),
    total: fila.total, real: fila.real, vto: fila.vto, pagado: fila.pagado
  };
  var plata = r.sobranteAnterior + r.ingresos + r.aguinaldo - r.gastos - r.efectivo - r.otrasTarjetas;
  var tope = Math.max(r.total, 0);
  var entre = function (v) { return r2(Math.min(Math.max(v, r.pagado), Math.max(tope, r.pagado))); };
  r.pagoMaximo = entre(plata);
  r.pagoSinAguinaldo = entre(plata - r.aguinaldo);
  r.faltante = r2(Math.max(r.pagado - plata, 0));
  r.sobra = r2(Math.max(plata - r.pagoMaximo, 0));
  r.pendiente = r2(Math.max(r.total - r.pagoMaximo, 0));
  r.interes = r2(r.pendiente * num(t.tem) * (1 + num(t.iva)));
  r.proximo = siguiente ? {
    periodo: siguiente.periodo, vto: siguiente.vto, cuotas: siguiente.cuotas,
    total: r2(r.pendiente + r.interes + siguiente.cuotas + r.consumoTarjeta)
  } : null;
  var ultima = 0;
  db.Cuotas.forEach(function (c) {
    if (c.tarjeta !== t.id) return;
    var quedan = Math.min(num(c.cantidad), difMes(mes, sumarMes(c.primerPeriodo, num(c.cantidad) - 1)));
    if (quedan > 0) ultima += quedan * enPesos(db, c.monto, c.moneda);
  });
  r.cuotasPendientes = r2(ultima);
  r.deudaDespues = r2(r.pendiente + r.cuotasPendientes);
  return r;
}

/* ---------- Proyección de la deuda ---------- */

/**
 * Deuda al terminar cada mes = resúmenes sin pagar (arrastre) + cuotas que faltan facturar.
 * Supone los ingresos y fijos cargados (con sus cambios por mes) y los pagos según el plan.
 */
/** Nombre legible de una compra en cuotas (sin los prefijos del banco). */
export function nombreCuota(texto) {
  var s = String(texto || '').replace(/^merpago\*/i, '').replace(/\s*\(no visibles[^)]*\)/i, '').trim().toLowerCase();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Compra';
}
/** Cuotas que se cobran después del resumen vigente, con el mes del último pago. */
export function cuotasPorPagar(db, hoy) {
  var lista = [];
  db.Tarjetas.forEach(function (t) {
    var actual = deudaTarjeta(db, t, hoy).actual.periodo;
    db.Cuotas.forEach(function (c) {
      if (c.tarjeta !== t.id) return;
      var ultima = sumarMes(c.primerPeriodo, num(c.cantidad) - 1);
      var quedan = Math.min(num(c.cantidad), difMes(actual, ultima));
      if (quedan <= 0) return;
      var valor = enPesos(db, c.monto, c.moneda);
      lista.push({ nombre: nombreCuota(c.detalle || c.categoria), tarjeta: t.nombre, quedan: quedan, valor: r2(valor),
        resta: r2(valor * quedan), ultima: ultima, vto: fechasResumen(db, t, ultima).vto });
    });
  });
  return lista.sort(function (a, b) { return a.ultima < b.ultima ? -1 : a.ultima > b.ultima ? 1 : b.valor - a.valor; });
}
export function proyeccionDeuda(db, hoy) {
  var propio = !db._cache;
  if (propio) db._cache = {};
  try {
    var lineas = db.Tarjetas.map(function (t) { return { t: t, filas: lineaTarjeta(db, t, hoy) }; });
    var meses = [], anterior = 0, interesAcumulado = 0;
    var m = mesDe(config(db, 'inicio'));
    for (var i = 0; i < 36; i++, m = sumarMes(m, 1)) {
      var f = flujoDelMes(db, m, lineas, anterior);
      anterior = f.disponible;
      // Por tarjeta: un arrastre negativo (adelanto) descuenta de sus cuotas pendientes.
      var deuda = 0, arrastre = 0;
      db.Tarjetas.forEach(function (t) {
        var fila = f.tarjetas.filter(function (x) { return x.id === t.id; })[0];
        var saldo = fila ? fila.arrastre : 0;
        deuda += Math.max(saldo + cuotasDespues(db, t.id, m), 0);
        arrastre += Math.max(saldo, 0);
      });
      var interes = sumar(f.tarjetas, function (t) { return t.interes; });
      interesAcumulado += interes;
      meses.push({
        servicios: r2(sumar(f.tarjetas, function (t) { return t.servicios; })),
        mes: m, ingresos: r2(f.ingresosCobrados + f.ingresosPendientes), pagado: f.pagoTarjetas,
        arrastre: r2(arrastre), cuotas: r2(deuda - arrastre), deuda: r2(deuda), interes: r2(interes),
        adelanto: r2(sumar(f.tarjetas, function (t) { return t.adelanto; })), sobrante: f.disponible
      });
    }
    // Primer mes desde el cual el valor queda en cero.
    var desdeCero = function (campo) {
      var libre = '';
      for (var j = meses.length - 1; j >= 0 && meses[j][campo] < 1; j--) libre = meses[j].mes;
      return libre;
    };
    var libre = desdeCero('deuda');
    // Referencia: en qué mes se termina si no se adelanta nada (última cuota o último saldo).
    var sinAdelantar = '';
    db.Tarjetas.forEach(function (t) {
      var fin = deudaTarjeta(db, t, hoy).finCuotas;
      if (fin > sinAdelantar) sinAdelantar = fin;
    });
    var hasta = 6;
    meses.forEach(function (x, j) { if (x.mes === libre) hasta = Math.max(hasta, j + 1); });
    if (!libre) hasta = 18;
    var visibles = meses.slice(0, Math.min(hasta, 24));
    return {
      deudaHoy: r2(sumar(db.Tarjetas, function (t) { return deudaTarjeta(db, t, hoy).deuda; })),
      // Ahorro: lo que queda libre cada mes y el total juntado, durante 13 meses.
      ahorro: meses.slice(0, 13).map(function (x, i) {
        return { mes: x.mes, delMes: r2(x.sobrante - (i ? meses[i - 1].sobrante : 0)), total: x.sobrante };
      }),
      libre: libre, sinAdelantar: sinAdelantar, cuotas: cuotasPorPagar(db, hoy),
      interes: r2(sumar(visibles, function (x) { return x.interes; })), meses: visibles
    };
  } finally {
    if (propio) delete db._cache;
  }
}

/* ---------- Plata del mes ---------- */

/** Mes en el que cuenta un registro: lo anotado antes de empezar entra en el primer mes. */
export function mesDeFlujo(db, mes) { var inicio = mesDe(config(db, 'inicio')); return mes < inicio ? inicio : mes; }
export function cargadoEnApp(m) { return String(m.id).length > 8; }
/** Lo anotado desde la app en un mes, con cualquier medio de pago. */
/** Con deTarjeta: las compras con tarjeta que se pagan en el resumen de ese mes, aunque se hayan hecho antes. */
export function misGastos(db, mes, deTarjeta) {
  var nombre = function (m) { return m.detalle || m.categoria || (m.tipo === 'pago' ? 'Pago de tarjeta' : 'Ingreso'); };
  var uno = function (tabla, m, monto) {
    var t = tarjetaPorId(db, m.tarjeta);
    var periodo = tabla === 'Cuotas' ? m.primerPeriodo : m.periodo;
    return { tabla: tabla, id: m.id, fecha: m.fecha, nombre: nombre(m), categoria: m.categoria || '', tipo: m.tipo || 'gasto',
      monto: monto, moneda: m.moneda, medio: t ? t.nombre : m.medio, cuotas: tabla === 'Cuotas' ? num(m.cantidad) : 1,
      sePagaEn: t && m.tipo !== 'pago' ? periodo : '' };
  };
  var del = function (m) {
    if (!cargadoEnApp(m)) return false;
    if (!deTarjeta) return mesDeFlujo(db, mesDe(m.fecha)) === mes;
    return !!m.tarjeta && (m.tipo || 'gasto') === 'gasto' && (m.primerPeriodo || m.periodo) === mes;
  };
  // Más nuevo primero: con la misma fecha, lo último que se anotó va arriba.
  return db.Movimientos.filter(del).map(function (m) { return uno('Movimientos', m, m.monto); })
    .concat(db.Cuotas.filter(del).map(function (c) { return uno('Cuotas', c, r2(num(c.monto) * num(c.cantidad))); }))
    .map(function (x, i) { x.orden = i; return x; })
    .sort(function (a, b) { return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : b.orden - a.orden; });
}
export function flujoMes(db, mes, hoy) {
  var lineas = db.Tarjetas.map(function (t) { return { t: t, filas: lineaTarjeta(db, t, hoy) }; });
  // Se arranca en cero el mes de inicio; desde ahí el sobrante (o faltante) pasa al mes siguiente.
  var anterior = 0;
  for (var m = mesDe(config(db, 'inicio')); m < mes; m = sumarMes(m, 1)) anterior = flujoDelMes(db, m, lineas, anterior).disponible;
  return flujoDelMes(db, mes, lineas, anterior);
}
/** Gastos fijos de un mes: sin tarjeta, o con tarjeta (que se pagan en el resumen siguiente). */
export function listaFijos(db, mes, conTarjeta) {
  return db.Fijos.filter(function (x) {
    return x.activo === 'SI' && x.tipo === 'gasto' && esTarjeta(db, x.medio) === conTarjeta && (!x.soloMes || x.soloMes === mes);
  }).map(function (x) {
    var v = fijoEn(db, x, mes);
    var pagos = db.Movimientos.filter(function (m) {
      return m.fijoId === x.id && (m.tarjeta ? m.periodo === sumarMes(mes, 1) : mesDeFlujo(db, m.mes) === mes);
    });
    var t = tarjetaPorId(db, x.medio);
    return { id: x.id, nombre: x.nombre, monto: v.monto, moneda: v.moneda, pesos: r2(enPesos(db, v.monto, v.moneda)),
      tarjeta: t ? t.nombre : '', medio: x.medio, categoria: x.categoria,
      pagado: pagos.length ? r2(sumar(pagos, function (m) { return enPesos(db, m.monto, m.moneda); })) : null,
      ids: pagos.map(function (m) { return m.id; }) };
  }).filter(function (x) { return x.monto || x.pagado !== null; })
    .sort(function (a, b) { return b.pesos - a.pesos; });
}
export function flujoDelMes(db, mes, lineas, anterior) {
  var proyectar = mes >= mesDe(config(db, 'inicio'));
  var delMes = db.Movimientos.filter(function (m) {
    return (m.tarjeta || !m.mes ? m.mes : mesDeFlujo(db, m.mes)) === mes;
  });
  var ingresos = delMes.filter(function (m) { return m.tipo === 'ingreso'; });
  var gastos = delMes.filter(function (m) { return m.tipo === 'gasto' && !m.tarjeta; });
  var previstos = db.Fijos.filter(function (x) {
    return proyectar && x.activo === 'SI' && (!x.soloMes || x.soloMes === mes);
  });
  var cubierto = function (x) {
    return db.Movimientos.some(function (m) { return m.fijoId === x.id && (m.tarjeta ? m.mes : mesDeFlujo(db, m.mes)) === mes; });
  };
  var ingresosPendientes = previstos.filter(function (x) { return x.tipo === 'ingreso' && !cubierto(x); });
  var fijosPendientes = previstos.filter(function (x) { return x.tipo === 'gasto' && !esTarjeta(db, x.medio) && !cubierto(x); });
  var tarjetas = lineas.map(function (l) {
    var t = l.t, f = l.filas.filter(function (x) { return x.periodo === mes; })[0];
    return f ? { id: t.id, nombre: t.nombre, vto: f.vto, total: f.total, pago: f.pago, pagado: f.pagado,
      servicios: r2(Math.min(f.servicios, Math.max(f.pago, 0))), detalleServicios: f.detalleServicios,
      periodo: f.periodo, cierre: f.cierre, totalArs: f.totalArs, totalUsd: f.totalUsd, minimo: f.minimo, plan: f.plan,
      arrastre: f.arrastre, maximo: f.maximo, adelanto: r2(Math.max(Math.max(-f.arrastre, 0) - Math.max(-f.anterior, 0), 0)), anterior: f.anterior, consumos: f.consumos, cuotas: f.cuotas, fijos: f.fijos, otros: f.otros, interes: f.interes, real: f.real, planDefinido: f.planDefinido, vencido: f.vencido } : null;
  }).filter(Boolean);
  var peso = function (m) { return enPesos(db, m.monto, m.moneda); };
  // Plata del día a día (comida e imprevistos): todo gasto sin tarjeta que no es un fijo la va consumiendo.
  var delDia = function (m) { return !m.fijoId; };
  var comido = sumar(gastos.filter(delDia), peso);
  var previsto = function (x) { return pesosFijo(db, x, mes); };
  // Lo que entra sin ser sueldo ni aguinaldo (aportes, devoluciones) se suma a la plata para comida.
  var comidaExtra = sumar(ingresos.filter(function (m) { return !m.fijoId; }), peso);
  var comidaPendiente = proyectar ? Math.max(reservaEn(db, mes) + comidaExtra - comido, 0) : 0;
  var r = {
    mes: mes,
    comidaPendiente: r2(comidaPendiente), comidaExtra: r2(comidaExtra),
    comidaGastada: r2(comido),
    fijosPagados: r2(sumar(gastos.filter(function (m) { return m.fijoId; }), peso)),
    sobranteAnterior: r2(anterior),
    ingresosCobrados: r2(sumar(ingresos, peso)),
    ingresosPendientes: r2(sumar(ingresosPendientes, previsto)),
    gastado: r2(sumar(gastos, peso)),
    fijosPendientes: r2(sumar(fijosPendientes, previsto)),
    detalleIngresos: ingresos.map(function (m) { return { nombre: m.detalle || 'Ingreso', monto: r2(peso(m)), cobrado: true }; })
      .concat(ingresosPendientes.map(function (x) { return { nombre: x.nombre, monto: r2(previsto(x)), cobrado: false }; }))
      .filter(function (x) { return x.monto; }),
    fijosLista: listaFijos(db, mes, false),
    suscripciones: listaFijos(db, mes, true),
    misGastos: misGastos(db, mes),
    comprasTarjeta: misGastos(db, mes, true),
    tarjetas: tarjetas
  };
  r.antesDeTarjetas = r2(r.sobranteAnterior + r.ingresosCobrados + r.ingresosPendientes - r.gastado - r.fijosPendientes - r.comidaPendiente);
  r.pagoTarjetas = r2(sumar(tarjetas, function (t) { return t.pago; }));
  r.disponible = r2(r.antesDeTarjetas - r.pagoTarjetas);
  // Por categoría: todo lo consumido en el mes, con cualquier medio.
  var cat = {};
  var anotar = function (c, v) { cat[c || 'Otros'] = (cat[c || 'Otros'] || 0) + v; };
  delMes.forEach(function (m) { if (m.tipo === 'gasto') anotar(m.categoria, peso(m)); });
  db.Cuotas.forEach(function (c) { if (mesDe(c.fecha) === mes) anotar(c.categoria, enPesos(db, c.monto, c.moneda) * num(c.cantidad)); });
  r.categorias = Object.keys(cat).map(function (k) { return { nombre: k, monto: r2(cat[k]) }; })
    .sort(function (a, b) { return b.monto - a.monto; });
  return r;
}

export function avisos(db, hoy) {
  var a = [];
  db.Tarjetas.forEach(function (t) {
    lineaTarjeta(db, t, hoy).forEach(function (f) {
      if (f.real || f.total <= 0) return;
      if (f.cierre < hoy && f.vto >= hoy) a.push(t.nombre + ': el resumen que vence el ' + fechaCorta(f.vto) + ' ya cerró. Cargá el total real cuando lo veas.');
    });
    var d = deudaTarjeta(db, t, hoy);
    if (d.actual.total > 0 && !d.actual.planDefinido) a.push(t.nombre + ': definí cuánto pensás pagar; hasta entonces el disponible no descuenta ese pago.');
  });
  var sinMonto = db.Fijos.filter(function (x) { return x.activo === 'SI' && !fijoEn(db, x, x.soloMes || mesDe(hoy)).monto && !db.CambiosFijos.some(function (k) { return k.fijoId === x.id; }); }).map(function (x) { return x.nombre; });
  if (sinMonto.length) a.push('Sin monto cargado: ' + sinMonto.join(', ') + '.');
  return a;
}
export function fechaCorta(f) { return f.slice(8, 10) + '/' + f.slice(5, 7); }

/** Todo lo que muestra la pantalla. */
export function armarEstado(db, mes, hoy) {
  db._cache = {}; // evita recalcular los pagos máximos varias veces en la misma consulta
  try { return estadoCalculado(db, mes, hoy); } finally { delete db._cache; }
}
export function estadoCalculado(db, mes, hoy) {
  var inicio = mesDe(config(db, 'inicio'));
  mes = mes || (mesDe(hoy) > inicio ? mesDe(hoy) : inicio);
  var tarjetas = db.Tarjetas.map(function (t) {
    var d = deudaTarjeta(db, t, hoy);
    var filas = lineaTarjeta(db, t, hoy).filter(function (f) { return f.periodo >= sumarMes(d.actual.periodo, -1); }).slice(0, 8);
    return { id: t.id, nombre: t.nombre, fijosDesde: t.fijosDesde, plan: t.plan, consumoEstimado: t.consumoEstimado, tem: t.tem, iva: t.iva, deuda: d, filas: filas };
  });
  return {
    hoy: hoy, mes: mes, tipoCambio: config(db, 'tipoCambio'), reservaComida: reservaEn(db, mes), previstos: previstosPendientes(db, hoy), medios: MEDIOS, categorias: CATEGORIAS,
    panelHoy: panelHoy(db, tarjetas, hoy),
    deudaCierre: proyeccionDeuda(db, hoy).meses.filter(function (x) { return x.mes === mes; })[0] || null,
    tarjetas: tarjetas, deudaTotal: r2(sumar(tarjetas, function (t) { return t.deuda.deuda; })),
    consumosTotal: r2(sumar(tarjetas, function (t) { return t.deuda.saldoResumen; })),
    cuotasTotal: r2(sumar(tarjetas, function (t) { return t.deuda.cuotasPendientes; })),
    flujo: flujoMes(db, mes, hoy), avisos: avisos(db, hoy),
    fijos: db.Fijos.map(function (x) {
      var pago = db.Movimientos.filter(function (m) {
        return m.fijoId === x.id && (m.tarjeta ? m.periodo === sumarMes(mes, 1) : m.mes === mes);
      })[0];
      var copia = {};
      for (var k in x) copia[k] = x[k];
      var vigente = fijoEn(db, x, mes);
      copia.monto = vigente.monto; copia.moneda = vigente.moneda;
      var luego = db.CambiosFijos.filter(function (k) { return k.fijoId === x.id && k.desde > mes; })
        .sort(function (a, b) { return a.desde < b.desde ? -1 : 1; })[0];
      copia.proximoCambio = luego ? { desde: luego.desde, monto: luego.monto, moneda: luego.moneda } : null;
      copia.registrado = pago ? { monto: pago.monto, moneda: pago.moneda } : null;
      return copia;
    }),
    ultimos: db.Movimientos.map(function (m) { return { tabla: 'Movimientos', id: m.id, fecha: m.fecha, tipo: m.tipo, detalle: m.detalle || m.categoria, medio: m.tipo === 'pago' ? m.tarjeta : m.medio, monto: m.monto, moneda: m.moneda, cuotas: 1 }; })
      .concat(db.Cuotas.map(function (c) { return { tabla: 'Cuotas', id: c.id, fecha: c.fecha, tipo: 'gasto', detalle: c.detalle || c.categoria, medio: c.tarjeta, monto: c.monto, moneda: c.moneda, cuotas: c.cantidad }; }))
      .sort(function (a, b) { return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0; }).slice(0, 40)
  };
}

/* ---------- Pantalla "Hoy" ---------- */

export const ATAJOS_BASE = [
  ['Supermercado', 'Supermercado'], ['Delivery', 'Comida y delivery'], ['Kiosco', 'Comida y delivery'],
  ['Transporte', 'Transporte'], ['Farmacia', 'Salud'], ['Mascotas', 'Mascotas']
];
/** Botones de carga rápida: primero lo que más se repite en la app, después los básicos. */
export function atajos(db) {
  // Los registros cargados desde la app tienen identificadores largos; los iniciales, cortos.
  var propios = db.Movimientos.filter(function (m) { return m.tipo === 'gasto' && !m.fijoId && String(m.id).length > 8; });
  var veces = {};
  propios.forEach(function (m) {
    if (!m.detalle) return;
    var k = String(m.detalle).trim().toLowerCase();
    veces[k] = veces[k] || { n: 0 };
    veces[k] = { n: veces[k].n + 1, nombre: String(m.detalle).trim(), categoria: m.categoria, medio: m.medio };
  });
  var lista = Object.keys(veces).map(function (k) { return veces[k]; }).filter(function (x) { return x.n >= 2; })
    .sort(function (a, b) { return b.n - a.n; }).slice(0, 4);
  ATAJOS_BASE.forEach(function (b) {
    if (lista.some(function (x) { return x.nombre.toLowerCase() === b[0].toLowerCase(); })) return;
    var ultimo = propios.filter(function (m) { return m.categoria === b[1]; }).pop();
    lista.push({ nombre: b[0], categoria: b[1], medio: ultimo ? ultimo.medio : 'Débito/Transferencia' });
  });
  return lista.slice(0, 8).map(function (x) { return { nombre: x.nombre, categoria: x.categoria, medio: x.medio }; });
}
export function diasEntre(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 86400000); }
/** Cobros y pagos previstos todavía sin registrar, para vincularlos al cargarlos. */
export function previstosPendientes(db, hoy) {
  var inicio = mesDe(config(db, 'inicio'));
  var mes = mesDe(hoy) > inicio ? mesDe(hoy) : inicio;
  var lista = [];
  db.Fijos.forEach(function (x) {
    if (x.activo !== 'SI') return;
    // El aguinaldo se cobra un mes antes del mes en que se usa: también se ofrece.
    var m = x.soloMes && x.tipo === 'ingreso' && x.soloMes === sumarMes(mes, 1) ? x.soloMes : mes;
    if (x.soloMes && x.soloMes !== m) return;
    var tarj = esTarjeta(db, x.medio);
    var ya = db.Movimientos.some(function (k) {
      return k.fijoId === x.id && (tarj && k.tarjeta ? k.periodo === sumarMes(m, 1) : k.mes === m);
    });
    var v = fijoEn(db, x, m);
    if (ya || !v.monto) return;
    lista.push({ id: x.id, nombre: x.nombre, tipo: x.tipo, monto: v.monto, moneda: v.moneda, medio: x.medio, categoria: x.categoria, mes: m });
  });
  return lista;
}
export function panelHoy(db, tarjetas, hoy) {
  var inicio = mesDe(config(db, 'inicio'));
  var mes = mesDe(hoy) > inicio ? mesDe(hoy) : inicio;
  var f = flujoMes(db, mes, hoy);
  var reserva = reservaEn(db, mes);
  var ultimoDia = Number(fechaDia(mes, 31).slice(8));
  var dias = mesDe(hoy) === mes ? ultimoDia - Number(hoy.slice(8)) + 1 : ultimoDia;
  var base = reserva;
  reserva = r2(base + f.comidaExtra);
  var queda = r2(reserva - f.comidaGastada);
  var proximos = [];
  tarjetas.forEach(function (t) {
    t.filas.forEach(function (r) {
      var falta = r2(r.total - r.pagado);
      if (r.vto >= hoy && falta >= 1) proximos.push({ nombre: t.nombre, vto: r.vto, dias: diasEntre(hoy, r.vto), monto: falta, estimado: !r.real });
    });
  });
  proximos.sort(function (a, b) { return a.vto < b.vto ? -1 : 1; });
  var actual = r2(sumar(tarjetas, function (t) { return t.deuda.deuda; }));
  var inicial = num(config(db, 'deudaInicial')) || actual;
  var cargados = db.Movimientos.filter(function (m) { return m.fecha === hoy && String(m.id).length > 8; }).length +
    db.Cuotas.filter(function (c) { return c.fecha === hoy && String(c.id).length > 8; }).length;
  return {
    mes: mes, enCurso: mesDe(hoy) === mes,
    comida: { reserva: reserva, base: base, extra: f.comidaExtra, gastado: f.comidaGastada, queda: queda, dias: dias, porDia: r2(Math.max(queda, 0) / dias) },
    deuda: { inicial: inicial, actual: actual, pagado: r2(inicial - actual), avance: inicial ? Math.min(Math.max((inicial - actual) / inicial, 0), 1) : 0, libre: proyeccionDeuda(db, hoy).libre },
    vencimiento: proximos[0] || null,
    cargadosHoy: cargados,
    ultimosMios: misGastos(db, mes).slice(0, 5),
    atajos: atajos(db)
  };
}

/* ---------- Cambios ---------- */

export function exigir(cond, mensaje) { if (!cond) throw new Error(mensaje); }
export function nuevoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
export function fechaValida(f) {
  return /^\d{4}-\d{2}-\d{2}$/.test(f) && !isNaN(Date.parse(f)) && new Date(f).toISOString().slice(0, 10) === f;
}
export function montoOpcional(v, nombre) {
  if (vacio(v)) return '';
  exigir(isFinite(Number(v)) && Number(v) >= 0, nombre + ' no es un número válido');
  return Number(v);
}
export function planValido(v) {
  if (vacio(v)) return '';
  if (String(v).toLowerCase() === 'total' || esMaximo(v)) return String(v).toLowerCase();
  return montoOpcional(v, 'El pago previsto');
}
/** Modifica `db` y devuelve los nombres de las tablas cambiadas. */
export function aplicarCambio(db, accion, d) {
  if (accion === 'agregar') {
    var monto = Number(d.monto);
    exigir(monto > 0 && isFinite(monto), 'Ingresá un monto mayor a cero');
    exigir(fechaValida(d.fecha), 'Fecha inválida');
    exigir(['gasto', 'ingreso', 'pago'].indexOf(d.tipo) >= 0, 'Tipo inválido');
    var moneda = d.moneda === 'USD' ? 'USD' : 'ARS';
    var t = tarjetaPorId(db, d.tipo === 'pago' ? d.tarjeta : d.medio);
    if (d.tipo === 'pago') exigir(t, 'Elegí la tarjeta que pagaste');
    else exigir(t || MEDIOS.indexOf(d.medio) >= 0, 'Elegí un medio de pago');
    exigir(!(d.tipo === 'ingreso' && t), 'Un ingreso no puede entrar a una tarjeta');
    var cuotas = Math.floor(num(d.cuotas)) || 1;
    exigir(cuotas >= 1 && cuotas <= 60, 'Cantidad de cuotas inválida');
    if (t && d.tipo === 'gasto' && cuotas > 1) {
      // En la pantalla se ingresa el total de la compra; se guarda el valor de cada cuota.
      db.Cuotas.push({ id: nuevoId(), tarjeta: t.id, fecha: d.fecha, detalle: d.detalle || '', categoria: d.categoria || 'Otros',
        monto: r2(monto / cuotas), moneda: moneda, cantidad: cuotas, primerPeriodo: periodoDeCompra(db, t, d.fecha), primerNumero: 1, totalCuotas: cuotas });
      return ['Cuotas'];
    }
    var periodo = '';
    if (t) periodo = d.periodo || (d.tipo === 'pago' ? periodoDePago(db, t, d.fecha) : periodoDeCompra(db, t, d.fecha));
    db.Movimientos.push({
      id: nuevoId(), fecha: d.fecha, tipo: d.tipo,
      categoria: d.tipo === 'gasto' ? d.categoria || 'Otros' : '',
      detalle: d.detalle || '', medio: d.medio || 'Débito/Transferencia', tarjeta: t ? t.id : '',
      monto: monto, moneda: moneda, periodo: periodo, mes: d.mes || mesDe(d.fecha), fijoId: d.fijoId || ''
    });
    return ['Movimientos'];
  }
  if (accion === 'borrar') {
    exigir(d.tabla === 'Movimientos' || d.tabla === 'Cuotas', 'No se puede borrar de esa tabla');
    var antes = db[d.tabla].length;
    db[d.tabla] = db[d.tabla].filter(function (x) { return x.id !== d.id; });
    exigir(db[d.tabla].length < antes, 'Ese registro ya no existe');
    return [d.tabla];
  }
  if (accion === 'borrarVarios') {
    exigir(d.ids && d.ids.length, 'Nada para desmarcar');
    var quitados = 0;
    ['Movimientos', 'Cuotas'].forEach(function (tabla) {
      var n = db[tabla].length;
      db[tabla] = db[tabla].filter(function (x) { return d.ids.indexOf(x.id) < 0; });
      quitados += n - db[tabla].length;
    });
    exigir(quitados, 'Ese registro ya no existe');
    return ['Movimientos', 'Cuotas'];
  }
  if (accion === 'resumen') {
    var tj = tarjetaPorId(db, d.tarjeta);
    exigir(tj && /^\d{4}-\d{2}$/.test(d.periodo), 'Resumen inválido');
    exigir(fechaValida(d.cierre) && fechaValida(d.vto) && d.cierre < d.vto, 'Revisá las fechas: el cierre va antes del vencimiento');
    var r = db.Resumenes.filter(function (x) { return x.tarjeta === d.tarjeta && x.periodo === d.periodo; })[0];
    if (!r) { r = { id: nuevoId(), tarjeta: d.tarjeta, periodo: d.periodo, minimo: '' }; db.Resumenes.push(r); }
    r.cierre = d.cierre; r.vto = d.vto;
    r.totalArs = montoOpcional(d.totalArs, 'El total en pesos');
    r.totalUsd = montoOpcional(d.totalUsd, 'El total en dólares');
    r.plan = planValido(d.plan);
    if (d.minimo !== undefined) r.minimo = montoOpcional(d.minimo, 'El pago mínimo');
    return ['Resumenes'];
  }
  if (accion === 'tarjeta') {
    // Sin `id` se crea una tarjeta nueva; con `id` se edita la existente.
    var c = d.id ? tarjetaPorId(db, d.id) : null;
    if (d.id) exigir(c, 'Tarjeta desconocida');
    else {
      exigir(String(d.nombre || '').trim(), 'Poné un nombre');
      c = { id: nuevoId(), nombre: '', tem: 0, iva: 0.21, plan: '', consumoEstimado: 0, diaCierre: 0, diaVto: 0, fijosDesde: '' };
      db.Tarjetas.push(c);
    }
    if (d.nombre !== undefined) { exigir(String(d.nombre).trim(), 'Poné un nombre'); c.nombre = String(d.nombre).trim(); }
    if (d.tem !== undefined) c.tem = num(montoOpcional(d.tem, 'La TEM'));
    if (d.iva !== undefined) c.iva = num(montoOpcional(d.iva, 'El IVA'));
    ['diaCierre', 'diaVto'].forEach(function (k) {
      if (d[k] === undefined) return;
      var dia = vacio(d[k]) ? 0 : Number(d[k]);
      exigir(Number.isInteger(dia) && dia >= 0 && dia <= 31, 'El día de ' + (k === 'diaCierre' ? 'cierre' : 'vencimiento') + ' tiene que estar entre 1 y 31');
      c[k] = dia;
    });
    if (d.fijosDesde !== undefined) {
      exigir(vacio(d.fijosDesde) || /^\d{4}-\d{2}$/.test(d.fijosDesde), 'Mes inválido');
      c.fijosDesde = d.fijosDesde;
    }
    c.plan = planValido(d.plan);
    c.consumoEstimado = num(montoOpcional(d.consumoEstimado, 'El consumo estimado'));
    return ['Tarjetas'];
  }
  if (accion === 'fijo') {
    exigir(d.nombre, 'Poné un nombre');
    var x = db.Fijos.filter(function (f) { return f.id === d.id; })[0];
    var nuevo = !x;
    if (nuevo) { x = { id: nuevoId(), soloMes: '', nota: '', monto: 0, moneda: 'ARS' }; db.Fijos.push(x); }
    exigir(MEDIOS.indexOf(d.medio) >= 0 || esTarjeta(db, d.medio), 'Elegí un medio de pago');
    x.nombre = d.nombre; x.tipo = d.tipo === 'ingreso' ? 'ingreso' : 'gasto';
    exigir(!(x.tipo === 'ingreso' && esTarjeta(db, d.medio)), 'Un ingreso no puede entrar a una tarjeta');
    x.medio = d.medio; x.categoria = d.categoria || 'Otros'; x.activo = d.activo === 'NO' ? 'NO' : 'SI';
    if (d.nota !== undefined) x.nota = d.nota;
    // El monto de un fijo existente solo cambia con "montoFijo", para no alterar meses anteriores.
    if (!nuevo) return ['Fijos'];
    var inicial = num(montoOpcional(d.monto, 'El monto')), mon = d.moneda === 'USD' ? 'USD' : 'ARS';
    x.moneda = mon;
    if (d.desde) db.CambiosFijos.push({ id: nuevoId(), fijoId: x.id, desde: d.desde, monto: inicial, moneda: mon });
    else x.monto = inicial;
    return ['Fijos', 'CambiosFijos'];
  }
  if (accion === 'tipoCambio') {
    exigir(Number(d.valor) > 0, 'Tipo de cambio inválido');
    db.Config.filter(function (k) { return k.clave === 'tipoCambio'; })[0].valor = Number(d.valor);
    return ['Config'];
  }
  if (accion === 'reservaComida') {
    var valor = num(montoOpcional(d.valor, 'La reserva para comida'));
    if (d.desde) {
      exigir(/^\d{4}-\d{2}$/.test(d.desde), 'Mes inválido');
      db.CambiosFijos = db.CambiosFijos.filter(function (c) { return !(c.fijoId === '_reserva' && c.desde === d.desde); });
      db.CambiosFijos.push({ id: nuevoId(), fijoId: '_reserva', desde: d.desde, monto: valor, moneda: 'ARS' });
      return ['CambiosFijos'];
    }
    var k = db.Config.filter(function (c) { return c.clave === 'reservaComida'; })[0];
    if (k) k.valor = valor; else db.Config.push({ clave: 'reservaComida', valor: valor });
    return ['Config'];
  }
  if (accion === 'montoFijo') {
    var fx2 = db.Fijos.filter(function (f) { return f.id === d.id; })[0];
    exigir(fx2 && /^\d{4}-\d{2}$/.test(d.desde), 'Fijo o mes inválido');
    exigir(!vacio(d.monto), 'Poné el monto nuevo');
    var nuevoMonto = montoOpcional(d.monto, 'El monto');
    var despues = sumarMes(d.desde, 1), previo = fijoEn(db, fx2, despues);
    var hayDespues = db.CambiosFijos.some(function (k) { return k.fijoId === d.id && k.desde === despues; });
    if (d.soloEsteMes && !hayDespues) db.CambiosFijos.push({ id: nuevoId(), fijoId: d.id, desde: despues, monto: previo.monto, moneda: previo.moneda });
    db.CambiosFijos = db.CambiosFijos.filter(function (k) { return !(k.fijoId === d.id && k.desde === d.desde); });
    db.CambiosFijos.push({ id: nuevoId(), fijoId: d.id, desde: d.desde, monto: nuevoMonto, moneda: d.moneda === 'USD' ? 'USD' : 'ARS' });
    return ['CambiosFijos'];
  }
  if (accion === 'planResumen') {
    var tp = tarjetaPorId(db, d.tarjeta);
    exigir(tp && /^\d{4}-\d{2}$/.test(d.periodo), 'Resumen inválido');
    var rp = db.Resumenes.filter(function (x) { return x.tarjeta === d.tarjeta && x.periodo === d.periodo; })[0];
    if (!rp) {
      var fx = fechasResumen(db, tp, d.periodo);
      rp = { id: nuevoId(), tarjeta: d.tarjeta, periodo: d.periodo, cierre: fx.cierre, vto: fx.vto, totalArs: '', totalUsd: '', minimo: '' };
      db.Resumenes.push(rp);
    }
    rp.plan = planValido(d.plan);
    return ['Resumenes'];
  }
  throw new Error('Acción desconocida');
}

