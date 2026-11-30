import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { CourseDetail, Lesson as LessonModel, MessageResponse } from '../../core/models';

@Component({
  selector: 'app-lesson',
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatDividerModule,
    MatIconModule,
    MatListModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './lesson.html',
  styleUrl: './lesson.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Lesson implements OnInit {
  private readonly api = inject(Api);
  private readonly route = inject(ActivatedRoute);
  private readonly snackBar = inject(MatSnackBar);
  readonly auth = inject(Auth);

  readonly lesson = signal<LessonModel | null>(null);
  readonly course = signal<CourseDetail | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly lessonId = Number(this.route.snapshot.paramMap.get('id'));
  readonly courseId = this.route.snapshot.queryParamMap.get('courseId');

  ngOnInit(): void {
    this.api
      .get<LessonModel>(`/lessons/${this.lessonId}`)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (value) => this.lesson.set(value),
        error: () => this.error.set('Could not load this lesson.'),
      });

    if (this.courseId) {
      this.api.get<CourseDetail>(`/courses/${this.courseId}`).subscribe({
        next: (value) => this.course.set(value),
        // Lesson content is still usable when the index cannot be loaded.
        error: () => this.course.set(null),
      });
    }
  }

  complete(): void {
    this.api.post<MessageResponse>(`/lessons/${this.lessonId}/complete`, {}).subscribe({
      next: (response) => {
        this.snackBar.open(response.message, 'Close', { duration: 2000 });
        this.lesson.update((value) => (value ? { ...value, isCompleted: true } : value));
      },
      error: (error) =>
        this.snackBar.open(error?.error?.message ?? 'Could not update progress.', 'Close', {
          duration: 3000,
        }),
    });
  }
}
