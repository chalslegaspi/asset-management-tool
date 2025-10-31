import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatRadioModule } from '@angular/material/radio';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { LogService } from '../log.service'; // <-- ADD THIS

@Component({
  selector: 'app-export-dialog',
  templateUrl: './export-dialog.component.html',
  styleUrls: ['./export-dialog.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatRadioModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule
  ]
})
export class ExportDialogComponent {
  columns: string[];
  selectedColumns: Set<string>;
  exportAll: boolean = true;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { allColumns: string[] },
    public dialogRef: MatDialogRef<ExportDialogComponent>,
    private logService: LogService // <-- ADD THIS
  ) {
    this.columns = data.allColumns;
    this.selectedColumns = new Set(this.columns);
  }

  onExport() {
    const result = this.exportAll
      ? { exportAll: true }
      : { exportAll: false, columns: Array.from(this.selectedColumns) };

    // LOG EXPORT ACTION
    this.logService.log(
      'export',
      this.exportAll
        ? `Exported all columns: [${this.columns.join(', ')}]`
        : `Exported selected columns: [${Array.from(this.selectedColumns).join(', ')}]`,
      localStorage.getItem('username') || 'unknown'
    );

    this.dialogRef.close(result);
  }

  toggleColumn(col: string, event: any) {
    if (event.checked) this.selectedColumns.add(col);
    else this.selectedColumns.delete(col);
  }
}