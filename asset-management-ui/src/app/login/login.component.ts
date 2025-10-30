import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
})
export class LoginComponent {
  loginForm: FormGroup;
  errorMsg: string = '';
  showPassword: boolean = false; // <-- Added for show/hide password

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      username: ['', Validators.required],
      password: ['', Validators.required],
    });
  }

  toggleShowPassword() {
    this.showPassword = !this.showPassword;
  }

  onSubmit() {
    if (this.loginForm.valid) {
      const loginData = this.loginForm.value;
      this.http.post<any>('http://localhost:5000/api/login', loginData)
        .subscribe({
          next: (response) => {
            if (response.success) {
              // Store token, role, username
              localStorage.setItem('token', response.token);
              localStorage.setItem('role', response.role);
              localStorage.setItem('username', response.username);

              this.errorMsg = '';
              this.router.navigate(['/main']);
            } else {
              this.errorMsg = response.message || 'Login failed.';
            }
          },
          error: (error) => {
            this.errorMsg = error.error?.message || 'Server error. Try again.';
          }
        });
    }
  }
}