import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { Course, MessageResponse } from '../../core/models';

@Component({
  selector: 'app-courses',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSelectModule,
  ],
  templateUrl: './courses.html',
  styleUrl: './courses.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Courses implements OnInit {
  private readonly api = inject(Api);
  private readonly snackBar = inject(MatSnackBar);
  readonly auth = inject(Auth);

  readonly courses = signal<Course[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  search = '';
  category = '';

  readonly categories = computed(() =>
    Array.from(new Set(this.courses().map((course) => course.category))).sort(),
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    const params: Record<string, string> = {};
    if (this.search.trim()) {
      params['search'] = this.search.trim();
    }
    if (this.category) {
      params['category'] = this.category;
    }

    this.api
      .get<Course[]>('/courses', params)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (value) => this.courses.set(value),
        error: () => this.error.set('Could not load courses.'),
      });
  }

  enroll(course: Course): void {
    this.api.post<MessageResponse>(`/courses/${course.id}/enroll`, {}).subscribe({
      next: (response) => {
        this.snackBar.open(response.message, 'Close', { duration: 2500 });
        this.load();
      },
      error: (error) => {
        this.snackBar.open(error?.error?.message ?? 'Enrollment failed.', 'Close', { duration: 3000 });
      },
    });
  }
}
