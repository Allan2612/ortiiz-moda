// Estado de la prenda (RA-13, RT-15, D-020): disponible, apartada hasta una fecha o por encargo.
// Lo usan el panel y la tienda; las fechas son días de Costa Rica en formato YYYY-MM-DD.

export const ESTADOS = ['disponible', 'apartado', 'encargo'] as const;
export type EstadoPrenda = (typeof ESTADOS)[number];

/** Días que dura un apartado si no se elige otra fecha (los catálogos actuales usan 15). */
export const DIAS_APARTADO = 15;
export const DIAS_ENCARGO = '3 a 5';

/** El día de hoy en Costa Rica, YYYY-MM-DD. */
export const diaCR = (d: Date = new Date()) =>
	d.toLocaleDateString('en-CA', { timeZone: 'America/Costa_Rica' });

/** Día de Costa Rica de una fecha que SQLite guardó en UTC ("2026-12-15 03:10:00" → "2026-12-14"). */
export const diaDeFecha = (utc: string) => diaCR(new Date(`${utc.replace(' ', 'T')}Z`));

/** YYYY-MM-DD más `n` días (cuenta en UTC: sin horarios de verano de por medio). */
export function sumarDias(dia: string, n: number) {
	const d = new Date(`${dia}T00:00:00Z`);
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
}

/** "2026-12-29" → "29 dic". */
export const fechaCorta = (dia: string) =>
	new Date(`${dia}T12:00:00Z`)
		.toLocaleDateString('es-CR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
		.replace('.', '');

/** "Hoy, 15 dic", "Ayer, 14 dic" o "13 dic". */
export function nombreDia(dia: string, hoy = diaCR()) {
	if (dia === hoy) return `Hoy, ${fechaCorta(dia)}`;
	return dia === sumarDias(hoy, -1) ? `Ayer, ${fechaCorta(dia)}` : fechaCorta(dia);
}

/** Un apartado vence al terminar su último día; no se libera solo (RA-13). */
export const vencido = (hasta: string | null, hoy = diaCR()) => !!hasta && hasta < hoy;

/** "3 a 5" → "3 a 5 días"; "1" → "1 día". */
export const dias = (texto: string) => `${texto} ${texto.trim() === '1' ? 'día' : 'días'}`;

type ConEstado = { estado: EstadoPrenda; encargoDias: string | null };

/** Lo que ve la clienta: "Apartada", "Por encargo · 3 a 5 días" o nada. */
export function textoEstado(p: ConEstado): string {
	if (p.estado === 'apartado') return 'Apartada';
	if (p.estado === 'encargo')
		return p.encargoDias ? `Por encargo · ${dias(p.encargoDias)}` : 'Por encargo';
	return '';
}
