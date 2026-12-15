import { modoInventario } from '#lib/server/ajustes.ts';
import { base } from '#lib/server/db/index.ts';
import { listarProductos } from '#lib/server/productos.ts';
import { etiquetas, hojas, leerPedido, lineas } from '#lib/etiquetas.ts';

// A16 · Imprimir etiquetas (RA-14): un GET que no guarda nada; números inexistentes se ignoran
export function load({ url }) {
	const { numeros, sobranPrendas, escritas } = leerPedido(url.searchParams);
	const modo = modoInventario(base());
	const porNumero = new Map(listarProductos(base()).map((p) => [p.numero, p]));
	const prendas = numeros.flatMap((n) => {
		const p = porNumero.get(n);
		if (!p) return [];
		const { numero, referencia, nombre, precio, mini } = p;
		return [{ numero, referencia, nombre, precio, mini, lineas: lineas(p, modo, escritas) }];
	});
	const { lista, sobran } = etiquetas(prendas);
	// Con el logo atrás salvo que se elija "Sin reverso" (#105)
	const conReverso = url.searchParams.get('reverso') !== 'no';
	return { prendas, hojas: hojas(lista), total: lista.length, sobranPrendas, sobran, conReverso };
}
