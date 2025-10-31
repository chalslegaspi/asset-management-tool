import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment';

@Injectable({ providedIn: 'root' })
export class LogService {
  // Use environment apiBaseUrl or apiBase if provided, otherwise fall back to '/api' for dev proxy
  private API_BASE = ((environment.apiBaseUrl || environment.apiBase || '') .replace(/\/+$/, '')) || '/api';
  private LOG_URL = `${this.API_BASE}/logs`; // plural to match backend

  constructor(private http: HttpClient) {}

  log(action: string, detail: string, user: string) {
    const logEntry = {
      action,
      detail,
      user,
      timestamp: new Date().toISOString()
    };

    // Fire-and-forget but report errors to console for debugging
    this.http.post(this.LOG_URL, logEntry).subscribe({
      next: () => {},
      error: (err) => console.error('Log service error:', err)
    });
  }
}