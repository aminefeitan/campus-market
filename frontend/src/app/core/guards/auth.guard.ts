import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.initialized()) {
    await authService.initSession();
  }

  if (authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/connexion'], {
    queryParams: { returnUrl: state.url },
  });
};

export const guestGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.initialized()) {
    await authService.initSession();
  }

  if (!authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree([authService.isAdmin() ? '/admin' : '/']);
};
