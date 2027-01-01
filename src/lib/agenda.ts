// Agenda de citas (#262-#264, D-102): lo que comparten el panel y la tienda. Días YYYY-MM-DD y horas HH:MM de
// Costa Rica, como las ventas.

export const HORAS_PARA_PAGAR = 3;
/** Horas libres por tanda en "Pedir cita": menos que en las listas, para que el formulario quede cerca. */
export const HORAS_POR_TANDA = 8;

export const NOMBRE_ESTADO = {
	solicitada: 'Solicitada',
	reservada: 'Reservada',
	hecha: 'Hecha',
	descartada: 'Descartada',
	cancelada: 'Cancelada'
} as const;

/** Ahora en Costa Rica como "2027-01-04 14:05", para comparar con día y hora de un espacio. */
export const ahoraCR = (d: Date = new Date()) =>
	d.toLocaleString('sv-SE', { timeZone: 'America/Costa_Rica' }).slice(0, 16);

/** Una fecha que SQLite guardó en UTC ("2027-01-04 20:05:00") en hora de Costa Rica: "2027-01-04 14:05". */
export const enCR = (utc: string, masHoras = 0) =>
	ahoraCR(new Date(Date.parse(`${utc.replace(' ', 'T')}Z`) + masHoras * 3600_000));

/** Cuándo se descarta una cita solicitada, en hora de Costa Rica. */
export const seLibera = (creada: string) => enCR(creada, HORAS_PARA_PAGAR);

/** "a las 7:25 a. m." si es hoy; si no, "el sábado, 2 de enero, a las 1:25 a. m." (de noche pasa de día). */
export function cuandoSeLibera(creada: string, ahora = ahoraCR()) {
	const s = seLibera(creada);
	const a = `a las ${hora(s.slice(11))}`;
	return s.slice(0, 10) === ahora.slice(0, 10) ? a : `el ${diaLargo(s.slice(0, 10))}, ${a}`;
}

/** "14:30" → "2:30 p. m."; "09:00" → "9:00 a. m.". */
export function hora(hhmm: string) {
	const [h, m] = hhmm.split(':').map(Number);
	return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

/** "2027-01-04" → "lunes 4 de enero". */
export const diaLargo = (dia: string) =>
	new Date(`${dia}T12:00:00Z`).toLocaleDateString('es-CR', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		timeZone: 'UTC'
	});

/** "2027-01" → "enero 2027". */
export const nombreMes = (mes: string) =>
	new Date(`${mes}-15T12:00:00Z`).toLocaleDateString('es-CR', {
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	});

/** "2027-01" más `n` meses. */
export function sumarMeses(mes: string, n: number) {
	const d = new Date(`${mes}-15T12:00:00Z`);
	d.setUTCMonth(d.getUTCMonth() + n);
	return d.toISOString().slice(0, 7);
}

/** Las semanas del mes, de lunes a domingo; los huecos antes del 1 y después del último son null. */
export function semanasDelMes(mes: string): (string | null)[][] {
	const primero = new Date(`${mes}-01T12:00:00Z`);
	const dias = new Date(
		Date.UTC(primero.getUTCFullYear(), primero.getUTCMonth() + 1, 0)
	).getUTCDate();
	const antes = (primero.getUTCDay() + 6) % 7; // lunes = 0
	const celdas = [
		...Array<null>(antes).fill(null),
		...Array.from({ length: dias }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`)
	];
	while (celdas.length % 7) celdas.push(null);
	return Array.from({ length: celdas.length / 7 }, (_, i) => celdas.slice(i * 7, i * 7 + 7));
}

/** Un mes "YYYY-MM" válido, o el de `porDefecto`. */
export const mesValido = (texto: string | null, porDefecto: string) =>
	texto && /^\d{4}-(0[1-9]|1[0-2])$/.test(texto) ? texto : porDefecto;

/** Un día "YYYY-MM-DD" que existe (no "2027-02-31"), o null. */
export function diaValido(texto: string | null | undefined) {
	if (!texto || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return null;
	const d = new Date(`${texto}T12:00:00Z`);
	return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === texto ? texto : null;
}

/** Solo los números de lo que escriba: "c-4827", "C 4827" y "4827" buscan la misma referencia. */
export const digitosDe = (texto: string) => texto.replace(/\D/g, '');
