import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

function isTokenExpirado(token: string): boolean {
  try {
    const partes = token.split('.');
    if (partes.length !== 3) return true;

    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4;
    const base64Padded = pad ? base64 + '='.repeat(4 - pad) : base64;

    const payload = JSON.parse(atob(base64Padded));
    if (!payload?.exp) return false;

    const agoraSegundos = Math.floor(Date.now() / 1000);
    return payload.exp <= agoraSegundos;
  } catch {
    return true;
  }
}

export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const token = localStorage.getItem('accessToken');

  if (token && !isTokenExpirado(token)) {
    return true;
  }

  localStorage.removeItem('accessToken');
  localStorage.removeItem('usuario');
  localStorage.removeItem('user');

  router.navigate(['/login']);
  return false;
};
