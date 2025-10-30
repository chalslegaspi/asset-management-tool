import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class AdminGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(): boolean {
    if (!this.auth.isAdmin()) {
      // Optionally, navigate to a "not authorized" page or login
      this.router.navigate(['/login']);
      return false;
    }
    return true;
  }
}