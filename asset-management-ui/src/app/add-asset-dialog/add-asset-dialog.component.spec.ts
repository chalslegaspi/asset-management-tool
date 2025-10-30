import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { FormBuilder, FormGroup, FormControl, Validators } from '@angular/forms';

@Component({
  selector: 'app-add-asset-dialog',
  templateUrl: './add-asset-dialog.component.html',
  styleUrls: ['./add-asset-dialog.component.css'],
  standalone: true
})
export class AddAssetDialogComponent {
  allColumns: string[] = [
    'Terminal', 'Location', 'Type', 'End_User', 'Host_Name', 'DA_Asset',
    'Purpose', 'Model_Number', 'Serial_Number', 'Tag_Number', 'LPO', 'Remarks',
    'Asset_Belongs_to', 'Operating_System', 'System_Manufacturer', 'Total_Physical_Memory',
    'HardDisk', 'OSArchitecture', 'USB_LAN_Extender', 'PATH_A_IP', 'PATH_A_SubnestMask',
    'PATH_A_Gateway', 'PATH_B_IP', 'PATH_B_SubnestMask', 'PATH_B_Gateway', 'MS_Office', 'AntiVirus'
  ];

  // Columns required for validation, adjust as needed
  requiredFields: string[] = ['Terminal', 'Location', 'Type'];

  addAll: boolean = true;
  selectedColumns: string[] = [...this.allColumns];
  assetForm: FormGroup;

  constructor(
    private dialogRef: MatDialogRef<AddAssetDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.assetForm = this.buildForm(this.selectedColumns);
  }

  buildForm(columns: string[]): FormGroup {
    const group: any = {};
    for (const col of this.allColumns) {
      if (this.requiredFields.includes(col)) {
        group[col] = new FormControl('', Validators.required);
      } else {
        group[col] = new FormControl('');
      }
    }
    return new FormGroup(group);
  }

  onColumnsChange() {
    if (this.addAll) {
      this.selectedColumns = [...this.allColumns];
    }
    // Optionally reset fields for removed columns
    for (const col of this.allColumns) {
      if (!this.selectedColumns.includes(col)) this.assetForm.get(col)?.reset();
    }
  }

  onSubmit() {
    if (this.assetForm.valid) {
      // Only send the fields for selected columns
      const asset: { [key: string]: any } = {};
      for (const col of this.selectedColumns) {
        asset[col] = this.assetForm.get(col)?.value ?? '';
      }
      this.dialogRef.close(asset);
    }
  }

  onCancel() {
    this.dialogRef.close();
  }
}