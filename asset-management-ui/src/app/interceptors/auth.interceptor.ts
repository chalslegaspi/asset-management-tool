import { Injectable } from '@angular/core';
import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError, BehaviorSubject, of } from 'rxjs';
import { catchError, filter, take, switchMap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';

/**
 * Updated AuthInterceptor with refresh-token retry logic.
 *
 * Expectations from AuthService used here:
 * - getAccessToken(): string | null
 * - refreshAccessToken(): Observable<boolean>  // emits true when refresh succeeded
 * - clearAuth(): void                         // clear tokens and any stored auth
 * - logout(): Observable<boolean>             // optionally call to notify server and clear cookie
 *
 * Behavior:
 * - Attaches Authorization: Bearer <accessToken> when token exists.
 * - On 401/403 it attempts a refresh (coalesces concurrent refreshes).
 * - If refresh succeeds, retries the original request with new token.
 * - If refresh fails, clears auth and navigates to /login.
 *
 * Notes:
 * - Assumes refresh endpoint uses HttpOnly cookie so client doesn't send refresh token in JS.
 * - adjust paths (e.g., exclude /api/login and /api/refresh) if desired.
 */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private refreshInProgress = false;
  private refreshSubject: BehaviorSubject<string | null> = new BehaviorSubject<string | null>(null);

  constructor(private auth: AuthService, private router: Router) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = (this.auth && typeof this.auth.getAccessToken === 'function')
      ? this.auth.getAccessToken()
      : localStorage.getItem('token');

    let cloned = req;
    if (token) {
      cloned = this.addAuthHeader(req, token);
    }

    return next.handle(cloned).pipe(
      catchError((err: HttpErrorResponse) => {
        // Only attempt refresh on authentication errors
        if (err.status === 401 || err.status === 403) {
          // If the request was to login/refresh endpoints, don't try refresh to avoid loops
          if (req.url.endsWith('/api/login') || req.url.endsWith('/api/refresh') || req.url.endsWith('/api/logout')) {
            this.clearAndNavigate();
            return throwError(() => err);
          }
          return this.handle401Error(cloned, next);
        }
        return throwError(() => err);
      })
    );
  }

  private addAuthHeader(req: HttpRequest<any>, token: string): HttpRequest<any> {
    return req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  private handle401Error(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // If a refresh is already in progress, queue the request until it's done
    if (this.refreshInProgress) {
      return this.refreshSubject.pipe(
        filter(token => token !== null),
        take(1),
        switchMap((newToken) => {
          if (newToken) {
            return next.handle(this.addAuthHeader(req, newToken));
          }
          this.clearAndNavigate();
          return throwError(() => new Error('Refresh failed'));
        })
      );
    }

    // Start a new refresh flow
    this.refreshInProgress = true;
    this.refreshSubject.next(null);

    const refresh$ = (this.auth && typeof this.auth.refreshAccessToken === 'function')
      ? this.auth.refreshAccessToken()
      : of(false);

    return refresh$.pipe(
      switchMap((ok: boolean) => {
        this.refreshInProgress = false;
        if (ok) {
          const newToken = (this.auth && typeof this.auth.getAccessToken === 'function')
            ? this.auth.getAccessToken()
            : localStorage.getItem('token');

          this.refreshSubject.next(newToken || null);

          if (newToken) {
            return next.handle(this.addAuthHeader(req, newToken));
          } else {
            this.clearAndNavigate();
            return throwError(() => new Error('No token after refresh'));
          }
        } else {
          this.refreshSubject.next(null);
          this.clearAndNavigate();
          return throwError(() => new Error('Refresh failed'));
        }
      }),
      catchError((refreshErr) => {
        this.refreshInProgress = false;
        this.refreshSubject.next(null);
        this.clearAndNavigate();
        return throwError(() => refreshErr);
      })
    );
  }

  private clearAndNavigate() {
    try {
      if (this.auth && typeof this.auth.clearAuth === 'function') {
        this.auth.clearAuth();
      } else if (this.auth && typeof this.auth.logout === 'function') {
        // call logout to clear server-side cookie if implemented, but don't rely on it
        try { this.auth.logout().subscribe(); } catch (e) { /* ignore */ }
      } else {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        localStorage.removeItem('role');
      }
    } catch (e) {
      // ignore cleanup errors
    }
    if (typeof window !== 'undefined') {
      try { this.router.navigate(['/login']); } catch (e) { /* ignore */ }
    }
  }
}