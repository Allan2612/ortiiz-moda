// La bolsa como panel lateral (#168): el ícono de la bolsa abre /bolsa encima de la página con shallow
// routing (la URL cambia y Atrás lo cierra). Sin JavaScript, con Ctrl/Cmd o en la misma bolsa, el link
// sigue siendo un link normal.
import { goto, preloadData } from '$app/navigation';
import { page } from '$app/state';
import type { PageData } from '../routes/bolsa/$types';

export async function abrirBolsa(e: MouseEvent) {
	if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
	if (page.url.pathname === '/bolsa' || page.state.bolsa) return;
	e.preventDefault();
	const r = await preloadData('/bolsa');
	if (r.type === 'loaded' && r.status === 200)
		await goto('/bolsa', { shallow: true, state: { bolsa: r.data as PageData } });
	else await goto('/bolsa');
}
