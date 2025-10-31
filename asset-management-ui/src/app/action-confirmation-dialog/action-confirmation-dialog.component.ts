import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export interface ActionConfirmData {
  action: string;
  assetId?: number;
}

@Component({
  selector: 'app-action-confirmation-dialog',
  template: `
    <h2 mat-dialog-title>Confirm {{ data.action | titlecase }} Action</h2>
    <mat-dialog-content>
      <p>
        Please enter your password to confirm the <strong>{{ data.action }}</strong> for asset ID: <strong>{{data.assetId}}</strong>.
      </p>
      <form [formGroup]="form">
        <mat-form-field appearance="fill" style="width: 100%;">
          <mat-label>Password</mat-label>
          <input matInput [type]="hidePassword ? 'password' : 'text'" formControlName="password" required>
          <button mat-icon-button matSuffix (click)="hidePassword = !hidePassword" type="button">
            <mat-icon>{{hidePassword ? 'visibility_off' : 'visibility'}}</mat-icon>
          </button>
          <mat-error *ngIf="form.get('password')?.invalid">Password is required</mat-error>
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="cancel()">Cancel</button>
      <button mat-flat-button color="warn" (click)="confirm()" [disabled]="form.invalid">Confirm</button>
    </mat-dialog-actions>
  `,
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule
  ]
})
export class ActionConfirmationDialogComponent {
  form: FormGroup;
  hidePassword = true;

  constructor(
    public dialogRef: MatDialogRef<ActionConfirmationDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ActionConfirmData,
    private fb: FormBuilder
  ) {
    this.form = this.fb.group({
      password: ['', Validators.required]
    });
  }

  confirm() {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value.password);
    }
  }

  cancel() {
    this.dialogRef.close(null);
  }
}