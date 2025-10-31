import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { JwtHelperService } from '@auth0/angular-jwt';
import { Router } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { tap, catchError, map, shareReplay, finalize } from 'rxjs/operators';
import { environment } from '../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private jwtHelper = new JwtHelperService();
  private accessToken: string | null = null;
  private refreshInFlight$: Observable<boolean> | null = null;

  // Build a safe API base URL:
  // - If environment provides a full base (apiBaseUrl or apiBase), use it (trim trailing slash).
  // - If not provided (empty string when using dev proxy), default to '/api' so requests go to relative /api/...
  private API_BASE = ((environment.apiBaseUrl || environment.apiBase || '') .replace(/\/+$/, '')) || '/api';

  constructor(private http: HttpClient, private router: Router) {}

  getAccessToken(): string | null {
    return this.accessToken;
  }

  getUsername(): string {
    return localStorage.getItem('username') || '';
  }

  getRole(): string {
    return localStorage.getItem('role') || '';
  }

  isAdmin(): boolean {
    return this.getRole().toLowerCase() === 'admin';
  }

  isUser(): boolean {
    return this.getRole().toLowerCase() === 'user';
  }

  isLoggedIn(): boolean {
    const token = this.accessToken || localStorage.getItem('token') || null;
    return !!token && !this.jwtHelper.isTokenExpired(token);
  }

  login(username: string, password: string): Observable<boolean> {
    const url = `${this.API_BASE}/login`;
    return this.http.post<any>(url, { username, password }, { withCredentials: true }).pipe(
      tap(response => {
        if (!response || !response.token) throw new Error('Invalid login response');
        this.accessToken = response.token;
        if (response.username) localStorage.setItem('username', response.username);
        if (response.role) localStorage.setItem('role', response.role);
        localStorage.setItem('token', response.token);
      }),
      map(() => true),
      catchError(err => {
        this.clearAuth();
        return throwError(() => err);
      })
    );
  }

  refreshAccessToken(): Observable<boolean> {
    if (this.refreshInFlight$) return this.refreshInFlight$;

    const url = `${this.API_BASE}/refresh`;
    const req$ = this.http.post<any>(url, {}, { withCredentials: true }).pipe(
      tap(response => {
        if (!response || !response.token) throw new Error('No token in refresh response');
        this.accessToken = response.token;
        localStorage.setItem('token', response.token);
      }),
      map(() => true),
      catchError(() => {
        this.clearAuth();
        return of(false);
      }),
      shareReplay(1),
      finalize(() => (this.refreshInFlight$ = null))
    );

    this.refreshInFlight$ = req$;
    return req$;
  }

  clearAuth() {
    this.accessToken = null;
    localStorage.removeItem('username');
    localStorage.removeItem('role');
    localStorage.removeItem('token');
  }

  logout(): Observable<boolean> {
    const url = `${this.API_BASE}/logout`;
    return this.http.post<any>(url, {}, { withCredentials: true }).pipe(
      tap(() => {
        this.clearAuth();
        try { this.router.navigate(['/login']); } catch {}
      }),
      map(() => true),
      catchError(() => {
        this.clearAuth();
        try { this.router.navigate(['/login']); } catch {}
        return of(false);
      })
    );
  }
}