import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AssetTableComponent } from '../asset-table/asset-table.component';
import { AssetService, Asset } from '../asset.service';

// Material modules for spinner and error styles
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-terminal-table',
  templateUrl: './terminal-table.component.html',
  styleUrls: ['./terminal-table.component.css'],
  standalone: true,
  imports: [CommonModule, AssetTableComponent, MatProgressSpinnerModule]
})
export class TerminalTableComponent implements OnInit {
  assets: Asset[] = [];
  terminalCode: string = '';
  loading = true;
  error = '';

  terminalNames: { [key: string]: string } = {
    'T1': 'Terminal 1',
    'T2': 'Terminal 2',
    'T3': 'Terminal 3',
    'MHS DFC': 'MHS DFC'
  };

  constructor(
    private route: ActivatedRoute,
    private assetService: AssetService
  ) {}

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      this.terminalCode = params.get('code') || '';
      this.loadAssets();
    });
  }

  loadAssets() {
    this.loading = true;
    this.assetService.getAssets().subscribe({
      next: (data: Asset[]) => {
        this.assets = data.filter(a => a['Terminal'] === this.terminalCode);  // <-- FIXED HERE
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load assets';
        this.loading = false;
      }
    });
  }

  get terminalName() {
    return this.terminalNames[this.terminalCode] || this.terminalCode;
  }
}