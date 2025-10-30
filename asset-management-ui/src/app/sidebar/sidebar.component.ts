import { Component, Output, EventEmitter } from '@angular/core';
import { RouterModule } from '@angular/router';
import { MatNavList, MatListItem } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css'],
  standalone: true,
  imports: [
    RouterModule,
    MatNavList,
    MatListItem,
    MatIconModule,
    MatDividerModule
  ],
})
export class SidebarComponent {
  @Output() addAsset = new EventEmitter<void>();

  openAddDialog(event: Event) {
    event.preventDefault();
    this.addAsset.emit();
  }
}