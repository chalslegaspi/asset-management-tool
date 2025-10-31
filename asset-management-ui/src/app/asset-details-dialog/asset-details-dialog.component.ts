import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { FormsModule } from '@angular/forms';
import { AssetService, Asset } from '../asset.service';
import { AuthService } from '../auth.service';
import { ActionConfirmationDialogComponent } from '../action-confirmation-dialog/action-confirmation-dialog.component';
import { HttpClientModule, HttpClient, HttpHeaders } from '@angular/common/http';
import { LogService } from '../log.service';

@Component({
  selector: 'app-asset-details-dialog',
  template: `
    <h2 mat-dialog-title>Asset Details</h2>
    <mat-dialog-content>
      <div *ngIf="!editMode">
        <div class="asset-table">
          <div class="asset-row" *ngFor="let key of keys">
            <div class="asset-key">{{ key }}</div>
            <div class="asset-value">{{ asset[key] }}</div>
          </div>
        </div>
      </div>
      <form *ngIf="editMode" autocomplete="off">
        <div class="edit-row" *ngFor="let key of keys">
          <mat-form-field appearance="fill" class="edit-field">
            <mat-label>{{ key }}</mat-label>
            <input matInput [(ngModel)]="asset[key]" name="{{key}}" [readonly]="key==='ID'" />
          </mat-form-field>
        </div>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-stroked-button mat-dialog-close>Close</button>
      <button mat-raised-button color="primary" *ngIf="auth.isAdmin() && !editMode" (click)="enableEdit()">Edit</button>
      <button mat-raised-button color="accent" *ngIf="editMode" (click)="onSave()" [disabled]="saving">Save</button>
      <button mat-stroked-button color="warn" *ngIf="editMode" (click)="cancelEdit()">Cancel</button>
      <button mat-stroked-button color="warn" *ngIf="auth.isAdmin()" (click)="onDelete()">Delete</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .asset-table { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
    .asset-row { display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #eee; }
    .asset-key { font-weight: 500; color: #3f51b5; min-width: 120px; }
    .asset-value { word-break: break-word; max-width: 250px; }
    .edit-row { margin-bottom: 10px; }
    .edit-field { width: 100%; }
    mat-dialog-actions { margin-top: 16px; display: flex; gap: 8px; justify-content: flex-end; }
  `],
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatInputModule,
    MatFormFieldModule,
    FormsModule,
    HttpClientModule
  ]
})
export class AssetDetailsDialogComponent {
  asset: Asset;
  keys: string[];
  editMode = false;
  originalAsset: Asset;
  saving = false;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: Asset,
    public dialogRef: MatDialogRef<AssetDetailsDialogComponent>,
    private assetService: AssetService,
    public auth: AuthService,
    private dialog: MatDialog,
    private http: HttpClient,
    private logService: LogService
  ) {
    this.asset = { ...data };
    this.originalAsset = { ...data };
    this.keys = Object.keys(this.asset);
  }

  enableEdit() {
    if (this.auth.isAdmin()) {
      this.editMode = true;
    }
  }

  cancelEdit() {
    this.asset = { ...this.originalAsset };
    this.editMode = false;
  }

  // Password confirmation before update
  onSave() {
    if (!this.auth.isAdmin()) return;
    const { ID, ...payload } = this.asset;

    const dialogRef = this.dialog.open(ActionConfirmationDialogComponent, {
      width: '400px',
      data: { action: 'update', assetId: this.asset.ID }
    });

    dialogRef.afterClosed().subscribe(password => {
      if (!password) return;

      this.http.post<any>(
        'http://localhost:5000/api/confirm-action',
        { password, action: 'update', assetId: this.asset.ID },
        this.getAuthHeaders()
      ).subscribe({
        next: () => {
          this.saving = true;
          this.assetService.updateAsset(this.asset.ID!, payload as Asset).subscribe({
            next: updatedAsset => {
              this.saving = false;
              this.editMode = false;
              this.asset = { ...updatedAsset };
              // LOG UPDATE — use AuthService to get username if available
              this.logService.log(
                'update',
                `Updated asset: ${JSON.stringify(updatedAsset)}`,
                this.auth.getUsername() || 'unknown'
              );
              this.dialogRef.close({ action: 'edit', asset: updatedAsset });
            },
            error: (err) => {
              this.saving = false;
              alert('Failed to update asset.');
            }
          });
        },
        error: (err) => {
          alert('Password confirmation failed. Asset update NOT performed.');
        }
      });
    });
  }

  onDelete() {
    if (!this.auth.isAdmin()) return;
    const dialogRef = this.dialog.open(ActionConfirmationDialogComponent, {
      width: '400px',
      data: { action: 'delete', assetId: this.asset.ID }
    });

    dialogRef.afterClosed().subscribe(password => {
      if (!password) return;

      this.http.post<any>(
        'http://localhost:5000/api/confirm-action',
        { password, action: 'delete', assetId: this.asset.ID },
        this.getAuthHeaders()
      ).subscribe({
        next: () => {
          if (confirm('Are you sure you want to delete this asset?')) {
            this.assetService.deleteAsset(this.asset.ID!).subscribe({
              next: () => {
                // LOG DELETE
                this.logService.log(
                  'delete',
                  `Deleted asset: ${JSON.stringify(this.asset)}`,
                  this.auth.getUsername() || 'unknown'
                );
                this.dialogRef.close({ action: 'delete', asset: this.asset });
              },
              error: (err) => {
                alert('Failed to delete asset.');
              }
            });
          }
        },
        error: (err) => {
          alert('Password confirmation failed. Asset deletion NOT performed.');
        }
      });
    });
  }

  private getAuthHeaders(): { headers?: HttpHeaders } {
    const token = (this.auth && typeof this.auth.getAccessToken === 'function')
      ? this.auth.getAccessToken()
      : localStorage.getItem('token');
    if (token) {
      return { headers: new HttpHeaders({ 'Authorization': `Bearer ${token}` }) };
    }
    return {};
  }
}