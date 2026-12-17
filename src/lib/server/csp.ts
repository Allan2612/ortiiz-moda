/**
 * Suma a la CSP que arma SvelteKit (vite.config.ts, #129) los orígenes que dependen del entorno: las fotos
 * (PUBLIC_IMG_URL) y el S3 al que el panel sube directo (S3_ENDPOINT). En el repo no va ninguno.
 */
export function conOrigenes(csp: string, fotos?: string, s3?: string): string {
	const origen = (url?: string) => {
		try {
			return url ? new URL(url).origin : '';
		} catch {
			return '';
		}
	};
	const sumar = (texto: string, directiva: string, extra: string) =>
		extra ? texto.replace(new RegExp(`(^|;\\s*)(${directiva} [^;]*)`), `$1$2 ${extra}`) : texto;
	return sumar(sumar(csp, 'img-src', origen(fotos)), 'connect-src', origen(s3));
}
