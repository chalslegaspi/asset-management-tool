import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LogService } from '../log.service';
import { AuthService } from '../auth.service';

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
  showPassword: boolean = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private logService: LogService,
    private authService: AuthService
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
    if (!this.loginForm.valid) return;

    const { username, password } = this.loginForm.value;
    console.log('Submitting login (via AuthService):', { username });

    this.authService.login(username, password).subscribe({
      next: (ok) => {
        console.log('LOGIN RESPONSE (handled by AuthService):', ok);
        if (ok) {
          this.errorMsg = '';
          this.logService.log('login', 'User logged in successfully.', this.authService.getUsername());
          this.router.navigate(['/main']);
        } else {
          this.errorMsg = 'Login failed.';
          this.logService.log('login_failed', `Login failed for ${username}`, username);
        }
      },
      error: (error) => {
        console.log('LOGIN ERROR (browser):', error);
        this.errorMsg = error?.error?.message || error?.message || 'Server error. Try again.';
        this.logService.log('login_failed', `Login error for ${username}: ${this.errorMsg}`, username);
      }
    });
  }
}