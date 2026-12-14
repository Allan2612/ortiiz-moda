// Carga inicial con los datos reales del catálogo actual (datos/catalogo-actual.json, D-021).
import { sql } from 'drizzle-orm';
import { numeroDeReferencia, type Lado } from '../../referencia.ts';
import type { Db } from './conexion.ts';
import { registrarNumero } from './numeros.ts';
import { catalogo, producto, productoCatalogo, tipoPrenda, type Tallas } from './schema.ts';

export type DatosCatalogo = {
	tipos: Record<string, string>;
	catalogos: { lado: Lado; nombre: string }[];
	productos: {
		referencia: string;
		lado: Lado;
		tipo: string;
		nombre: string;
		catalogos: string[];
		precio?: number;
		tallas?: string[] | null;
		colores?: string;
		tela?: string;
		descripcion?: string;
		estado: 'disponible' | 'apartado' | 'encargo';
		encargo_dias?: string;
	}[];
};

/** "Otoño / Invierno" → "otono-invierno" */
export function slug(nombre: string): string {
	return nombre
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

/**
 * Carga todo en una transacción. Si la base ya tiene prendas no toca nada y devuelve null:
 * así nunca pisa lo que la dueña cargó.
 */
export function sembrar(db: Db, datos: DatosCatalogo) {
	const hay =
		db
			.select({ n: sql<number>`count(*)` })
			.from(producto)
			.get()?.n ?? 0;
	if (hay > 0) return null;

	return db.transaction((tx) => {
		tx.insert(tipoPrenda)
			.values(Object.entries(datos.tipos).map(([letra, nombre]) => ({ letra, nombre })))
			.onConflictDoNothing()
			.run();

		const idCatalogo = new Map<string, number>();
		datos.catalogos.forEach((c, orden) => {
			const { id } = tx
				.insert(catalogo)
				.values({ lado: c.lado, nombre: c.nombre, slug: slug(c.nombre), orden })
				.returning({ id: catalogo.id })
				.get();
			idCatalogo.set(`${c.lado}/${c.nombre}`, id);
		});

		const ordenEn = new Map<number, number>();
		let mayor = 0;
		for (const p of datos.productos) {
			const numero = numeroDeReferencia(p.referencia);
			if (!numero) throw new Error(`Referencia inválida: ${p.referencia}`);
			mayor = Math.max(mayor, numero);
			const tallas: Tallas = Object.fromEntries((p.tallas ?? []).map((t) => [t, null]));
			const { id } = tx
				.insert(producto)
				.values({
					numero,
					lado: p.lado,
					tipo: p.tipo,
					nombre: p.nombre,
					descripcion: p.descripcion,
					tela: p.tela,
					colores: p.colores,
					precio: p.precio,
					tallas,
					estado: p.estado,
					encargoDias: p.encargo_dias,
					// Sin precio no se muestra hasta que la dueña lo complete en el panel
					visible: p.precio !== undefined
				})
				.returning({ id: producto.id })
				.get();
			for (const nombre of p.catalogos) {
				const catalogoId = idCatalogo.get(`${p.lado}/${nombre}`);
				if (!catalogoId) throw new Error(`${p.referencia}: catálogo desconocido "${nombre}"`);
				const orden = ordenEn.get(catalogoId) ?? 0;
				ordenEn.set(catalogoId, orden + 1);
				tx.insert(productoCatalogo).values({ productoId: id, catalogoId, orden }).run();
			}
		}
		registrarNumero(tx, mayor);

		return {
			tipos: Object.keys(datos.tipos).length,
			catalogos: datos.catalogos.length,
			productos: datos.productos.length
		};
	});
}
