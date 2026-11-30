import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';
import { Api } from '../../core/api';
import { Role, User } from '../../core/models';

@Component({
  selector: 'app-admin-users',
  imports: [
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './admin-users.html',
  styleUrl: './admin-users.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUsers implements OnInit {
  private readonly api = inject(Api);
  private readonly snackBar = inject(MatSnackBar);

  readonly users = signal<User[]>([]);
  readonly loading = signal(true);
  readonly roles: Role[] = ['Student', 'Instructor', 'Admin'];

  fullName = '';
  email = '';
  password = '';
  role: Role = 'Student';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api
      .get<User[]>('/users')
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (value) => this.users.set(value),
      });
  }

  create(): void {
    if (!this.fullName.trim() || !this.email.trim() || !this.password) {
      this.snackBar.open('Fill in name, email, and password.', 'Close', { duration: 2500 });
      return;
    }

    this.api
      .post<User>('/users', {
        fullName: this.fullName,
        email: this.email,
        password: this.password,
        role: this.role,
      })
      .subscribe({
        next: (user) => {
          this.snackBar.open(`${user.fullName} added as ${user.role}.`, 'Close', { duration: 2500 });
          this.fullName = '';
          this.email = '';
          this.password = '';
          this.role = 'Student';
          this.load();
        },
        error: (error) =>
          this.snackBar.open(error?.error?.message ?? 'Could not create user.', 'Close', {
            duration: 3000,
          }),
      });
  }

  updateRole(user: User, role: Role): void {
    this.api.put<unknown>(`/users/${user.id}/role`, { role }).subscribe({
      next: () => {
        user.role = role;
        this.users.update((value) => [...value]);
        this.snackBar.open(`${user.fullName} is now ${role}.`, 'Close', { duration: 2000 });
      },
    });
  }
}
