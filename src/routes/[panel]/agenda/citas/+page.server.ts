// Todas las citas (#262): buscar por referencia, nombre o WhatsApp, filtrar por estado, de a 24 con "Ver más".
import { buscarCitas } from '#lib/server/agenda.ts';
import { base } from '#lib/server/db/index.ts';
import { ESTADOS_CITA, type EstadoCita } from '#lib/server/db/schema.ts';

export function load({ url }) {
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 60);
	const e = url.searchParams.get('estado');
	const estado = ESTADOS_CITA.includes(e as EstadoCita) ? (e as EstadoCita) : null;
	const ver = Number(url.searchParams.get('ver')) || undefined;
	return { q, estado, ...buscarCitas(base(), { q, estado, ver }) };
}
