import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AssetService, Asset } from '../asset.service';

@Component({
  selector: 'app-main-page',
  templateUrl: './main-page.component.html',
  styleUrls: ['./main-page.component.css'],
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatProgressSpinnerModule
  ]
})
export class MainPageComponent implements OnInit {
  loading = true;
  error = '';
  assets: Asset[] = [];
  terminalCounts: { terminal: string, count: number }[] = [];

  recentlyAdded: Asset[] = [];
  recentlyUpdated: Asset[] = [];

  terminalList = [
    { name: 'Terminal 1', code: 'T1' },
    { name: 'Terminal 2', code: 'T2' },
    { name: 'Terminal 3', code: 'T3' },
    { name: 'MHS DFC', code: 'MHS DFC' }
  ];

  constructor(private assetService: AssetService) {}

  ngOnInit() {
    // Load all assets (existing code)
    this.assetService.getAssets().subscribe({
      next: (data: Asset[]) => {
        this.assets = data;
        this.terminalCounts = this.terminalList.map(t => ({
          terminal: t.name,
          count: this.assets.filter(a => a['Terminal'] === t.code).length
        }));
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load assets';
        this.loading = false;
      }
    });

    // Load recently added assets
    this.assetService.getRecentlyAddedAssets().subscribe({
      next: data => this.recentlyAdded = data,
      error: () => this.recentlyAdded = []
    });

    // Load recently updated assets
    this.assetService.getRecentlyUpdatedAssets().subscribe({
      next: data => this.recentlyUpdated = data,
      error: () => this.recentlyUpdated = []
    });
  }
}