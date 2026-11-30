import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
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
import { MatTabsModule } from '@angular/material/tabs';
import { finalize } from 'rxjs';
import { Api } from '../../core/api';
import { Course, CourseDetail, MessageResponse } from '../../core/models';

interface QuizQuestionForm {
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: string;
  points: number;
  sortOrder: number;
}

@Component({
  selector: 'app-manage',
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
    MatTabsModule,
  ],
  templateUrl: './manage.html',
  styleUrl: './manage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Manage implements OnInit {
  private readonly api = inject(Api);
  private readonly snackBar = inject(MatSnackBar);

  readonly courses = signal<Course[]>([]);
  readonly selectedCourseId = signal<number | null>(null);
  readonly detail = signal<CourseDetail | null>(null);
  readonly loading = signal(true);

  readonly selectedCourse = computed(() =>
    this.courses().find((course) => course.id === this.selectedCourseId()) ?? null,
  );

  courseTitle = '';
  courseDescription = '';
  courseCategory = '';
  courseColor = '#1565C0';

  lessonTitle = '';
  lessonContent = '';
  lessonVideoUrl = '';
  lessonSortOrder = 1;
  lessonDuration = 30;

  assignmentTitle = '';
  assignmentDescription = '';
  assignmentDueDate = this.defaultDueDate();
  assignmentMaxScore = 100;

  quizTitle = '';
  quizDescription = '';
  quizQuestions: QuizQuestionForm[] = [this.emptyQuestion(1)];

  ngOnInit(): void {
    this.api
      .get<Course[]>('/courses')
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (courses) => {
          this.courses.set(courses);
          if (courses.length > 0) {
            this.selectedCourseId.set(courses[0].id);
            this.loadDetail();
          }
        },
      });
  }

  selectCourse(courseId: number): void {
    this.selectedCourseId.set(courseId);
    this.loadDetail();
  }

  createCourse(): void {
    if (!this.courseTitle.trim()) {
      this.snackBar.open('Course title is required.', 'Close', { duration: 2500 });
      return;
    }

    this.api
      .post<Course>('/courses', {
        title: this.courseTitle,
        description: this.courseDescription,
        category: this.courseCategory || 'General',
        coverColor: this.courseColor,
      })
      .subscribe({
        next: (course) => {
          this.snackBar.open(`${course.title} created.`, 'Close', { duration: 2500 });
          this.courseTitle = '';
          this.courseDescription = '';
          this.courseCategory = '';
          this.courses.update((value) => [...value, course]);
          this.selectCourse(course.id);
        },
      });
  }

  createLesson(): void {
    const courseId = this.selectedCourseId();
    if (courseId === null || !this.lessonTitle.trim()) {
      this.snackBar.open('Select a course and enter a lesson title.', 'Close', { duration: 2500 });
      return;
    }

    this.api
      .post<MessageResponse>(`/courses/${courseId}/lessons`, {
        title: this.lessonTitle,
        content: this.lessonContent,
        videoUrl: this.lessonVideoUrl || null,
        sortOrder: this.lessonSortOrder,
        durationMinutes: this.lessonDuration,
      })
      .subscribe({
        next: (response) => {
          this.snackBar.open(response.message, 'Close', { duration: 2000 });
          this.lessonTitle = '';
          this.lessonContent = '';
          this.lessonVideoUrl = '';
          this.loadDetail();
        },
      });
  }

  createAssignment(): void {
    const courseId = this.selectedCourseId();
    if (courseId === null || !this.assignmentTitle.trim() || !this.assignmentDueDate) {
      this.snackBar.open('Select a course, title, and due date.', 'Close', { duration: 2500 });
      return;
    }

    this.api
      .post<MessageResponse>(`/courses/${courseId}/assignments`, {
        title: this.assignmentTitle,
        description: this.assignmentDescription,
        dueDate: this.assignmentDueDate,
        maxScore: this.assignmentMaxScore,
      })
      .subscribe({
        next: (response) => {
          this.snackBar.open(response.message, 'Close', { duration: 2000 });
          this.assignmentTitle = '';
          this.assignmentDescription = '';
          this.assignmentDueDate = this.defaultDueDate();
          this.loadDetail();
        },
      });
  }

  addQuestion(): void {
    this.quizQuestions.push(this.emptyQuestion(this.quizQuestions.length + 1));
  }

  removeQuestion(index: number): void {
    if (this.quizQuestions.length > 1) {
      this.quizQuestions.splice(index, 1);
    }
  }

  createQuiz(): void {
    const courseId = this.selectedCourseId();
    if (courseId === null || !this.quizTitle.trim()) {
      this.snackBar.open('Select a course and enter a quiz title.', 'Close', { duration: 2500 });
      return;
    }

    const invalid = this.quizQuestions.some(
      (question) =>
        !question.prompt.trim() ||
        !question.optionA.trim() ||
        !question.optionB.trim() ||
        !question.correctOption,
    );
    if (invalid) {
      this.snackBar.open('Complete each question and choose a correct option.', 'Close', {
        duration: 3000,
      });
      return;
    }

    this.api
      .post<MessageResponse>(`/courses/${courseId}/quizzes`, {
        title: this.quizTitle,
        description: this.quizDescription,
        questions: this.quizQuestions,
      })
      .subscribe({
        next: (response) => {
          this.snackBar.open(response.message, 'Close', { duration: 2000 });
          this.quizTitle = '';
          this.quizDescription = '';
          this.quizQuestions = [this.emptyQuestion(1)];
          this.loadDetail();
        },
      });
  }

  private loadDetail(): void {
    const courseId = this.selectedCourseId();
    if (courseId === null) {
      return;
    }

    this.api.get<CourseDetail>(`/courses/${courseId}`).subscribe({
      next: (value) => this.detail.set(value),
    });
  }

  private emptyQuestion(sortOrder: number): QuizQuestionForm {
    return {
      prompt: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctOption: 'A',
      points: 1,
      sortOrder,
    };
  }

  private defaultDueDate(): string {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return date.toISOString().slice(0, 16);
  }
}
