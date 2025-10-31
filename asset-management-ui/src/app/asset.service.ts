import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../environments/environment';

export interface Asset {
  [key: string]: any;
  ID?: number;
  Terminal: string;
  Location: string;
  Purpose: string;
  Type: string;
  End_User: string;
  Host_Name: string;
  Model_Number: string;
  Serial_Number: string;
  Tag_Number: string;
  DA_Asset: string;
  LPO: string;
  Remarks: string;
  Asset_Belongs_to: string;
  Operating_System: string;
  System_Manufacturer: string;
  Total_Physical_Memory: string;
  HardDisk: string;
  OSArchitecture: string;
  USB_LAN_Extender: string;
  PATH_A_IP: string;
  PATH_A_SubnestMask: string;
  PATH_A_Gateway: string;
  PATH_B_IP: string;
  PATH_B_SubnestMask: string;
  PATH_B_Gateway: string;
  MS_Office: string;
  AntiVirus: string;
  CreatedAt?: string;
  UpdatedAt?: string;
}

@Injectable({ providedIn: 'root' })
export class AssetService {
  // Build API base that works with either:
  // - environment.apiBaseUrl (full backend URL),
  // - environment.apiBase (alias), or
  // - fall back to '/api' for the Angular dev-server proxy.
  private API_BASE = ((environment.apiBaseUrl || environment.apiBase || '').replace(/\/+$/, '')) || '/api';
  private apiUrl = `${this.API_BASE}/assets`;
  private assetsSubject = new BehaviorSubject<Asset[]>([]);
  public assets$ = this.assetsSubject.asObservable();

  constructor(private http: HttpClient, private auth: AuthService) {}

  private getAuthHeaders(): { headers?: HttpHeaders } {
    const token = this.auth.getAccessToken() || localStorage.getItem('token');
    if (token) return { headers: new HttpHeaders({ Authorization: `Bearer ${token}` }) };
    return {};
  }

  getAssets(): Observable<Asset[]> {
    return this.http.get<Asset[]>(this.apiUrl, this.getAuthHeaders())
      .pipe(tap(assets => this.assetsSubject.next(assets)));
  }

  getAsset(id: number): Observable<Asset> {
    return this.http.get<Asset>(`${this.apiUrl}/${id}`, this.getAuthHeaders());
  }

  addAsset(asset: Asset): Observable<Asset> {
    return this.http.post<Asset>(this.apiUrl, asset, this.getAuthHeaders())
      .pipe(tap(newAsset => {
        this.assetsSubject.next([...this.assetsSubject.value, newAsset]);
      }));
  }

  updateAsset(id: number, asset: Asset): Observable<Asset> {
    const { ID, ...payload } = asset;
    return this.http.put<Asset>(`${this.apiUrl}/${id}`, payload, this.getAuthHeaders())
      .pipe(tap(updated => {
        const current = this.assetsSubject.value;
        const index = current.findIndex(a => a.ID === id);
        if (index > -1) {
          current[index] = updated;
          this.assetsSubject.next([...current]);
        }
      }));
  }

  deleteAsset(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, this.getAuthHeaders())
      .pipe(tap(() => {
        this.assetsSubject.next(this.assetsSubject.value.filter(a => a.ID !== id));
      }));
  }

  getRecentlyAddedAssets(): Observable<Asset[]> {
    return this.http.get<Asset[]>(`${this.apiUrl}/recently-added`, this.getAuthHeaders());
  }

  getRecentlyUpdatedAssets(): Observable<Asset[]> {
    return this.http.get<Asset[]>(`${this.apiUrl}/recently-updated`, this.getAuthHeaders());
  }
}