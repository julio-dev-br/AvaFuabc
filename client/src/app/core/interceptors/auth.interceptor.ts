import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AlertsService } from '../services/alerts.service';

let exibindoAvisoExpiracao = false;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const alerts = inject(AlertsService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const isRotaAuth =
        req.url.includes('/auth/signin') ||
        req.url.includes('/auth/signup') ||
        req.url.includes('/auth/login');

      const tinhaToken = Boolean(localStorage.getItem('accessToken'));
      const jaEstaNaTelaPublica =
        router.url.startsWith('/login') || router.url.startsWith('/cadastro');

      if (error.status === 401 && !isRotaAuth && tinhaToken && !jaEstaNaTelaPublica) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('usuario');
        localStorage.removeItem('user');

        if (!exibindoAvisoExpiracao) {
          exibindoAvisoExpiracao = true;
          alerts.erro('Sua sessão expirou. Faça login novamente para continuar.');
          setTimeout(() => {
            exibindoAvisoExpiracao = false;
          }, 3000);
        }

        router.navigate(['/login']);
      }

      return throwError(() => error);
    })
  );
};
