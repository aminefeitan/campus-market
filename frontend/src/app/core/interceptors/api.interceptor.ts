import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { extractApiError } from '../models/api.models';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function readCookie(cookieHeader: string, name: string): string | null {
  if (!cookieHeader) {
    return null;
  }
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const document = inject(DOCUMENT);
  const router = inject(Router);
  const authService = inject(AuthService);
  const toastService = inject(ToastService);

  const isApiOrPhoto = req.url.startsWith('/api') || req.url.startsWith('/photos');
  let modifiedReq = isApiOrPhoto ? req.clone({ withCredentials: true }) : req;

  if (req.url.startsWith('/api')) {
    const headers: Record<string, string> = {};
    const tabToken = sessionStorage.getItem('cm_tab_token');
    if (tabToken && !modifiedReq.headers.has('X-CM-Tab-Token')) {
      headers['X-CM-Tab-Token'] = tabToken;
    }
    if (MUTATING_METHODS.has(req.method.toUpperCase())) {
      const xsrfToken = readCookie(document.cookie ?? '', 'XSRF-TOKEN');
      if (xsrfToken && !modifiedReq.headers.has('X-XSRF-TOKEN')) {
        headers['X-XSRF-TOKEN'] = xsrfToken;
      }
    }
    if (Object.keys(headers).length > 0) {
      modifiedReq = modifiedReq.clone({ setHeaders: headers });
    }
  }

  return next(modifiedReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && req.url.startsWith('/api')) {
        const isAuthEndpoint =
          req.url.includes('/api/auth/me') ||
          req.url.includes('/api/auth/login') ||
          req.url.includes('/api/auth/register') ||
          req.url.includes('/api/auth/csrf');

        if (error.status === 401 && !isAuthEndpoint) {
          authService.clearSessionLocally();
          const currentUrl = router.url;
          if (!currentUrl.startsWith('/connexion')) {
            toastService.warning('Votre session a expiré. Veuillez vous reconnecter.', 'Session expirée');
            void router.navigate(['/connexion'], {
              queryParams: { returnUrl: currentUrl && currentUrl !== '/' ? currentUrl : undefined },
            });
          }
        } else if (error.status === 403) {
          const apiError = extractApiError(error, 'Accès refusé.');
          if (apiError.code === 'COMPTE_SUSPENDU') {
            authService.clearSessionLocally();
            toastService.error('Compte suspendu', 'Accès bloqué');
            if (!router.url.startsWith('/connexion')) {
              void router.navigate(['/connexion']);
            }
          } else if (!isAuthEndpoint) {
            toastService.error(apiError.message || 'Accès refusé.', 'Accès refusé');
          }
        }
      }
      return throwError(() => error);
    })
  );
};
