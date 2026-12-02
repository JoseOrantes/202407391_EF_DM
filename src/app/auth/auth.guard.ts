import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';

import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = async () => {
  const router = inject(Router);
  try {
    return (await inject(AuthService).getToken()) ? true : router.createUrlTree(['/login']);
  } catch (error) {
    console.error('No se pudo recuperar la sesión.', error);
    return router.createUrlTree(['/login']);
  }
};
