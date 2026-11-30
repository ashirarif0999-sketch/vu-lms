import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { QuizDetail, QuizResult } from '../../core/models';

@Component({
  selector: 'app-quiz-take',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatDividerModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatRadioModule,
  ],
  templateUrl: './quiz-take.html',
  styleUrl: './quiz-take.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuizTake implements OnInit {
  private readonly api = inject(Api);
  private readonly route = inject(ActivatedRoute);
  readonly auth = inject(Auth);

  readonly quiz = signal<QuizDetail | null>(null);
  readonly results = signal<QuizResult[]>([]);
  readonly answers = signal<Record<number, string>>({});
  readonly result = signal<QuizResult | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly quizId = Number(this.route.snapshot.paramMap.get('id'));

  ngOnInit(): void {
    this.api
      .get<QuizDetail>(`/quizzes/${this.quizId}`)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (value) => this.quiz.set(value),
        error: () => this.error.set('Could not load this quiz.'),
      });

    if (this.auth.hasRole('Instructor', 'Admin')) {
      this.api.get<QuizResult[]>(`/quizzes/${this.quizId}/results`).subscribe({
        next: (value) => this.results.set(value),
      });
    }
  }

  get answeredCount(): number {
    const quiz = this.quiz();
    return quiz ? quiz.questions.filter((question) => this.answers()[question.id]).length : 0;
  }

  get answerProgress(): number {
    const total = this.quiz()?.questions.length ?? 0;
    return total === 0 ? 0 : Math.round((this.answeredCount / total) * 100);
  }

  setAnswer(questionId: number, option: string): void {
    this.answers.update((current) => ({ ...current, [questionId]: option }));
  }

  submit(): void {
    const quiz = this.quiz();
    if (!quiz) {
      return;
    }

    const unanswered = quiz.questions.filter((question) => !this.answers()[question.id]);
    if (unanswered.length > 0) {
      this.error.set(`Please answer all ${quiz.questions.length} questions.`);
      return;
    }

    this.error.set('');
    const answers = Object.entries(this.answers()).map(([questionId, option]) => ({
      questionId: Number(questionId),
      option,
    }));

    this.api.post<QuizResult>(`/quizzes/${this.quizId}/attempt`, { answers }).subscribe({
      next: (value) => this.result.set(value),
      error: () => this.error.set('Could not submit your quiz.'),
    });
  }
}
