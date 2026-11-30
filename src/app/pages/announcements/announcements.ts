import { DatePipe } from '@angular/common';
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
import { Auth } from '../../core/auth';
import { Announcement, MessageResponse } from '../../core/models';

@Component({
  selector: 'app-announcements',
  imports: [
    DatePipe,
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
  templateUrl: './announcements.html',
  styleUrl: './announcements.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Announcements implements OnInit {
  private readonly api = inject(Api);
  private readonly snackBar = inject(MatSnackBar);
  readonly auth = inject(Auth);

  readonly announcements = signal<Announcement[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  title = '';
  body = '';
  targetRole = 'All';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api
      .get<Announcement[]>('/announcements')
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (value) => this.announcements.set(value),
        error: () => this.error.set('Could not load announcements.'),
      });
  }

  publish(): void {
    if (!this.title.trim() || !this.body.trim()) {
      this.snackBar.open('Title and body are required.', 'Close', { duration: 2500 });
      return;
    }

    this.api
      .post<MessageResponse>('/announcements', {
        title: this.title,
        body: this.body,
        targetRole: this.targetRole,
      })
      .subscribe({
        next: (response) => {
          this.snackBar.open(response.message, 'Close', { duration: 2500 });
          this.title = '';
          this.body = '';
          this.targetRole = 'All';
          this.load();
        },
        error: (error) =>
          this.snackBar.open(error?.error?.message ?? 'Could not publish.', 'Close', {
            duration: 3000,
          }),
      });
  }

  remove(id: number): void {
    this.api.delete<MessageResponse>(`/announcements/${id}`).subscribe({
      next: () => {
        this.snackBar.open('Announcement removed.', 'Close', { duration: 2000 });
        this.load();
      },
    });
  }
}
