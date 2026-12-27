// Ajustes del panel (RA-09, RI-01): contacto, promo vigente, modo de inventario y fotos de Inicio (#151).
// Se guardan en la tabla clave/valor `ajuste`; lo que falta toma el valor por defecto.
import { eq, inArray } from 'drizzle-orm';
import type { Db } from './db/conexion.ts';
import { leerEncuadre, type Encuadre } from '../encuadre.ts';
import { MODOS, type ModoInventario } from '../inventario.ts';
import { miniDe } from '../producto.ts';
import type { Lado } from '../referencia.ts';
import { ajuste } from './db/schema.ts';
import { archivosDe } from './producto.ts';

export type Ajustes = {
	/** Solo dígitos, con código de país: 50688887777 (el formato de wa.me) */
	whatsapp: string;
	/** 8 dígitos */
	sinpe: string;
	/** Usuarios, sin @ ni dirección */
	instagram: string;
	facebook: string;
	tiktok: string;
	promoActiva: boolean;
	promoTexto: string;
	inventario: ModoInventario;
};

export type ErroresAjustes = Partial<Record<keyof Ajustes, string>>;

const CLAVES: Record<keyof Ajustes, string> = {
	whatsapp: 'whatsapp',
	sinpe: 'sinpe',
	instagram: 'instagram',
	facebook: 'facebook',
	tiktok: 'tiktok',
	promoActiva: 'promo_activa',
	promoTexto: 'promo_texto',
	inventario: 'inventario_modo'
};

export const POR_DEFECTO: Ajustes = {
	whatsapp: '',
	sinpe: '',
	instagram: '',
	facebook: '',
	tiktok: '',
	promoActiva: false,
	promoTexto: '',
	inventario: 'apagado'
};

export const PROMO_MAX = 120;

export function leerAjustes(db: Db): Ajustes {
	const filas = new Map(
		db
			.select()
			.from(ajuste)
			.where(inArray(ajuste.clave, Object.values(CLAVES)))
			.all()
			.map((f) => [f.clave, f.valor])
	);
	const texto = (k: keyof Ajustes) => filas.get(CLAVES[k]) ?? (POR_DEFECTO[k] as string);
	const modo = filas.get(CLAVES.inventario) as ModoInventario | undefined;
	return {
		whatsapp: texto('whatsapp'),
		sinpe: texto('sinpe'),
		instagram: texto('instagram'),
		facebook: texto('facebook'),
		tiktok: texto('tiktok'),
		promoActiva: filas.get(CLAVES.promoActiva) === '1',
		promoTexto: texto('promoTexto'),
		inventario: modo && MODOS.includes(modo) ? modo : POR_DEFECTO.inventario
	};
}

export function guardarAjustes(db: Db, a: Ajustes) {
	db.transaction((tx) => {
		for (const [k, clave] of Object.entries(CLAVES) as [keyof Ajustes, string][]) {
			const v = a[k];
			const valor = typeof v === 'boolean' ? (v ? '1' : '0') : v;
			tx.insert(ajuste)
				.values({ clave, valor })
				.onConflictDoUpdate({ target: ajuste.clave, set: { valor } })
				.run();
		}
	});
}

// ── Formatos: lo que se escribe en el formulario ↔ lo que se guarda ──

/** "8888-7777", "+506 8888 7777" o "00 1 555 123 4567" → dígitos con código de país; null si no sirve. */
export function normalizarWhatsapp(texto: string): string | null {
	const limpio = texto.replace(/[\s().-]/g, '');
	if (!limpio) return '';
	const internacional = /^(\+|00)/.test(limpio);
	const digitos = limpio.replace(/^(\+|00)/, '');
	if (!/^\d+$/.test(digitos)) return null;
	const numero = internacional ? digitos : `506${digitos}`;
	// Costa Rica: 8 dígitos que empiezan en 5, 6, 7 u 8 (celulares). Otros países: E.164, hasta 15
	if (numero.startsWith('506')) return /^506[5-8]\d{7}$/.test(numero) ? numero : null;
	return numero.length >= 8 && numero.length <= 15 ? numero : null;
}

export const formatoWhatsapp = (n: string) =>
	!n ? '' : n.startsWith('506') ? `+506 ${n.slice(3, 7)} ${n.slice(7)}` : `+${n}`;

export function normalizarSinpe(texto: string): string | null {
	const digitos = texto.replace(/[\s().-]/g, '').replace(/^(\+506|00506)/, '');
	if (!digitos) return '';
	return /^[5-8]\d{7}$/.test(digitos) ? digitos : null;
}

export const formatoSinpe = (n: string) => (n ? `${n.slice(0, 4)} ${n.slice(4)}` : '');

/** Acepta el usuario con o sin @, o el link copiado del perfil. */
function usuario(texto: string, dominio: RegExp, valido: RegExp): string | null {
	const u = texto
		.trim()
		.replace(/^(https?:\/\/)?(www\.|m\.)?/i, '')
		.replace(dominio, '')
		.replace(/^@/, '')
		.replace(/[/?#].*$/, '');
	if (!u) return '';
	return valido.test(u) ? u : null;
}

export const normalizarInstagram = (t: string) =>
	usuario(t, /^instagram\.com\//i, /^[A-Za-z0-9._]{1,30}$/);
export const normalizarTiktok = (t: string) =>
	usuario(t, /^tiktok\.com\//i, /^[A-Za-z0-9._]{2,24}$/);
export const normalizarFacebook = (t: string) =>
	usuario(t, /^(facebook|fb)\.com\//i, /^[A-Za-z0-9.-]{3,80}$/);

/** Lo que muestra el formulario. */
export function valoresDeAjustes(a: Ajustes) {
	return { ...a, whatsapp: formatoWhatsapp(a.whatsapp), sinpe: formatoSinpe(a.sinpe) };
}
export type ValoresAjustes = ReturnType<typeof valoresDeAjustes>;

export function validarAjustes(
	fd: FormData
):
	{ ajustes: Ajustes; errores?: undefined } | { errores: ErroresAjustes; valores: ValoresAjustes } {
	const t = (k: string) => String(fd.get(k) ?? '').trim();
	const valores: ValoresAjustes = {
		whatsapp: t('whatsapp'),
		sinpe: t('sinpe'),
		instagram: t('instagram'),
		facebook: t('facebook'),
		tiktok: t('tiktok'),
		promoActiva: fd.get('promoActiva') === 'on',
		promoTexto: t('promoTexto'),
		inventario: t('inventario') as ModoInventario
	};
	const errores: ErroresAjustes = {};
	const whatsapp = normalizarWhatsapp(valores.whatsapp);
	if (whatsapp === null)
		errores.whatsapp = 'Escriba un celular: 8 dígitos, o con + y el código de país';
	const sinpe = normalizarSinpe(valores.sinpe);
	if (sinpe === null) errores.sinpe = 'Escriba un celular de Costa Rica de 8 dígitos';
	const instagram = normalizarInstagram(valores.instagram);
	if (instagram === null) errores.instagram = 'Escriba solo el usuario, ej. ortiiz.moda';
	const facebook = normalizarFacebook(valores.facebook);
	if (facebook === null) errores.facebook = 'Escriba el nombre de la página o pegue su link';
	const tiktok = normalizarTiktok(valores.tiktok);
	if (tiktok === null) errores.tiktok = 'Escriba solo el usuario, ej. ortiiz.moda';
	if (valores.promoTexto.length > PROMO_MAX) {
		errores.promoTexto = `Máximo ${PROMO_MAX} caracteres`;
	} else if (valores.promoActiva && !valores.promoTexto) {
		errores.promoTexto = 'Escriba la promo, o apáguela';
	}
	if (!MODOS.includes(valores.inventario)) errores.inventario = 'Elija un modo';
	if (Object.keys(errores).length) return { errores, valores };
	return {
		ajustes: {
			...valores,
			whatsapp: whatsapp!,
			sinpe: sinpe!,
			instagram: instagram!,
			facebook: facebook!,
			tiktok: tiktok!
		}
	};
}

/** El modo de inventario, para las pantallas que solo necesitan eso. */
export const modoInventario = (db: Db) => leerAjustes(db).inventario;

// ── Fotos de Inicio (#151): Mujer y Hombre 2:1 y la portada 4:5, propias y horneadas con el editor ──

export type FotoLado = { url: string; encuadre: Encuadre };
/** Dónde va la foto en Inicio: la entrada de un lado o la portada grande */
export type LugarFoto = Lado | 'portada';
export const LUGARES_FOTO: LugarFoto[] = ['portada', 'mujer', 'hombre'];
const CLAVE_FOTO = /^fotos\/[0-9a-f]{16}\.webp$/;
const claveLado = (l: LugarFoto) => `foto_${l}`;

/** La foto propia, o null (un lado usa entonces la portada del primer catálogo; la portada, ninguna). */
export function leerFotoLado(db: Db, l: LugarFoto): FotoLado | null {
	const fila = db
		.select()
		.from(ajuste)
		.where(eq(ajuste.clave, claveLado(l)))
		.get();
	if (!fila) return null;
	try {
		return validarFotoLado(JSON.parse(fila.valor));
	} catch {
		return null;
	}
}

/** Lo que manda el panel: la foto horneada y su encuadre con el original. null si no sirve. */
export function validarFotoLado(v: unknown): FotoLado | null {
	if (!v || typeof v !== 'object') return null;
	const { url, encuadre } = v as Record<string, unknown>;
	if (typeof url !== 'string' || !CLAVE_FOTO.test(url)) return null;
	const e = leerEncuadre(JSON.stringify(encuadre ?? null));
	return e ? { url, encuadre: e } : null;
}

export const archivosDeFotoLado = (f: FotoLado | null) =>
	f ? archivosDe({ url: f.url, urlMini: miniDe(f.url), encuadre: f.encuadre }) : [];

/** Guarda (o quita, con null) la foto. Devuelve los archivos que ya no se usan. */
export function guardarFotoLado(db: Db, l: LugarFoto, f: FotoLado | null): string[] {
	const antes = leerFotoLado(db, l);
	const clave = claveLado(l);
	if (f) {
		const valor = JSON.stringify(f);
		db.insert(ajuste)
			.values({ clave, valor })
			.onConflictDoUpdate({ target: ajuste.clave, set: { valor } })
			.run();
	} else db.delete(ajuste).where(eq(ajuste.clave, clave)).run();
	const sigue = new Set(archivosDeFotoLado(f));
	return archivosDeFotoLado(antes).filter((c) => !sigue.has(c));
}
