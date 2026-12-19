// Promos en el panel (RP-01, RP-02, D-049): leer, validar y guardar. No se borran, se apagan; si está
// vigente o no sale de las fechas, sin tareas programadas. El cálculo vive en lib/promos.ts.
import { desc, eq, inArray } from 'drizzle-orm';
import { diaCR, fechaCorta } from '../estado.ts';
import { precio as formato } from '../precio.ts';
import {
	ALCANCES,
	etiquetaPromo,
	numerosDe,
	textoDescuento,
	TIPOS_PROMO,
	validarPromo,
	valoresNuevos,
	vigente,
	type ErroresPromo,
	type Promo,
	type ValoresPromo
} from '../promos.ts';
import { referencia } from '../referencia.ts';
import type { Db } from './db/conexion.ts';
import { catalogo, producto, productoCatalogo, promo, promoObjetivo } from './db/schema.ts';
import { listarProductos } from './productos.ts';
import { vendidoPorPromo } from './ventas.ts';

export function valoresDeFormulario(fd: FormData): ValoresPromo {
	const texto = (k: string) => String(fd.get(k) ?? '').trim();
	const ids = (k: string) => [
		...new Set(
			fd
				.getAll(k)
				.map(Number)
				.filter((n) => Number.isInteger(n) && n > 0)
		)
	];
	const tipo = texto('tipo') as ValoresPromo['tipo'];
	const alcance = texto('alcance') as ValoresPromo['alcance'];
	return {
		nombre: texto('nombre'),
		tipo: TIPOS_PROMO.includes(tipo) ? tipo : 'rebaja',
		alcance: ALCANCES.includes(alcance) ? alcance : 'todo',
		desde: texto('desde'),
		hasta: texto('hasta'),
		rebajaPrecio: texto('rebajaPrecio'),
		rebajaPorcentaje: texto('rebajaPorcentaje'),
		nxmLleva: texto('nxmLleva'),
		nxmPaga: texto('nxmPaga'),
		comboLleva: texto('comboLleva'),
		comboPrecio: texto('comboPrecio'),
		regaloCantidad: texto('regaloCantidad'),
		regaloTexto: texto('regaloTexto'),
		prendas: ids('prenda'),
		catalogos: ids('catalogo')
	};
}

type Resultado = { id: number; errores?: undefined } | { errores: ErroresPromo; id?: undefined };

/** Crea (`id` null, ya activa) o edita una promo. Al editar no cambia si está activa: eso va en la lista. */
export function guardarPromo(db: Db, v: ValoresPromo, id: number | null): Resultado {
	const e = validarPromo(v);
	if (Object.keys(e).length) return { errores: e };

	return db.transaction((tx): Resultado => {
		if (id && !tx.select({ id: promo.id }).from(promo).where(eq(promo.id, id)).get()) {
			return { errores: { general: 'Esta promo ya no existe' } };
		}
		// Solo los objetivos del alcance elegido y que todavía existen
		const objetivos =
			v.alcance === 'prendas'
				? tx
						.select({ productoId: producto.id })
						.from(producto)
						.where(inArray(producto.id, v.prendas))
						.all()
				: v.alcance === 'catalogos'
					? tx
							.select({ catalogoId: catalogo.id })
							.from(catalogo)
							.where(inArray(catalogo.id, v.catalogos))
							.all()
					: [];
		if (v.alcance !== 'todo' && !objetivos.length) {
			return { errores: { [v.alcance]: 'Ya no existen: recargue la página y elija otra vez' } };
		}

		const campos = {
			nombre: v.nombre,
			tipo: v.tipo,
			alcance: v.alcance,
			desde: v.desde || null,
			hasta: v.hasta || null,
			...numerosDe(v)
		};
		const promoId = id ?? tx.insert(promo).values(campos).returning({ id: promo.id }).get().id;
		if (id) tx.update(promo).set(campos).where(eq(promo.id, id)).run();
		tx.delete(promoObjetivo).where(eq(promoObjetivo.promoId, promoId)).run();
		if (objetivos.length)
			tx.insert(promoObjetivo)
				.values(objetivos.map((o) => ({ promoId, ...o })))
				.run();
		return { id: promoId };
	});
}

export function cambiarActiva(db: Db, id: number, activa: boolean): boolean {
	return db.update(promo).set({ activa }).where(eq(promo.id, id)).run().changes > 0;
}

/** Para editar: los números van en los campos de su tipo; los de los otros tipos, como en una nueva. */
export function valoresDePromo(db: Db, id: number): ValoresPromo | null {
	const p = db.select().from(promo).where(eq(promo.id, id)).get();
	if (!p) return null;
	const objetivos = db.select().from(promoObjetivo).where(eq(promoObjetivo.promoId, id)).all();
	const n = (x: number | null) => (x === null ? '' : String(x));
	const plata = (x: number | null) => (x === null ? '' : formato(x).replace('₡', ''));
	const campos = {
		rebaja: { rebajaPrecio: plata(p.precio), rebajaPorcentaje: n(p.porcentaje) },
		nxm: { nxmLleva: n(p.cantidad), nxmPaga: n(p.paga) },
		combo: { comboLleva: n(p.cantidad), comboPrecio: plata(p.precio) },
		regalo: { regaloCantidad: n(p.cantidad), regaloTexto: p.regalo ?? '' }
	}[p.tipo];
	return {
		...valoresNuevos(),
		nombre: p.nombre,
		tipo: p.tipo,
		alcance: p.alcance,
		desde: p.desde ?? '',
		hasta: p.hasta ?? '',
		...campos,
		prendas: objetivos.flatMap((o) => o.productoId ?? []),
		catalogos: objetivos.flatMap((o) => o.catalogoId ?? [])
	};
}

/** Todas las promos con sus prendas (por número) y catálogos, las más nuevas primero. */
export function leerPromos(db: Db): Promo[] {
	const objetivos = db
		.select({
			promoId: promoObjetivo.promoId,
			numero: producto.numero,
			catalogoId: promoObjetivo.catalogoId
		})
		.from(promoObjetivo)
		.leftJoin(producto, eq(producto.id, promoObjetivo.productoId))
		.all();
	return db
		.select()
		.from(promo)
		.orderBy(desc(promo.id))
		.all()
		.map((p) => {
			const suyos = objetivos.filter((o) => o.promoId === p.id);
			return {
				...p,
				prendas: suyos.flatMap((o) => o.numero ?? []),
				catalogos: suyos.flatMap((o) => o.catalogoId ?? [])
			};
		});
}

/** Las que valen hoy, para la bolsa (#45) y las ventas (#42). */
export const promosVigentes = (db: Db, hoy = diaCR()) =>
	leerPromos(db).filter((p) => vigente(p, hoy));

export type FilaPromo = {
	id: number;
	nombre: string;
	activa: boolean;
	etiqueta: string;
	/** "Lleva 3, paga 2 · Otoño / Invierno · hasta 31 dic" */
	detalle: string;
	/** Lo cobrado en ventas con esta promo, sin las anuladas (RP-05) */
	vendido: number;
};

/**
 * La lista de A14 según el día de Costa Rica: activas (vigentes hoy), programadas (activas que empiezan
 * después, la más próxima primero) y apagadas o terminadas.
 */
export function listarPromos(db: Db, hoy = diaCR()) {
	const catalogos = new Map(
		db
			.select({ id: catalogo.id, nombre: catalogo.nombre })
			.from(catalogo)
			.all()
			.map((c) => [c.id, c.nombre])
	);
	const refs = new Map(
		db
			.select({ numero: producto.numero, lado: producto.lado, tipo: producto.tipo })
			.from(producto)
			.all()
			.map((p) => [p.numero, referencia(p.lado, p.tipo, p.numero)])
	);

	const vendido = vendidoPorPromo(db);
	const fila = (p: Promo): FilaPromo => {
		const nombres =
			p.alcance === 'prendas'
				? p.prendas.map((n) => refs.get(n)!)
				: p.catalogos.map((c) => catalogos.get(c)!);
		const cuales = p.alcance === 'prendas' ? 'prendas' : 'catálogos';
		const alcance =
			p.alcance === 'todo'
				? 'Toda la tienda'
				: nombres.length === 0
					? `Sin ${cuales}`
					: nombres.length <= 2
						? nombres.join(', ')
						: `${nombres.length} ${cuales}`;
		const fechas =
			p.hasta && p.hasta < hoy
				? `terminó el ${fechaCorta(p.hasta)}`
				: p.desde && p.desde > hoy
					? p.hasta
						? `del ${fechaCorta(p.desde)} al ${fechaCorta(p.hasta)}`
						: `desde el ${fechaCorta(p.desde)}`
					: p.hasta
						? `hasta ${fechaCorta(p.hasta)}`
						: '';
		const tipo = {
			rebaja: textoDescuento(p),
			nxm: `Lleva ${p.cantidad}, paga ${p.paga}`,
			combo: `Combo ${p.cantidad} por ${formato(p.precio ?? 0)}`,
			regalo: `Con ${p.cantidad} ${p.cantidad === 1 ? 'prenda' : 'prendas'}, ${p.regalo}`
		}[p.tipo];
		return {
			id: p.id,
			nombre: p.nombre,
			activa: p.activa,
			etiqueta: etiquetaPromo(p),
			detalle: [tipo, alcance, fechas, p.tipo === 'regalo' ? 'solo aviso' : '']
				.filter(Boolean)
				.join(' · '),
			vendido: vendido.get(p.id) ?? 0
		};
	};

	const todas = leerPromos(db);
	const programada = (p: Promo) => p.activa && !!p.desde && p.desde > hoy;
	return {
		activas: todas.filter((p) => vigente(p, hoy)).map(fila),
		programadas: todas
			.filter(programada)
			.sort((a, b) => a.desde!.localeCompare(b.desde!))
			.map(fila),
		terminadas: todas.filter((p) => !vigente(p, hoy) && !programada(p)).map(fila)
	};
}

/** Las prendas para elegir en el formulario de promos y en Nueva venta, con los ids de sus catálogos. */
export function prendasParaPromo(db: Db) {
	const enCatalogos = new Map<number, number[]>();
	for (const { productoId, catalogoId } of db.select().from(productoCatalogo).all()) {
		enCatalogos.set(productoId, [...(enCatalogos.get(productoId) ?? []), catalogoId]);
	}
	return listarProductos(db).map((p) => ({
		id: p.id,
		numero: p.numero,
		referencia: p.referencia,
		nombre: p.nombre,
		lado: p.lado,
		precio: p.precio,
		visible: p.visible,
		tallas: p.tallas,
		mini: p.mini,
		catalogos: enCatalogos.get(p.id) ?? [],
		busca: p.busca,
		clase: p.clase
	}));
}
