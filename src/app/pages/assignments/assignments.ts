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
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { Assignment, Course, MessageResponse, Submission } from '../../core/models';

@Component({
  selector: 'app-assignments',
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
    MatTableModule,
  ],
  templateUrl: './assignments.html',
  styleUrl: './assignments.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Assignments implements OnInit {
  private readonly api = inject(Api);
  private readonly snackBar = inject(MatSnackBar);
  readonly auth = inject(Auth);

  readonly courses = signal<Course[]>([]);
  readonly assignments = signal<Assignment[]>([]);
  readonly mySubmissions = signal<Submission[]>([]);
  readonly courseSubmissions = signal<Submission[]>([]);
  readonly selectedCourseId = signal<number | null>(null);
  readonly selectedAssignmentId = signal<number | null>(null);
  readonly selectedSubmissionId = signal<number | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly submissionColumns = ['studentName', 'submittedAt', 'score', 'actions'];

  submissionContent = '';
  gradeScore = 0;
  gradeFeedback = '';

  ngOnInit(): void {
    this.api
      .get<Course[]>('/my/courses')
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (courses) => {
          this.courses.set(courses);
          if (courses.length > 0) {
            this.selectedCourseId.set(courses[0].id);
            this.loadAssignments();
          }
          if (this.auth.hasRole('Student')) {
            this.loadMySubmissions();
          }
        },
        error: () => this.error.set('Could not load your courses.'),
      });
  }

  selectCourse(courseId: number): void {
    this.selectedCourseId.set(courseId);
    this.selectedAssignmentId.set(null);
    this.selectedSubmissionId.set(null);
    this.courseSubmissions.set([]);
    this.loadAssignments();
  }

  selectAssignment(assignmentId: number): void {
    this.selectedAssignmentId.set(assignmentId);
    this.selectedSubmissionId.set(null);
    const existing = this.mySubmissions().find((item) => item.assignmentId === assignmentId);
    this.submissionContent = existing?.content ?? '';
    if (this.auth.hasRole('Instructor', 'Admin')) {
      this.loadAssignmentSubmissions(assignmentId);
    }
  }

  selectSubmission(submission: Submission): void {
    this.selectedSubmissionId.set(submission.id);
    this.gradeScore = submission.score ?? 0;
    this.gradeFeedback = submission.feedback ?? '';
  }

  mySubmission(assignmentId: number): Submission | undefined {
    return this.mySubmissions().find((item) => item.assignmentId === assignmentId);
  }

  submit(): void {
    const assignmentId = this.selectedAssignmentId();
    if (assignmentId === null || !this.submissionContent.trim()) {
      this.snackBar.open('Write your submission first.', 'Close', { duration: 2500 });
      return;
    }

    this.api
      .post<MessageResponse>(`/assignments/${assignmentId}/submit`, { content: this.submissionContent })
      .subscribe({
        next: (response) => {
          this.snackBar.open(response.message, 'Close', { duration: 2500 });
          this.loadMySubmissions();
          this.loadAssignments();
        },
        error: (error) =>
          this.snackBar.open(error?.error?.message ?? 'Submission failed.', 'Close', {
            duration: 3000,
          }),
      });
  }

  grade(): void {
    const submissionId = this.selectedSubmissionId();
    if (submissionId === null) {
      return;
    }

    this.api
      .put<MessageResponse>(`/submissions/${submissionId}/grade`, {
        score: this.gradeScore,
        feedback: this.gradeFeedback,
      })
      .subscribe({
        next: () => {
          this.snackBar.open('Grade saved.', 'Close', { duration: 2500 });
          const assignmentId = this.selectedAssignmentId();
          if (assignmentId !== null) {
            this.loadAssignmentSubmissions(assignmentId);
          }
        },
        error: (error) =>
          this.snackBar.open(error?.error?.message ?? 'Could not save grade.', 'Close', {
            duration: 3000,
          }),
      });
  }

  private loadAssignments(): void {
    const courseId = this.selectedCourseId();
    if (courseId === null) {
      return;
    }

    this.api.get<Assignment[]>(`/courses/${courseId}/assignments`).subscribe({
      next: (value) => this.assignments.set(value),
      error: () => this.error.set('Could not load assignments.'),
    });
  }

  private loadMySubmissions(): void {
    this.api.get<Submission[]>('/me/submissions').subscribe({
      next: (value) => this.mySubmissions.set(value),
    });
  }

  private loadAssignmentSubmissions(assignmentId: number): void {
    this.api.get<Submission[]>(`/assignments/${assignmentId}/submissions`).subscribe({
      next: (value) => this.courseSubmissions.set(value),
    });
  }
}
