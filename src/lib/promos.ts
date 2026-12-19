// Promos (RP-01 a RP-04, D-018, D-049): vigencia, etiquetas y el cálculo del descuento, en colones
// enteros. Un solo módulo, puro: lo usan el panel (vista previa), la bolsa (#45) y las ventas (#42).
import { diaCR } from './estado.ts';
import { precio as formato } from './precio.ts';

export const TIPOS_PROMO = ['rebaja', 'nxm', 'combo', 'regalo'] as const;
export type TipoPromo = (typeof TIPOS_PROMO)[number];
export const ALCANCES = ['prendas', 'catalogos', 'todo'] as const;
export type Alcance = (typeof ALCANCES)[number];

export type Promo = {
	id: number;
	nombre: string;
	tipo: TipoPromo;
	activa: boolean;
	/** Días de Costa Rica, YYYY-MM-DD; null no limita */
	desde: string | null;
	hasta: string | null;
	alcance: Alcance;
	/** Rebaja: precio nuevo. Combo: lo que cuesta el grupo */
	precio: number | null;
	/** Rebaja: % (1 a 90) */
	porcentaje: number | null;
	/** N×M y combo: cuántas lleva (N). Regalo: cuántas prendas */
	cantidad: number | null;
	/** N×M: cuántas paga (M) */
	paga: number | null;
	/** Regalo: qué se regala ("un tatuaje") */
	regalo: string | null;
	/** Números de prenda, si el alcance es `prendas` */
	prendas: number[];
	/** Ids de catálogo, si el alcance es `catalogos` */
	catalogos: number[];
};

/** Lo que hace falta saber de una prenda para ver si le toca una promo. */
export type Prenda = { numero: number; precio: number | null; catalogos: number[] };
export type LineaPromo = Prenda & { cantidad: number };

export type Descuento = {
	promo: Promo;
	/** Cómo se ve en la bolsa: "Promo 3×2" */
	texto: string;
	monto: number;
	/** Índice en `lineas` de cada unidad que usó (una entrada por unidad) */
	unidades: number[];
};

/** Activa y dentro de sus fechas; las vacías no limitan. Vence al terminar el día `hasta`. */
export const vigente = (p: Pick<Promo, 'activa' | 'desde' | 'hasta'>, hoy = diaCR()) =>
	p.activa && (!p.desde || p.desde <= hoy) && (!p.hasta || hoy <= p.hasta);

/** Si la prenda entra en la promo. Una prenda sin precio no entra en ninguna. */
export const aplica = (p: Promo, x: Prenda) =>
	x.precio !== null &&
	(p.alcance === 'todo' ||
		(p.alcance === 'prendas'
			? p.prendas.includes(x.numero)
			: x.catalogos.some((c) => p.catalogos.includes(c))));

/** El texto corto de la tarjeta: "3×2", "2 × ₡11.000", "−20 %", "₡4.000" o "Regalo". */
export function etiquetaPromo(p: Promo): string {
	if (p.tipo === 'rebaja') return p.porcentaje ? `−${p.porcentaje} %` : formato(p.precio ?? 0);
	if (p.tipo === 'nxm') return `${p.cantidad}×${p.paga}`;
	if (p.tipo === 'combo') return `${p.cantidad} × ${formato(p.precio ?? 0)}`;
	return 'Regalo';
}

/** La línea de descuento en la bolsa: "Promo 3×2", "Promo 2 × ₡11.000", "Rebaja 20 %", "Rebaja a ₡4.000". */
export function textoDescuento(p: Promo): string {
	if (p.tipo !== 'rebaja') return `Promo ${etiquetaPromo(p)}`;
	return p.porcentaje ? `Rebaja ${p.porcentaje} %` : `Rebaja a ${formato(p.precio ?? 0)}`;
}

/** Lo que ahorra una unidad con una rebaja. */
const ahorroRebaja = (p: Promo, precio: number) =>
	p.porcentaje
		? Math.round((precio * p.porcentaje) / 100)
		: Math.max(precio - (p.precio ?? precio), 0);

/** El precio con la mejor rebaja que le toca (para tacharlo, RP-03), o null si no tiene rebaja. */
export function precioConRebaja(x: Prenda, promos: Promo[]): number | null {
	if (x.precio === null) return null;
	const ahorro = Math.max(
		0,
		...promos
			.filter((p) => p.tipo === 'rebaja' && aplica(p, x))
			.map((p) => ahorroRebaja(p, x.precio!))
	);
	return ahorro > 0 ? x.precio - ahorro : null;
}

/**
 * Lo que la tienda muestra de una prenda (RP-03): con rebaja, el precio nuevo (el de lista va tachado) y
 * "−22 %" sobre la foto; si no, la etiqueta de su N×M o combo ("3×2"). El regalo no se muestra en la tarjeta.
 */
export function promoEnTienda(
	x: Prenda,
	promos: Promo[]
): { rebaja: number | null; etiqueta: string } {
	const rebaja = precioConRebaja(x, promos);
	if (rebaja !== null) {
		return { rebaja, etiqueta: `−${Math.round((1 - rebaja / x.precio!) * 100)} %` };
	}
	const grupo = [...promos]
		.sort((a, b) => a.id - b.id)
		.find((p) => (p.tipo === 'nxm' || p.tipo === 'combo') && aplica(p, x));
	return { rebaja: null, etiqueta: grupo ? etiquetaPromo(grupo) : '' };
}

type Unidad = { linea: number; precio: number; libre: boolean };

/**
 * Una sola aplicación de la promo con las unidades libres que le tocan (ya de la más cara a la más
 * barata): una unidad en rebaja; en N×M y combo, un grupo con las N más caras. null si no ahorra.
 */
function aplicacion(p: Promo, libres: Unidad[]) {
	const n = p.tipo === 'rebaja' ? 1 : p.tipo === 'regalo' ? 0 : (p.cantidad ?? 0);
	if (!n || libres.length < n) return null;
	const grupo = libres.slice(0, n);
	const suma = grupo.reduce((s, u) => s + u.precio, 0);
	const monto =
		p.tipo === 'rebaja'
			? ahorroRebaja(p, grupo[0].precio)
			: p.tipo === 'nxm'
				? // Se regalan las N − M más baratas del grupo: las últimas
					p.paga
					? grupo.slice(p.paga).reduce((s, u) => s + u.precio, 0)
					: 0
				: suma - (p.precio ?? suma);
	return monto > 0 ? { monto, grupo } : null;
}

/**
 * El descuento de una compra con las promos vigentes (RP-04: no se acumulan). Cada unidad se usa en una
 * sola promo: se busca la aplicación que más ahorra con las unidades libres, se aplica, se marcan sus
 * unidades y se repite hasta que ninguna ahorre. Empate: la promo de id menor.
 */
export function calcular(lineas: LineaPromo[], promos: Promo[]) {
	// Una entrada por unidad, de la más cara a la más barata (sort es estable: empate, orden de la bolsa)
	const unidades: Unidad[] = lineas
		.flatMap((l, linea) =>
			l.precio === null
				? []
				: Array.from({ length: l.cantidad }, () => ({ linea, precio: l.precio!, libre: true }))
		)
		.sort((a, b) => b.precio - a.precio);
	const enOrden = [...promos].sort((a, b) => a.id - b.id);
	const porPromo = new Map<number, Descuento>();

	for (;;) {
		let mejor: { promo: Promo; monto: number; grupo: Unidad[] } | null = null;
		for (const promo of enOrden) {
			const libres = unidades.filter((u) => u.libre && aplica(promo, lineas[u.linea]));
			const a = aplicacion(promo, libres);
			if (a && a.monto > (mejor?.monto ?? 0)) mejor = { promo, ...a };
		}
		if (!mejor) break;
		for (const u of mejor.grupo) u.libre = false;
		const d = porPromo.get(mejor.promo.id) ?? {
			promo: mejor.promo,
			texto: textoDescuento(mejor.promo),
			monto: 0,
			unidades: []
		};
		d.monto += mejor.monto;
		d.unidades.push(...mejor.grupo.map((u) => u.linea));
		porPromo.set(mejor.promo.id, d);
	}

	const descuentos = [...porPromo.values()];
	return { descuentos, total: descuentos.reduce((s, d) => s + d.monto, 0) };
}

/**
 * Lo que las rebajas le quitan a una línea, para mostrar lo que se paga por ella. Un N×M o un combo se reparte
 * entre varias prendas: ese descuento se ve en el resumen, no en la línea.
 */
export const rebajaDeLinea = (descuentos: Descuento[], linea: number, precio: number) =>
	descuentos
		.filter((d) => d.promo.tipo === 'rebaja')
		.reduce(
			(s, d) => s + d.unidades.filter((u) => u === linea).length * ahorroRebaja(d.promo, precio),
			0
		);

/** El formulario de A15 tal como se escribe. Cada tipo tiene sus campos: van todos y el CSS muestra los del elegido. */
export type ValoresPromo = {
	nombre: string;
	tipo: TipoPromo;
	alcance: Alcance;
	desde: string;
	hasta: string;
	rebajaPrecio: string;
	rebajaPorcentaje: string;
	nxmLleva: string;
	nxmPaga: string;
	comboLleva: string;
	comboPrecio: string;
	regaloCantidad: string;
	regaloTexto: string;
	/** Ids de producto */
	prendas: number[];
	catalogos: number[];
};

// "₡11.000", "11000" o "11,000" son lo mismo; un % o una cantidad no llevan separador de miles
const colones = (t: string) => entero(t.replace(/[₡.,]/g, ''));
const entero = (t: string) => {
	const limpio = t.replace(/[\s%]/g, '');
	return /^\d{1,9}$/.test(limpio) ? Number(limpio) : null;
};

export type ErroresPromo = Partial<Record<keyof ValoresPromo | 'general', string>>;

/** Una promo nueva: tipo y alcance como en la maqueta A15, y los números más comunes ya escritos. */
export const valoresNuevos = (): ValoresPromo => ({
	nombre: '',
	tipo: 'nxm',
	alcance: 'catalogos',
	desde: '',
	hasta: '',
	rebajaPrecio: '',
	rebajaPorcentaje: '',
	nxmLleva: '3',
	nxmPaga: '2',
	comboLleva: '2',
	comboPrecio: '',
	regaloCantidad: '4',
	regaloTexto: '',
	prendas: [],
	catalogos: []
});

/** Los números del tipo elegido, como los guarda la base. No valida: eso es validarPromo. */
export function numerosDe(
	v: ValoresPromo
): Pick<Promo, 'precio' | 'porcentaje' | 'cantidad' | 'paga' | 'regalo'> {
	const n = { precio: null, porcentaje: null, cantidad: null, paga: null, regalo: null };
	if (v.tipo === 'rebaja')
		return { ...n, precio: colones(v.rebajaPrecio), porcentaje: entero(v.rebajaPorcentaje) };
	if (v.tipo === 'nxm') return { ...n, cantidad: entero(v.nxmLleva), paga: entero(v.nxmPaga) };
	if (v.tipo === 'combo')
		return { ...n, cantidad: entero(v.comboLleva), precio: colones(v.comboPrecio) };
	return { ...n, cantidad: entero(v.regaloCantidad), regalo: v.regaloTexto.trim() || null };
}

// Mes 13 o día 32 dan Invalid Date (toISOString lanzaría); 30 de febrero pasa al 2 de marzo
const diaValido = (d: string) => {
	const fecha = new Date(`${d}T00:00:00Z`);
	return (
		/^\d{4}-\d{2}-\d{2}$/.test(d) &&
		!Number.isNaN(fecha.getTime()) &&
		fecha.toISOString().startsWith(d)
	);
};
const entre = (n: number | null, min: number, max: number) => n !== null && n >= min && n <= max;

/**
 * Revisa el formulario; los mensajes van al lado de cada campo. La corre el servidor antes de guardar;
 * la vista previa la usa para no armar una bolsa de ejemplo con números que no se guardarían.
 */
export function validarPromo(v: ValoresPromo): ErroresPromo {
	const e: ErroresPromo = {};
	if (!v.nombre) e.nombre = 'Escriba el nombre de la promo';
	else if (v.nombre.length > 60) e.nombre = 'El nombre es muy largo (máximo 60 letras)';

	const n = numerosDe(v);
	if (v.tipo === 'rebaja') {
		if (!v.rebajaPrecio && !v.rebajaPorcentaje)
			e.rebajaPrecio = 'Escriba el precio nuevo o el porcentaje';
		else if (v.rebajaPrecio && v.rebajaPorcentaje)
			e.rebajaPorcentaje = 'Use solo uno: el precio nuevo o el porcentaje';
		else if (v.rebajaPrecio && !((n.precio ?? 0) > 0))
			e.rebajaPrecio = 'Escriba el precio en colones, por ejemplo 4000';
		else if (v.rebajaPorcentaje && !entre(n.porcentaje, 1, 90))
			e.rebajaPorcentaje = 'El porcentaje va de 1 a 90';
	} else if (v.tipo === 'nxm') {
		if (!entre(n.cantidad, 2, 10)) e.nxmLleva = 'Lleva va de 2 a 10';
		else if (!entre(n.paga, 1, n.cantidad! - 1)) e.nxmPaga = `Paga va de 1 a ${n.cantidad! - 1}`;
	} else if (v.tipo === 'combo') {
		if (!entre(n.cantidad, 2, 10)) e.comboLleva = 'Van de 2 a 10 prendas';
		if (!((n.precio ?? 0) > 0))
			e.comboPrecio = 'Escriba el precio del combo en colones, por ejemplo 11000';
	} else {
		if (!entre(n.cantidad, 1, 20)) e.regaloCantidad = 'Van de 1 a 20 prendas';
		if (!v.regaloTexto) e.regaloTexto = 'Escriba qué se regala, por ejemplo "un tatuaje"';
		else if (v.regaloTexto.length > 60) e.regaloTexto = 'Es muy largo (máximo 60 letras)';
	}

	if (v.alcance === 'prendas' && !v.prendas.length) e.prendas = 'Elija al menos una prenda';
	if (v.alcance === 'catalogos' && !v.catalogos.length) e.catalogos = 'Elija al menos un catálogo';
	if (v.desde && !diaValido(v.desde)) e.desde = 'Fecha no válida';
	if (v.hasta && !diaValido(v.hasta)) e.hasta = 'Fecha no válida';
	if (!e.desde && !e.hasta && v.desde && v.hasta && v.desde > v.hasta)
		e.hasta = 'Termina antes de empezar: revise las fechas';
	return e;
}
