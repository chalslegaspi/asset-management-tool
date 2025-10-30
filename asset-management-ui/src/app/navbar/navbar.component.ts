import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common'; // <-- Add this import
import { AuthService } from '../auth.service'; // <-- import AuthService

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css'],
  standalone: true,
  imports: [RouterModule, CommonModule], // <-- Add CommonModule here
})
export class NavbarComponent {
  constructor(
    private router: Router,
    public auth: AuthService // <-- inject AuthService
  ) {}

  logout() {
    this.auth.logout(); // Clear token, role, username
    this.router.navigate(['/login']);
  }
}