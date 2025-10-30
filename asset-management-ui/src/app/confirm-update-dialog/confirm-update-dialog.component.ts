import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { Asset } from '../asset.service';

export interface ConfirmUpdateDialogData {
  oldAsset: Asset;
  newAsset: Asset;
}

@Component({
  selector: 'app-confirm-update-dialog',
  template: `
    <h2 mat-dialog-title>Confirm asset update</h2>
    <mat-dialog-content>
      <table>
        <tr *ngFor="let key of keys">
          <td style="font-weight:bold;">{{ key }}</td>
          <td [ngClass]="isChanged(key) ? 'changed' : ''">
            <ng-container *ngIf="isChanged(key); else notChanged">
              <span class="old-value">{{ oldAsset[key] }}</span>
              <span class="arrow">→</span>
              <span class="new-value">{{ newAsset[key] }}</span>
            </ng-container>
            <ng-template #notChanged>
              {{ newAsset[key] }}
            </ng-template>
          </td>
        </tr>
      </table>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-raised-button color="primary" (click)="confirm()">Confirm</button>
      <button mat-stroked-button (click)="dialogRef.close(false)">Cancel</button>
    </mat-dialog-actions>
  `,
  styles: [`
    table { width:100%; border-collapse:collapse; background:#222; color:#fafafa;}
    td { padding:8px 12px; border-bottom:1px solid #444; vertical-align:middle;}
    tr:nth-child(even) { background:#333; }
    tr:nth-child(odd) { background:#222; }
    td:first-child { font-weight:bold; color:#64b5f6; width:40%; }
    h2[mat-dialog-title] { color: #90caf9; }
    .changed {
      background: #2c3e50;
      font-weight: bold;
      color: #ffe082;
    }
    .old-value {
      color: #ef5350;
      text-decoration: line-through;
      margin-right: 8px;
    }
    .arrow {
      margin: 0 8px;
      color: #90caf9;
      font-weight: bold;
    }
    .new-value {
      color: #26a69a;
      font-weight: bold;
    }
  `],
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule
  ]
})
export class ConfirmUpdateDialogComponent {
  keys: string[];
  oldAsset: Asset;
  newAsset: Asset;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: ConfirmUpdateDialogData,
    public dialogRef: MatDialogRef<ConfirmUpdateDialogComponent>
  ) {
    this.oldAsset = data.oldAsset;
    this.newAsset = data.newAsset;
    this.keys = Object.keys(this.newAsset);
  }

  isChanged(key: string): boolean {
    return this.oldAsset[key] !== this.newAsset[key];
  }

  confirm() {
    this.dialogRef.close(true);
  }
}