import { Component, ViewChild, AfterViewInit, OnInit, Input, OnChanges, SimpleChanges } from '@angular/core';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar'; // <-- ADD THIS!
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AssetService, Asset } from '../asset.service';
import { AuthService } from '../auth.service';
import { AssetDetailsDialogComponent } from '../asset-details-dialog/asset-details-dialog.component';
import { FilterDialogComponent } from '../filter-dialog/filter-dialog.component';
import { ExportDialogComponent } from '../export-dialog/export-dialog.component';

@Component({
  selector: 'app-asset-table',
  templateUrl: './asset-table.component.html',
  styleUrls: ['./asset-table.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatIconModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDialogModule,
    ExportDialogComponent
  ]
})
export class AssetTableComponent implements OnInit, AfterViewInit, OnChanges {
  @Input() assets: Asset[] | null = null;

  displayedColumns: string[] = [
    'Terminal',
    'Location',
    'Type',
    'End_User',
    'Host_Name',
    'DA_Asset'
  ];

  dataSource = new MatTableDataSource<Asset>([]);
  loading = true;

  searchValue: string = '';
  columnFilters: { [key: string]: string } = {};

  terminalOptions: string[] = [];
  locationOptions: string[] = [];
  typeOptions: string[] = [];

  selectedTerminal: string = '';
  selectedLocation: string = '';
  selectedType: string = '';

  currentYear = new Date().getFullYear();

  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor(
    private assetService: AssetService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar, // <-- ADD THIS!
    public auth: AuthService
  ) {}

  ngOnInit() {
    this.loading = true;
    if (this.assets) {
      this.setData(this.assets);
      this.loading = false;
    } else {
      this.assetService.getAssets().subscribe({
        next: (assets: Asset[]) => {
          this.setData(assets);
          this.loading = false;
        },
        error: () => {
          this.loading = false;
        }
      });
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['assets'] && this.assets) {
      this.setData(this.assets);
    }
  }

  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
  }

  setData(assets: Asset[]) {
    this.dataSource.data = assets;
    this.terminalOptions = Array.from(new Set(assets.map(a => a.Terminal))).sort();
    this.locationOptions = Array.from(new Set(assets.map(a => a.Location))).sort();
    this.typeOptions = Array.from(new Set(assets.map(a => a.Type))).sort();
    this.setFilterPredicate();
  }

  setFilterPredicate() {
    this.dataSource.filterPredicate = (data: Asset, filter: string) => {
      if (this.selectedTerminal && data.Terminal !== this.selectedTerminal) return false;
      if (this.selectedLocation && data.Location !== this.selectedLocation) return false;
      if (this.selectedType && data.Type !== this.selectedType) return false;
      if (this.searchValue) {
        const dataStr = Object.values(data).join(' ').toLowerCase();
        if (!dataStr.includes(this.searchValue.toLowerCase())) return false;
      }
      const filters = JSON.parse(filter || '{}');
      for (const column of Object.keys(this.columnFilters)) {
        if (this.columnFilters[column]) {
          const val = (data[column] || '').toString().toLowerCase();
          if (!val.includes(this.columnFilters[column].toLowerCase())) return false;
        }
      }
      return true;
    };
    this.dataSource.filter = JSON.stringify(this.columnFilters);
  }

  filterByHeaderDropdown() { this.setFilterPredicate(); }
  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.searchValue = filterValue;
    this.setFilterPredicate();
  }
  clearSearch() { this.searchValue = ''; this.setFilterPredicate(); }
  applyColumnFilters() { this.setFilterPredicate(); }
  clearColumnFilters() { this.columnFilters = {}; this.setFilterPredicate(); }

  openFilterDialog() {
    const dialogRef = this.dialog.open(FilterDialogComponent, {
      width: '700px',
      data: {
        searchValue: this.searchValue,
        columnFilters: { ...this.columnFilters },
        selectedTerminal: this.selectedTerminal,
        selectedLocation: this.selectedLocation,
        selectedType: this.selectedType,
        terminalOptions: this.terminalOptions,
        locationOptions: this.locationOptions,
        typeOptions: this.typeOptions,
        displayedColumns: this.displayedColumns
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.searchValue = result.searchValue;
        this.columnFilters = result.columnFilters;
        this.selectedTerminal = result.selectedTerminal;
        this.selectedLocation = result.selectedLocation;
        this.selectedType = result.selectedType;
        this.setFilterPredicate();
      }
    });
  }

  editAsset(updatedAsset: Asset) {
    const idx = this.dataSource.data.findIndex(a => a.ID === updatedAsset.ID);
    if (idx > -1) {
      this.dataSource.data[idx] = { ...updatedAsset };
      this.dataSource._updateChangeSubscription();
      this.showSnackBar('Asset updated successfully!'); // <-- ADD
    }
  }

  deleteAsset(id: number) {
    if (!this.auth.isAdmin()) return;
    this.assetService.deleteAsset(id, this.auth.getToken()).subscribe({
      next: () => {
        this.dataSource.data = this.dataSource.data.filter(a => a.ID !== id);
        this.dataSource._updateChangeSubscription();
        this.showSnackBar('Asset deleted successfully!'); // <-- ADD
      },
      error: (err) => {
        this.showSnackBar('Failed to delete asset.'); // <-- ADD
      }
    });
  }

  exportToCSV() {
    const allColumns = this.dataSource.data.length > 0 ? Object.keys(this.dataSource.data[0]) : [];
    const dialogRef = this.dialog.open(ExportDialogComponent, {
      width: '400px',
      data: { allColumns }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (!result) return;
      let columnsToExport = allColumns;
      if (!result.exportAll && result.columns) {
        columnsToExport = result.columns;
      }
      const filteredData = this.dataSource.filteredData;
      const csvRows = [];
      csvRows.push(columnsToExport.join(','));
      for (const row of filteredData) {
        const values = columnsToExport.map(col => {
          let val = row[col];
          if (val === undefined || val === null) return '';
          val = val.toString().replace(/"/g, '""');
          if (val.includes(',')) val = `"${val}"`;
          return val;
        });
        csvRows.push(values.join(','));
      }
      const csvContent = csvRows.join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.setAttribute('download', `assets_export_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  }

  showAssetDetails(asset: Asset) {
    const dialogRef = this.dialog.open(AssetDetailsDialogComponent, {
      data: asset,
      width: '400px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (!result) return;
      if (result.action === 'edit') {
        this.editAsset(result.asset);
      }
      if (result.action === 'delete') {
        this.deleteAsset(result.asset.ID);
      }
    });
  }

  // --- ADD THIS SNACKBAR HELPER ---
  showSnackBar(message: string) {
    this.snackBar.open(message, 'Close', {
      duration: 2500,
      horizontalPosition: 'right',
      verticalPosition: 'bottom',
      panelClass: 'custom-snackbar'
    });
  }
}