import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatRadioModule } from '@angular/material/radio';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { LogService } from '../log.service'; // <-- ADD THIS

@Component({
  selector: 'app-add-asset-dialog',
  templateUrl: './add-asset-dialog.component.html',
  styleUrls: ['./add-asset-dialog.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatRadioModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule
  ]
})
export class AddAssetDialogComponent {
  columns: string[] = [];
  selectedColumns: Set<string> = new Set();
  addAll: boolean = true;
  asset: { [key: string]: string } = {};

  requiredColumns = ['Terminal', 'Location', 'Type'];

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { allColumns: string[] } | null,
    public dialogRef: MatDialogRef<AddAssetDialogComponent>,
    private snackBar: MatSnackBar,
    private logService: LogService // <-- ADD THIS
  ) {
    if (data && Array.isArray(data.allColumns) && data.allColumns.length > 0) {
      this.columns = data.allColumns;
    } else {
      this.columns = [
        'Terminal', 'Location', 'Type', 'End_User', 'Host_Name', 'DA_Asset',
        'Purpose', 'Model_Number', 'Serial_Number', 'Tag_Number', 'LPO', 'Remarks',
        'Asset_Belongs_to', 'Operating_System', 'System_Manufacturer', 'Total_Physical_Memory',
        'HardDisk', 'OSArchitecture', 'USB_LAN_Extender', 'PATH_A_IP', 'PATH_A_SubnestMask',
        'PATH_A_Gateway', 'PATH_B_IP', 'PATH_B_SubnestMask', 'PATH_B_Gateway', 'MS_Office', 'AntiVirus'
      ];
    }
    this.selectedColumns = new Set(this.columns);
    this.columns.forEach(col => this.asset[col] = '');
  }

  toggleColumn(col: string, event: any) {
    if (event.checked) this.selectedColumns.add(col);
    else this.selectedColumns.delete(col);
  }

  onAdd() {
    const assetToAdd: { [key: string]: string } = {};
    for (const col of this.columns) {
      if (this.addAll || this.selectedColumns.has(col)) {
        assetToAdd[col] = this.asset[col] ?? '';
      }
    }
    // LOG ASSET ADD
    this.logService.log(
      'add',
      `Added asset: ${JSON.stringify(assetToAdd)}`,
      localStorage.getItem('username') || 'unknown'
    );
    this.snackBar.open('Asset submitted!', 'Close', {
      duration: 5000,
      horizontalPosition: 'right',
      verticalPosition: 'bottom',
      panelClass: 'custom-snackbar'
    });
    this.dialogRef.close(assetToAdd);
  }

  isValid() {
    for (const col of this.requiredColumns) {
      if ((this.addAll || this.selectedColumns.has(col)) && !this.asset[col]) return false;
    }
    return true;
  }

  displayCol(col: string): string {
    return col.replace(/_/g, ' ');
  }
}