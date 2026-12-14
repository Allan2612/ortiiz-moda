import { error } from '@sveltejs/kit';
import { ADMIN_PATH } from '$app/env/private';

export function load({ params }) {
	// Si no es la dirección secreta, se ve igual que una página que no existe
	if (`/${params.panel}` !== ADMIN_PATH) error(404, 'Not Found');
}
