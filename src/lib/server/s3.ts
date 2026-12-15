// URLs firmadas de S3 (AWS Signature V4, por query string). Sirve igual para R2 y para RustFS.
// Sin @aws-sdk: son ~40 líneas y se prueban con el ejemplo oficial de AWS (s3.test.ts).
import { createHash, createHmac } from 'node:crypto';

export type Credenciales = { region: string; accessKeyId: string; secretAccessKey: string };

/** Firma `metodo url` (con su consulta, si trae) para que se pueda usar sin credenciales durante `segundos`. */
export function firmar(
	metodo: string,
	url: URL,
	c: Credenciales,
	{
		segundos,
		encabezados = {},
		ahora = new Date()
	}: { segundos: number; encabezados?: Record<string, string>; ahora?: Date }
): string {
	const fecha = ahora.toISOString().replace(/[-:]|\.\d{3}/g, ''); // 20130524T000000Z
	const dia = fecha.slice(0, 8);
	const alcance = `${dia}/${c.region}/s3/aws4_request`;

	const enc: Record<string, string> = { host: url.host };
	for (const [k, v] of Object.entries(encabezados)) enc[k.toLowerCase()] = v.trim();
	const nombres = Object.keys(enc).sort();
	const firmados = nombres.join(';');

	const consulta = [
		...url.searchParams,
		...Object.entries({
			'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
			'X-Amz-Credential': `${c.accessKeyId}/${alcance}`,
			'X-Amz-Date': fecha,
			'X-Amz-Expires': String(segundos),
			'X-Amz-SignedHeaders': firmados
		})
	]
		.map(([k, v]) => `${uri(k)}=${uri(v)}`)
		.sort()
		.join('&');
	const ruta = decodeURIComponent(url.pathname).split('/').map(uri).join('/');

	const canonica = [
		metodo,
		ruta,
		consulta,
		nombres.map((n) => `${n}:${enc[n]}\n`).join(''),
		firmados,
		'UNSIGNED-PAYLOAD'
	].join('\n');
	const aFirmar = ['AWS4-HMAC-SHA256', fecha, alcance, sha256(canonica)].join('\n');

	let llave: Buffer = hmac(`AWS4${c.secretAccessKey}`, dia);
	for (const parte of [c.region, 's3', 'aws4_request']) llave = hmac(llave, parte);
	const firma = hmac(llave, aFirmar).toString('hex');

	return `${url.origin}${ruta}?${consulta}&X-Amz-Signature=${firma}`;
}

// Codificación RFC 3986 que pide SigV4 (encodeURIComponent deja pasar !'()*)
function uri(texto: string): string {
	return encodeURIComponent(texto).replace(
		/[!'()*]/g,
		(c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
	);
}

function sha256(texto: string): string {
	return createHash('sha256').update(texto).digest('hex');
}

function hmac(llave: string | Buffer, texto: string): Buffer {
	return createHmac('sha256', llave).update(texto).digest();
}
