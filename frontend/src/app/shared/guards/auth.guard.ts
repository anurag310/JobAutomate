import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';

/**
 * Functional Route Guard for Authenticated Users
 * Prevents unauthenticated routing to app shell panels (Dashboard, Jobs, Tracker, Resume AI)
 */
export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const token = localStorage.getItem('token');

  if (token) {
    return true;
  }

  // Redirect to login page if unauthenticated
  router.navigate(['/login']);
  return false;
};
