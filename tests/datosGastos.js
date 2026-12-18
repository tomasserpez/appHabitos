/**
 * Datos inventados para probar el gestor de gastos: dos tarjetas, una compra en
 * cuotas, un resumen real, un sueldo, un aguinaldo y algunos movimientos.
 * No son datos reales de nadie.
 */
export function datosDeEjemplo() {
  return {
    Config: [
      { clave: 'inicio', valor: '2026-01' },
      { clave: 'tipoCambio', valor: 1000 },
      { clave: 'reservaComida', valor: 50000 },
      { clave: 'deudaInicial', valor: 100000 }
    ],
    Tarjetas: [
      { id: 't1', nombre: 'Tarjeta Uno', tem: 0.05, iva: 0.21, plan: 'maximo', consumoEstimado: 10000, diaCierre: 20, diaVto: 28, fijosDesde: '2026-02' },
      { id: 't2', nombre: 'Tarjeta Dos', tem: 0.03, iva: 0.21, plan: 'total', consumoEstimado: 0, diaCierre: 0, diaVto: 0, fijosDesde: '' }
    ],
    Resumenes: [
      { id: 'r1', tarjeta: 't1', periodo: '2026-03', cierre: '2026-02-20', vto: '2026-03-05', totalArs: 80000, totalUsd: 10, minimo: 8000, plan: '' }
    ],
    Cuotas: [
      { id: 'c1', tarjeta: 't1', fecha: '2026-01-10', detalle: 'merpago*Heladera', categoria: 'Hogar', monto: 20000, moneda: 'ARS', cantidad: 6, primerPeriodo: '2026-02', primerNumero: 1, totalCuotas: 6 }
    ],
    Movimientos: [
      { id: 'abcdefghij1', fecha: '2026-02-03', tipo: 'gasto', categoria: 'Supermercado', detalle: 'Super', medio: 'Efectivo', tarjeta: '', monto: 12000, moneda: 'ARS', periodo: '', mes: '2026-02', fijoId: '' },
      { id: 'abcdefghij2', fecha: '2026-02-05', tipo: 'ingreso', categoria: '', detalle: 'Sueldo', medio: 'Débito/Transferencia', tarjeta: '', monto: 400000, moneda: 'ARS', periodo: '', mes: '2026-02', fijoId: 'sueldo' },
      { id: 'abcdefghij3', fecha: '2026-02-06', tipo: 'gasto', categoria: 'Ocio', detalle: 'Cine', medio: 't1', tarjeta: 't1', monto: 9000, moneda: 'ARS', periodo: '2026-03', mes: '2026-02', fijoId: '' },
      { id: 'abcdefghij4', fecha: '2026-03-01', tipo: 'pago', categoria: '', detalle: '', medio: 'Débito/Transferencia', tarjeta: 't1', monto: 30000, moneda: 'ARS', periodo: '2026-03', mes: '2026-03', fijoId: '' }
    ],
    CambiosFijos: [
      { id: 'k1', fijoId: 'alquiler', desde: '2026-04', monto: 150000, moneda: 'ARS' },
      { id: 'k2', fijoId: '_reserva', desde: '2026-05', monto: 60000, moneda: 'ARS' }
    ],
    Fijos: [
      { id: 'sueldo', nombre: 'Sueldo', tipo: 'ingreso', monto: 400000, moneda: 'ARS', medio: 'Débito/Transferencia', categoria: '', activo: 'SI', soloMes: '', nota: '' },
      { id: 'aguinaldo', nombre: 'Aguinaldo', tipo: 'ingreso', monto: 200000, moneda: 'ARS', medio: 'Débito/Transferencia', categoria: '', activo: 'SI', soloMes: '2026-06', nota: '' },
      { id: 'alquiler', nombre: 'Alquiler', tipo: 'gasto', monto: 120000, moneda: 'ARS', medio: 'Débito/Transferencia', categoria: 'Hogar', activo: 'SI', soloMes: '', nota: '' },
      { id: 'stream', nombre: 'Streaming', tipo: 'gasto', monto: 10, moneda: 'USD', medio: 't1', categoria: 'Suscripciones', activo: 'SI', soloMes: '', nota: 'Confirmar monto' }
    ]
  }
}
