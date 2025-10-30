import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { NavbarComponent } from './navbar/navbar.component';
import { FooterComponent } from './footer/footer.component';
import { SidebarComponent } from './sidebar/sidebar.component';
import { AddAssetDialogComponent } from './add-asset-dialog/add-asset-dialog.component';
import { AssetService } from './asset.service';
import { CommonModule } from '@angular/common';
import { MatDialog } from '@angular/material/dialog';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    NavbarComponent,
    FooterComponent,
    SidebarComponent,
    AddAssetDialogComponent,
    RouterModule
  ],
})
export class AppComponent {
  title = 'asset-management-tool';

  constructor(
    private router: Router,
    private dialog: MatDialog,
    private assetService: AssetService
  ) {}

  get isLoginPage(): boolean {
    return this.router.url === '/login';
  }

  openAddDialog() {
    const dialogRef = this.dialog.open(AddAssetDialogComponent, {
      width: '400px'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.assetService.addAsset(result).subscribe({
          next: () => { /* No need to manually update table; service does it */ }
        });
      }
    });
  }
}