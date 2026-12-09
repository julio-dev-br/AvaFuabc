import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AlertsService } from '../services/alerts.service';

let redirecionandoSessaoExpirada = false;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const alerts = inject(AlertsService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const isRotaAuth =
        req.url.includes('/auth/login') ||
        req.url.includes('/auth/alterar-senha');

      if (error.status === 401 && !isRotaAuth && !redirecionandoSessaoExpirada) {
        redirecionandoSessaoExpirada = true;

        localStorage.removeItem('accessToken');
        localStorage.removeItem('usuario');
        localStorage.removeItem('user');

        alerts.info('Sua sessão expirou. Faça login novamente para continuar.');
        router.navigate(['/login']).finally(() => {
          setTimeout(() => {
            redirecionandoSessaoExpirada = false;
          }, 1500);
        });
      }

      return throwError(() => error);
    })
  );
};
