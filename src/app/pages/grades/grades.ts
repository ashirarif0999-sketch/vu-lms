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
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { Course, QuizResult, QuizSummary, Submission } from '../../core/models';

@Component({
  selector: 'app-grades',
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
  ],
  templateUrl: './grades.html',
  styleUrl: './grades.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Grades implements OnInit {
  private readonly api = inject(Api);
  readonly auth = inject(Auth);

  readonly submissions = signal<Submission[]>([]);
  readonly quizResults = signal<QuizResult[]>([]);
  readonly courses = signal<Course[]>([]);
  readonly quizzes = signal<QuizSummary[]>([]);
  readonly selectedCourseId = signal<number | null>(null);
  readonly selectedQuizId = signal<number | null>(null);
  readonly loading = signal(true);

  ngOnInit(): void {
    if (this.auth.hasRole('Student')) {
      this.api
        .get<Submission[]>('/me/submissions')
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe({ next: (value) => this.submissions.set(value) });

      this.api.get<QuizResult[]>('/me/quiz-results').subscribe({
        next: (value) => this.quizResults.set(value),
      });
      return;
    }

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
        },
      });
  }

  selectCourse(courseId: number): void {
    this.selectedCourseId.set(courseId);
    this.selectedQuizId.set(null);
    this.quizResults.set([]);
    this.loadQuizzes();
  }

  viewResults(quizId: number): void {
    this.selectedQuizId.set(quizId);
    this.api.get<QuizResult[]>(`/quizzes/${quizId}/results`).subscribe({
      next: (value) => this.quizResults.set(value),
    });
  }

  get assignmentAverage(): number | null {
    const graded = this.submissions().filter((item) => item.score !== null);
    if (graded.length === 0) {
      return null;
    }
    return Math.round(graded.reduce((total, item) => total + (item.score ?? 0), 0) / graded.length);
  }

  get quizAverage(): number | null {
    const results = this.quizResults();
    if (results.length === 0) {
      return null;
    }
    const total = results.reduce(
      (sum, item) => sum + (item.maxScore === 0 ? 0 : (item.score / item.maxScore) * 100),
      0,
    );
    return Math.round(total / results.length);
  }

  private loadQuizzes(): void {
    const courseId = this.selectedCourseId();
    if (courseId === null) {
      return;
    }

    this.api.get<QuizSummary[]>(`/courses/${courseId}/quizzes`).subscribe({
      next: (value) => this.quizzes.set(value),
    });
  }
}
