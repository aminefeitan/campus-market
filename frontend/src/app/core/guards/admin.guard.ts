import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.initialized()) {
    await authService.initSession();
  }

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/connexion'], {
      queryParams: { returnUrl: state.url },
    });
  }

  if (authService.isAdmin()) {
    return true;
  }

  return router.createUrlTree(['/acces-refuse']);
};

export const etudiantGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.initialized()) {
    await authService.initSession();
  }

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/connexion'], {
      queryParams: { returnUrl: state.url },
    });
  }

  if (authService.isEtudiant()) {
    return true;
  }

  return router.createUrlTree(['/acces-refuse']);
};
