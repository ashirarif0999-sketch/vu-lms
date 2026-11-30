import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { CourseDetail as CourseDetailModel, Lesson, MessageResponse } from '../../core/models';

@Component({
  selector: 'app-course-detail',
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatDividerModule,
    MatExpansionModule,
    MatIconModule,
    MatListModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
  ],
  templateUrl: './course-detail.html',
  styleUrl: './course-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CourseDetail implements OnInit {
  private readonly api = inject(Api);
  private readonly route = inject(ActivatedRoute);
  private readonly snackBar = inject(MatSnackBar);
  readonly auth = inject(Auth);

  readonly course = signal<CourseDetailModel | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly courseId = Number(this.route.snapshot.paramMap.get('id'));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api
      .get<CourseDetailModel>(`/courses/${this.courseId}`)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (value) => this.course.set(value),
        error: () => this.error.set('Could not load this course.'),
      });
  }

  get currentLesson(): Lesson | null {
    const lessons = this.course()?.lessons ?? [];
    return lessons.find((lesson) => !lesson.isCompleted) ?? null;
  }

  enroll(): void {
    this.api.post<MessageResponse>(`/courses/${this.courseId}/enroll`, {}).subscribe({
      next: (response) => {
        this.snackBar.open(response.message, 'Close', { duration: 2500 });
        this.load();
      },
      error: (error) =>
        this.snackBar.open(error?.error?.message ?? 'Enrollment failed.', 'Close', {
          duration: 3000,
        }),
    });
  }

  completeLesson(lessonId: number): void {
    this.api.post<MessageResponse>(`/lessons/${lessonId}/complete`, {}).subscribe({
      next: (response) => {
        this.snackBar.open(response.message, 'Close', { duration: 2000 });
        this.load();
      },
      error: (error) =>
        this.snackBar.open(error?.error?.message ?? 'Could not update progress.', 'Close', {
          duration: 3000,
        }),
    });
  }
}
