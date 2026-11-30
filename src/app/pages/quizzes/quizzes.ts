import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { Course, QuizResult, QuizSummary } from '../../core/models';

@Component({
  selector: 'app-quizzes',
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatDividerModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTableModule,
  ],
  templateUrl: './quizzes.html',
  styleUrl: './quizzes.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Quizzes implements OnInit {
  private readonly api = inject(Api);
  readonly auth = inject(Auth);
  readonly resultColumns = ['quizTitle', 'studentName', 'completedAt', 'score'];

  readonly courses = signal<Course[]>([]);
  readonly quizzes = signal<QuizSummary[]>([]);
  readonly results = signal<QuizResult[]>([]);
  readonly selectedCourseId = signal<number | null>(null);
  readonly selectedQuizId = signal<number | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  ngOnInit(): void {
    this.api
      .get<Course[]>('/my/courses')
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (courses) => {
          this.courses.set(courses);
          if (courses.length > 0) {
            this.selectedCourseId.set(courses[0].id);
            this.loadQuizzes();
          }
          if (this.auth.hasRole('Student')) {
            this.loadMyResults();
          }
        },
        error: () => this.error.set('Could not load your courses.'),
      });
  }

  selectCourse(courseId: number): void {
    this.selectedCourseId.set(courseId);
    this.selectedQuizId.set(null);
    this.results.set([]);
    this.loadQuizzes();
    if (this.auth.hasRole('Student')) {
      this.loadMyResults();
    }
  }

  viewResults(quizId: number): void {
    this.selectedQuizId.set(quizId);
    this.api.get<QuizResult[]>(`/quizzes/${quizId}/results`).subscribe({
      next: (value) => this.results.set(value),
    });
  }

  private loadQuizzes(): void {
    const courseId = this.selectedCourseId();
    if (courseId === null) {
      return;
    }

    this.api.get<QuizSummary[]>(`/courses/${courseId}/quizzes`).subscribe({
      next: (value) => this.quizzes.set(value),
      error: () => this.error.set('Could not load quizzes.'),
    });
  }

  private loadMyResults(): void {
    this.api.get<QuizResult[]>('/me/quiz-results').subscribe({
      next: (value) => this.results.set(value),
    });
  }
}
