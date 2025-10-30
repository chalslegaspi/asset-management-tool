import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';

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
}

@Injectable({
  providedIn: 'root'
})
export class AssetService {
  private apiUrl = 'http://localhost:5000/assets';
  private assetsSubject = new BehaviorSubject<Asset[]>([]);
  public assets$ = this.assetsSubject.asObservable();

  constructor(private http: HttpClient) { }

  getAssets(): Observable<Asset[]> {
    // Always update the subject when fetching from API
    this.http.get<Asset[]>(this.apiUrl).subscribe(assets => this.assetsSubject.next(assets));
    return this.assets$;
  }

  getAsset(id: number): Observable<Asset> {
    return this.http.get<Asset>(`${this.apiUrl}/${id}`);
  }

  addAsset(asset: Asset, token?: string): Observable<any> {
    const options = token ? { headers: { Authorization: 'Bearer ' + token } } : {};
    return this.http.post<Asset>(this.apiUrl, asset, options).pipe(
      tap((newAsset: Asset) => {
        // Immediately update the cache for table
        const current = this.assetsSubject.value;
        this.assetsSubject.next([...current, newAsset]);
      })
    );
  }

  updateAsset(id: number, asset: Asset, token: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, asset, {
      headers: { Authorization: 'Bearer ' + token }
    });
  }

  deleteAsset(id: number, token: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      headers: { Authorization: 'Bearer ' + token }
    });
  }
}