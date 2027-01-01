import { describe, expect, it } from 'vitest';
import { abrir } from './db/conexion';
import { foto, producto, tipoPrenda } from './db/schema';
import { clavesEnUso } from './fotos';
import { guardarTatuajes, tatuajesVisibles, valoresDeTatuajes } from './tatuajes';

const clave = (n: number) => `fotos/${n.toString(16).padStart(16, '0')}.webp`;
const mini = (n: number) => clave(n).replace('.webp', '-mini.webp');
const formulario = (fotos: string[], ocultas: string[] = [], encuadres = {}) => ({
	fotos,
	ocultas,
	encuadres
});

describe('galería de tatuajes (#228)', () => {
	it('guarda en el orden del formulario y la tienda solo ve las visibles', () => {
		const db = abrir(':memory:');
		expect(guardarTatuajes(db, formulario([clave(1), clave(2), clave(3)], [clave(2)]))).toEqual({
			quitadas: []
		});
		expect(valoresDeTatuajes(db)).toEqual({
			fotos: [clave(1), clave(2), clave(3)],
			encuadres: {},
			ocultas: [clave(2)]
		});
		expect(tatuajesVisibles(db).map((t) => t.url)).toEqual([clave(1), clave(3)]);
		// Reordenar no borra nada; quitar devuelve sus archivos para borrarlos de S3
		guardarTatuajes(db, formulario([clave(3), clave(1), clave(2)]));
		expect(valoresDeTatuajes(db).fotos).toEqual([clave(3), clave(1), clave(2)]);
		const r = guardarTatuajes(db, formulario([clave(1)]));
		expect('quitadas' in r && r.quitadas.sort()).toEqual(
			[clave(2), clave(3), mini(2), mini(3)].sort()
		);
	});

	it('encuadrar cambia la que se ve pero no el original, y los archivos siguen en uso', () => {
		const db = abrir(':memory:');
		guardarTatuajes(db, formulario([clave(1)]));
		const enc = JSON.stringify({ x: 0.5, y: 0.4, zoom: 1.2, giro: 0, original: clave(1) });
		expect(guardarTatuajes(db, formulario([clave(9)], [], { [clave(9)]: enc }))).toEqual({
			quitadas: []
		});
		expect([...clavesEnUso(db)].sort()).toEqual([clave(1), clave(9), mini(1), mini(9)].sort());
	});

	it('rechaza claves raras, repetidas y las de una prenda; no tiene tope (#260)', () => {
		const db = abrir(':memory:');
		expect(guardarTatuajes(db, formulario(['../x']))).toEqual({
			error: 'Una de las fotos no es válida'
		});
		expect(guardarTatuajes(db, formulario([clave(1), clave(1)]))).toEqual({
			error: 'Hay una foto repetida'
		});
		const muchas = Array.from({ length: 300 }, (_, i) => clave(i + 1));
		expect(guardarTatuajes(db, formulario(muchas))).toEqual({ quitadas: [] });
		expect(valoresDeTatuajes(db).fotos).toHaveLength(300);
		guardarTatuajes(db, formulario([]));
		db.insert(tipoPrenda).values({ letra: 'V', nombre: 'Vestido' }).run();
		const { id } = db
			.insert(producto)
			.values({ numero: 1, lado: 'mujer', tipo: 'V', nombre: 'Prueba', tallas: {} })
			.returning()
			.get();
		db.insert(foto)
			.values({ productoId: id, url: clave(5), urlMini: mini(5) })
			.run();
		expect(guardarTatuajes(db, formulario([clave(5)]))).toEqual({
			error: 'Una de las fotos es de una prenda'
		});
		expect(valoresDeTatuajes(db).fotos).toEqual([]);
	});
});
