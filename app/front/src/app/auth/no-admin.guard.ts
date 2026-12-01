import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Guard to prevent ADMIN users from accessing user-only pages
 * like cart, orders, checkout, etc.
 * Redirects admins to the admin dashboard
 */
export const noAdminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  
  // If user is admin, redirect to admin dashboard
  if (auth.role() === 'ADMIN') {
    return router.createUrlTree(['/admin/dashboard']);
  }
  
  // Otherwise, allow access
  return auth.isLoggedIn() ? true : router.createUrlTree(['/login']);
};
