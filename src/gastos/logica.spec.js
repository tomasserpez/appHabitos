import { describe, it, expect } from 'vitest'
import { datosDeEjemplo } from '../../tests/datosGastos.js'
import { dbEnBlanco } from './basedatos.js'
import * as L from './logica.js'

const HOY = '2026-03-10'
const db = () => datosDeEjemplo()

describe('fechas y montos', () => {
  it('sumarMes y difMes cruzan el cambio de año', () => {
    expect(L.sumarMes('2026-11', 3)).toBe('2027-02')
    expect(L.sumarMes('2026-01', -1)).toBe('2025-12')
    expect(L.difMes('2026-11', '2027-02')).toBe(3)
  })
  it('fechaDia respeta el último día del mes', () => {
    expect(L.fechaDia('2026-02', 31)).toBe('2026-02-28')
    expect(L.fechaDia('2026-03', 5)).toBe('2026-03-05')
  })
  it('num, vacio, r2 y enPesos', () => {
    expect(L.num('x')).toBe(0)
    expect(L.num('12')).toBe(12)
    expect(L.vacio('')).toBe(true)
    expect(L.vacio(0)).toBe(false)
    expect(L.r2(1.005 * 100)).toBe(100.5)
    expect(L.enPesos(db(), 10, 'USD')).toBe(10000)
    expect(L.enPesos(db(), 10, 'ARS')).toBe(10)
  })
})

describe('fijos y reserva', () => {
  it('el monto de un fijo es el del último cambio que ya rige', () => {
    const d = db()
    const alquiler = d.Fijos.find((f) => f.id === 'alquiler')
    expect(L.fijoEn(d, alquiler, '2026-03').monto).toBe(120000)
    expect(L.fijoEn(d, alquiler, '2026-04').monto).toBe(150000)
    expect(L.pesosFijo(d, d.Fijos.find((f) => f.id === 'stream'), '2026-03')).toBe(10000)
  })
  it('la reserva para comida cambia desde el mes indicado', () => {
    expect(L.reservaEn(db(), '2026-04')).toBe(50000)
    expect(L.reservaEn(db(), '2026-05')).toBe(60000)
  })
})

describe('fechas de resumen', () => {
  it('usa las cargadas, o las estima por el día de cierre o por el último jueves', () => {
    const d = db()
    const [t1, t2] = d.Tarjetas
    expect(L.fechasResumen(d, t1, '2026-03')).toMatchObject({ cierre: '2026-02-20', vto: '2026-03-05', estimadas: false })
    expect(L.fechasResumen(d, t1, '2026-04')).toMatchObject({ cierre: '2026-04-20', vto: '2026-04-28', estimadas: true })
    // Último jueves de marzo de 2026 = 26/03 y vencimiento 8 días después.
    expect(L.fechasResumen(d, t2, '2026-04')).toMatchObject({ cierre: '2026-03-26', vto: '2026-04-03', estimadas: true })
  })
  it('una compra entra en el primer resumen que cierra ese día o después; un pago, en el último ya cerrado', () => {
    const d = db()
    const t1 = d.Tarjetas[0]
    expect(L.periodoDeCompra(d, t1, '2026-02-20')).toBe('2026-02')
    expect(L.periodoDeCompra(d, t1, '2026-02-21')).toBe('2026-04')
    expect(L.periodoDeCompra(d, t1, '2026-03-21')).toBe('2026-04')
    expect(L.periodoDePago(d, t1, '2026-03-10')).toBe('2026-03')
    expect(L.periodoDePago(d, t1, '2026-04-25')).toBe('2026-04')
  })
})

describe('tarjetas', () => {
  it('el resumen real reemplaza al estimado y el impago pasa al siguiente', () => {
    const d = db()
    const filas = L.lineaTarjeta(d, d.Tarjetas[0], HOY)
    const marzo = filas.find((f) => f.periodo === '2026-03')
    expect(marzo).toMatchObject({ real: true, total: 90000, pagado: 30000, vencido: true, arrastre: 60000 })
    const abril = filas.find((f) => f.periodo === '2026-04')
    expect(abril.anterior).toBe(marzo.arrastre)
    expect(abril).toMatchObject({ real: false, maximo: true })
    expect(abril.cuotas).toBe(20000)
  })
  it('las cuotas se reparten mes a mes y se cuentan las que faltan', () => {
    const d = db()
    expect(L.cuotasDelPeriodo(d, d.Tarjetas[0], '2026-03')).toHaveLength(1)
    expect(L.cuotasDelPeriodo(d, d.Tarjetas[0], '2026-08')).toHaveLength(0)
    expect(L.cuotasDespues(d, 't1', '2026-03')).toBe(80000)
    const lista = L.cuotasPorPagar(d, HOY)
    expect(lista).toHaveLength(1)
    expect(lista[0]).toMatchObject({ nombre: 'Heladera', tarjeta: 'Tarjeta Uno', ultima: '2026-07' })
  })
  it('la deuda suma el resumen vigente y las cuotas sin facturar', () => {
    const d = db()
    const r = L.deudaTarjeta(d, d.Tarjetas[0], HOY)
    expect(r.deuda).toBe(r.saldoResumen + r.cuotasPendientes)
    expect(r.finCuotas).toBe('2026-07')
  })
  it('simularPago dice cuándo se deja de arrastrar saldo', () => {
    const d = db()
    const chico = L.simularPago(d, 't2', 1, HOY)
    expect(chico.filas.length).toBeGreaterThan(0)
    expect(() => L.simularPago(d, 'nada', 100, HOY)).toThrow('Tarjeta desconocida')
  })
  it('planAMonto y esMaximo', () => {
    expect(L.esMaximo('Maximo')).toBe(true)
    expect(L.esMaximo('total')).toBe(false)
    expect(L.planAMonto('total', 500)).toBe(500)
    expect(L.planAMonto('', 500)).toBeNull()
    expect(L.planAMonto(200, 500)).toBe(200)
    expect(L.planAMonto(900, 500)).toBe(500)
  })
})

describe('plata del mes', () => {
  it('suma lo previsto que todavía no se cobró ni se pagó', () => {
    const f = L.flujoMes(db(), '2026-03', HOY)
    expect(f.ingresosCobrados).toBe(0)
    expect(f.ingresosPendientes).toBe(400000)
    expect(f.fijosPendientes).toBe(120000)
    expect(f.comidaPendiente).toBe(50000)
    expect(f.disponible).toBe(f.antesDeTarjetas - f.pagoTarjetas)
  })
  it('lo cobrado de un fijo reemplaza lo previsto', () => {
    const f = L.flujoMes(db(), '2026-02', HOY)
    expect(f.ingresosCobrados).toBe(400000)
    expect(f.ingresosPendientes).toBe(0)
    expect(f.gastado).toBe(12000)
  })
  it('agrupa lo gastado por categoría, con cualquier medio', () => {
    const cats = L.flujoMes(db(), '2026-02', HOY).categorias
    expect(cats.map((c) => [c.nombre, c.monto])).toEqual([['Supermercado', 12000], ['Ocio', 9000]])
  })
  it('un mes anterior al inicio no proyecta nada', () => {
    const f = L.flujoMes(db(), '2025-12', HOY)
    expect(f.ingresosPendientes).toBe(0)
    expect(f.comidaPendiente).toBe(0)
  })
  it('lista los fijos con su estado en el mes', () => {
    const l = L.listaFijos(db(), '2026-03', false)
    expect(l.map((x) => x.id)).toEqual(['alquiler'])
    expect(L.listaFijos(db(), '2026-03', true).map((x) => x.id)).toEqual(['stream'])
  })
  it('los gastos propios del mes salen de lo cargado desde la app (ids largos), el más nuevo primero', () => {
    expect(L.misGastos(db(), '2026-02').map((m) => m.nombre)).toEqual(['Cine', 'Sueldo', 'Super'])
    expect(L.misGastos(db(), '2026-03', true)[0]).toMatchObject({ nombre: 'Cine', medio: 'Tarjeta Uno', sePagaEn: '2026-03' })
  })
})

describe('estado, avisos y pantalla Hoy', () => {
  it('arma el estado completo del mes', () => {
    const e = L.armarEstado(db(), '2026-03', HOY)
    expect(e).toMatchObject({ hoy: HOY, mes: '2026-03', tipoCambio: 1000 })
    expect(e.tarjetas.map((t) => t.id)).toEqual(['t1', 't2'])
    expect(e.deudaTotal).toBe(e.consumosTotal + e.cuotasTotal)
    expect(e.panelHoy.comida).toMatchObject({ reserva: 50000, gastado: 0, queda: 50000, dias: 22 })
    expect(e.ultimos[0].fecha >= e.ultimos.at(-1).fecha).toBe(true)
    expect(e.fijos.find((f) => f.id === 'alquiler').proximoCambio).toEqual({ desde: '2026-04', monto: 150000, moneda: 'ARS' })
  })
  it('sin mes elegido usa el mes actual (o el de inicio si todavía no empezó)', () => {
    expect(L.armarEstado(db(), '', HOY).mes).toBe('2026-03')
    expect(L.armarEstado(db(), '', '2025-06-01').mes).toBe('2026-01')
  })
  it('avisa del resumen que ya cerró sin total real y de fijos sin monto', () => {
    const d = db()
    d.Resumenes = []
    d.Fijos.push({ id: 'gym', nombre: 'Gimnasio', tipo: 'gasto', monto: 0, moneda: 'ARS', medio: 'Efectivo', categoria: 'Otros', activo: 'SI', soloMes: '', nota: '' })
    const a = L.avisos(d, '2026-03-22')
    expect(a.some((x) => x.includes('ya cerró'))).toBe(true)
    expect(a.some((x) => x.includes('Sin monto cargado: Gimnasio'))).toBe(true)
  })
  it('previstosPendientes ofrece lo previsto que no se registró y el aguinaldo un mes antes', () => {
    const p = L.previstosPendientes(db(), '2026-05-10')
    expect(p.map((x) => x.id)).toContain('sueldo')
    expect(p.find((x) => x.id === 'aguinaldo')).toMatchObject({ mes: '2026-06' })
  })
  it('atajos: primero lo que se repite en la app, después los básicos', () => {
    const d = db()
    for (const i of [1, 2]) d.Movimientos.push({ id: `idlargo000${i}`, fecha: '2026-03-0' + i, tipo: 'gasto', categoria: 'Mascotas', detalle: 'Veterinaria', medio: 'Efectivo', tarjeta: '', monto: 1, moneda: 'ARS', periodo: '', mes: '2026-03', fijoId: '' })
    const a = L.atajos(d)
    expect(a[0]).toEqual({ nombre: 'Veterinaria', categoria: 'Mascotas', medio: 'Efectivo' })
    expect(a.map((x) => x.nombre)).toContain('Supermercado')
    expect(a.length).toBeLessThanOrEqual(8)
    expect(L.atajos(dbEnBlanco(HOY))).toHaveLength(6)
  })
})

describe('simulador y proyección', () => {
  it('simularMes calcula cuánto se puede pagar', () => {
    const r = L.simularMes(db(), 't1', '2026-04', {}, HOY)
    expect(r.pagoMaximo).toBeGreaterThanOrEqual(r.pagado)
    expect(r.pagoMaximo).toBeLessThanOrEqual(Math.max(r.total, r.pagado))
    expect(r.deudaDespues).toBe(r.pendiente + r.cuotasPendientes)
    const sin = L.simularMes(db(), 't1', '2026-04', { ingresos: 0, aguinaldo: 0, efectivo: 0, consumoTarjeta: 0 }, HOY)
    expect(sin.ingresos).toBe(0)
    expect(() => L.simularMes(db(), 't1', '2026-04', { ingresos: -5 }, HOY)).toThrow('no es válido')
    expect(() => L.simularMes(db(), 'nada', '2026-04', {}, HOY)).toThrow('Tarjeta desconocida')
  })
  it('proyeccionDeuda baja la deuda mes a mes', () => {
    const p = L.proyeccionDeuda(db(), HOY)
    expect(p.meses.length).toBeGreaterThanOrEqual(6)
    expect(p.deudaHoy).toBeGreaterThan(0)
    expect(p.ahorro).toHaveLength(13)
    expect(p.cuotas).toHaveLength(1)
    expect(p.meses[0].mes).toBe('2026-01')
  })
  it('sin tarjetas la deuda es cero', () => {
    const p = L.proyeccionDeuda(dbEnBlanco(HOY), HOY)
    expect(p.deudaHoy).toBe(0)
    expect(p.libre).not.toBe('')
  })
})

describe('aplicarCambio', () => {
  it('agrega un gasto sin tarjeta como movimiento', () => {
    const d = db()
    expect(L.aplicarCambio(d, 'agregar', { tipo: 'gasto', fecha: '2026-03-09', monto: 600, medio: 'Efectivo', categoria: 'Compras', detalle: 'Pan' })).toEqual(['Movimientos'])
    const m = d.Movimientos.at(-1)
    expect(m).toMatchObject({ tipo: 'gasto', monto: 600, mes: '2026-03', tarjeta: '', categoria: 'Compras', moneda: 'ARS' })
    expect(String(m.id).length).toBeGreaterThan(8)
  })
  it('un gasto con tarjeta lleva el resumen en que entra; en cuotas se guarda el valor de cada una', () => {
    const d = db()
    L.aplicarCambio(d, 'agregar', { tipo: 'gasto', fecha: '2026-03-09', monto: 300, medio: 't1', moneda: 'USD' })
    expect(d.Movimientos.at(-1)).toMatchObject({ tarjeta: 't1', periodo: '2026-04', moneda: 'USD' })
    expect(L.aplicarCambio(d, 'agregar', { tipo: 'gasto', fecha: '2026-03-09', monto: 600, medio: 't1', cuotas: 3, detalle: 'TV' })).toEqual(['Cuotas'])
    expect(d.Cuotas.at(-1)).toMatchObject({ monto: 200, cantidad: 3, primerPeriodo: '2026-04', totalCuotas: 3, categoria: 'Otros' })
  })
  it('un pago va al último resumen cerrado', () => {
    const d = db()
    L.aplicarCambio(d, 'agregar', { tipo: 'pago', fecha: '2026-03-10', monto: 500, tarjeta: 't1' })
    expect(d.Movimientos.at(-1)).toMatchObject({ tipo: 'pago', periodo: '2026-03', categoria: '' })
  })
  it('valida lo que se carga', () => {
    const d = db()
    const base = { tipo: 'gasto', fecha: '2026-03-09', monto: 10, medio: 'Efectivo' }
    expect(() => L.aplicarCambio(d, 'agregar', { ...base, monto: 0 })).toThrow('monto mayor a cero')
    expect(() => L.aplicarCambio(d, 'agregar', { ...base, fecha: '2026-02-31' })).toThrow('Fecha inválida')
    expect(() => L.aplicarCambio(d, 'agregar', { ...base, tipo: 'otro' })).toThrow('Tipo inválido')
    expect(() => L.aplicarCambio(d, 'agregar', { ...base, medio: 'Cripto' })).toThrow('medio de pago')
    expect(() => L.aplicarCambio(d, 'agregar', { ...base, tipo: 'pago', tarjeta: 'nada' })).toThrow('tarjeta que pagaste')
    expect(() => L.aplicarCambio(d, 'agregar', { ...base, tipo: 'ingreso', medio: 't1' })).toThrow('no puede entrar a una tarjeta')
    expect(() => L.aplicarCambio(d, 'agregar', { ...base, medio: 't1', cuotas: 99 })).toThrow('cuotas inválida')
    expect(() => L.aplicarCambio(d, 'nada', {})).toThrow('Acción desconocida')
  })
  it('borra registros sueltos o varios a la vez', () => {
    const d = db()
    expect(L.aplicarCambio(d, 'borrar', { tabla: 'Movimientos', id: 'abcdefghij1' })).toEqual(['Movimientos'])
    expect(d.Movimientos.some((m) => m.id === 'abcdefghij1')).toBe(false)
    expect(() => L.aplicarCambio(d, 'borrar', { tabla: 'Movimientos', id: 'abcdefghij1' })).toThrow('ya no existe')
    expect(() => L.aplicarCambio(d, 'borrar', { tabla: 'Fijos', id: 'sueldo' })).toThrow('No se puede borrar')
    L.aplicarCambio(d, 'borrarVarios', { ids: ['abcdefghij2', 'c1'] })
    expect(d.Cuotas).toHaveLength(0)
    expect(() => L.aplicarCambio(d, 'borrarVarios', { ids: [] })).toThrow('Nada para desmarcar')
    expect(() => L.aplicarCambio(d, 'borrarVarios', { ids: ['zzz'] })).toThrow('ya no existe')
  })
  it('carga el resumen real de una tarjeta y su plan de pago', () => {
    const d = db()
    L.aplicarCambio(d, 'resumen', { tarjeta: 't2', periodo: '2026-04', cierre: '2026-03-25', vto: '2026-04-05', totalArs: '1000', totalUsd: '', plan: '5000' })
    expect(d.Resumenes.at(-1)).toMatchObject({ tarjeta: 't2', totalArs: 1000, totalUsd: '', plan: 5000 })
    expect(() => L.aplicarCambio(d, 'resumen', { tarjeta: 't2', periodo: '2026-04', cierre: '2026-04-06', vto: '2026-04-05' })).toThrow('cierre va antes')
    expect(() => L.aplicarCambio(d, 'resumen', { tarjeta: 'nada', periodo: '2026-04' })).toThrow('Resumen inválido')
    L.aplicarCambio(d, 'planResumen', { tarjeta: 't2', periodo: '2026-06', plan: 'maximo' })
    expect(d.Resumenes.at(-1)).toMatchObject({ periodo: '2026-06', plan: 'maximo' })
    expect(() => L.aplicarCambio(d, 'planResumen', { tarjeta: 't2', periodo: '2026-06', plan: 'abc' })).toThrow('no es un número válido')
  })
  it('cambia el plan de una tarjeta, el tipo de cambio y la reserva', () => {
    const d = db()
    L.aplicarCambio(d, 'tarjeta', { id: 't1', plan: 'total', consumoEstimado: 3 })
    expect(d.Tarjetas[0]).toMatchObject({ plan: 'total', consumoEstimado: 3 })
    expect(() => L.aplicarCambio(d, 'tarjeta', { id: 'nada' })).toThrow('Tarjeta desconocida')
    L.aplicarCambio(d, 'tarjeta', { id: 't1', nombre: ' Nueva ', tem: 0.07, iva: 0.1, diaCierre: 15, diaVto: '', fijosDesde: '2026-05' })
    expect(d.Tarjetas[0]).toMatchObject({ nombre: 'Nueva', tem: 0.07, iva: 0.1, diaCierre: 15, diaVto: 0, fijosDesde: '2026-05' })
    expect(() => L.aplicarCambio(d, 'tarjeta', { id: 't1', diaCierre: 40 })).toThrow('cierre tiene que estar')
    expect(() => L.aplicarCambio(d, 'tarjeta', { id: 't1', diaVto: 2.5 })).toThrow('vencimiento tiene que estar')
    expect(() => L.aplicarCambio(d, 'tarjeta', { id: 't1', fijosDesde: 'mayo' })).toThrow('Mes inválido')
    expect(() => L.aplicarCambio(d, 'tarjeta', { id: 't1', nombre: ' ' })).toThrow('Poné un nombre')
    expect(() => L.aplicarCambio(d, 'tarjeta', { nombre: '' })).toThrow('Poné un nombre')
    L.aplicarCambio(d, 'tarjeta', { nombre: 'Tercera', tem: 0.04, diaCierre: 10, diaVto: 20, plan: 'total' })
    expect(d.Tarjetas.at(-1)).toMatchObject({ nombre: 'Tercera', tem: 0.04, iva: 0.21, plan: 'total', diaCierre: 10, diaVto: 20 })
    expect(d.Tarjetas).toHaveLength(3)
    L.aplicarCambio(d, 'tipoCambio', { valor: 1200 })
    expect(L.config(d, 'tipoCambio')).toBe(1200)
    expect(() => L.aplicarCambio(d, 'tipoCambio', { valor: 0 })).toThrow('Tipo de cambio inválido')
    L.aplicarCambio(d, 'reservaComida', { valor: 70000 })
    expect(L.config(d, 'reservaComida')).toBe(70000)
    L.aplicarCambio(d, 'reservaComida', { valor: 90000, desde: '2026-08' })
    expect(L.reservaEn(d, '2026-08')).toBe(90000)
    expect(() => L.aplicarCambio(d, 'reservaComida', { valor: 1, desde: 'agosto' })).toThrow('Mes inválido')
  })
  it('agrega fijos, los edita y cambia su monto desde un mes', () => {
    const d = db()
    expect(L.aplicarCambio(d, 'fijo', { nombre: 'Gimnasio', tipo: 'gasto', medio: 'Efectivo', monto: 100, desde: '2026-03' })).toEqual(['Fijos', 'CambiosFijos'])
    const gym = d.Fijos.at(-1)
    expect(gym).toMatchObject({ nombre: 'Gimnasio', categoria: 'Otros', activo: 'SI' })
    expect(L.aplicarCambio(d, 'fijo', { id: gym.id, nombre: 'Gym', medio: 'Efectivo', activo: 'NO' })).toEqual(['Fijos'])
    expect(d.Fijos.at(-1)).toMatchObject({ nombre: 'Gym', activo: 'NO' })
    expect(() => L.aplicarCambio(d, 'fijo', { nombre: '', medio: 'Efectivo' })).toThrow('nombre')
    expect(() => L.aplicarCambio(d, 'fijo', { nombre: 'x', medio: 'Cripto' })).toThrow('medio de pago')
    expect(() => L.aplicarCambio(d, 'fijo', { nombre: 'x', tipo: 'ingreso', medio: 't1' })).toThrow('no puede entrar a una tarjeta')
    L.aplicarCambio(d, 'montoFijo', { id: 'alquiler', desde: '2026-06', monto: 200000, soloEsteMes: true })
    const alquiler = d.Fijos.find((f) => f.id === 'alquiler')
    expect(L.fijoEn(d, alquiler, '2026-06').monto).toBe(200000)
    expect(L.fijoEn(d, alquiler, '2026-07').monto).toBe(150000)
    expect(() => L.aplicarCambio(d, 'montoFijo', { id: 'alquiler', desde: '2026-06', monto: '' })).toThrow('monto nuevo')
    expect(() => L.aplicarCambio(d, 'montoFijo', { id: 'nada', desde: '2026-06', monto: 1 })).toThrow('Fijo o mes inválido')
  })
})
