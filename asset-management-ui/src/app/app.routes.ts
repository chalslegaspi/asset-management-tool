import { Routes } from '@angular/router';
import { LoginComponent } from './login/login.component';
import { MainPageComponent } from './main-page/main-page.component';
import { AssetTableComponent } from './asset-table/asset-table.component';
import { TerminalTableComponent } from './terminal-table/terminal-table.component';
import { AdminGuard } from './admin.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'main', component: MainPageComponent },
  // asset table for all assets (admin only)
  { path: 'assets', component: AssetTableComponent, canActivate: [AdminGuard] },
  // asset table for selected terminal (sidebar navigation)
  { path: 'terminal/:code', component: TerminalTableComponent },
];