import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { currentSemester } from '../../core/academic';
import { Api } from '../../core/api';
import { Auth } from '../../core/auth';
import { Course, Dashboard } from '../../core/models';

@Component({
  selector: 'app-profile',
  imports: [
    RouterLink,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatTabsModule,
  ],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile implements OnInit {
  readonly auth = inject(Auth);
  private readonly api = inject(Api);

  readonly courses = signal<Course[]>([]);
  readonly dashboard = signal<Dashboard | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly semester = currentSemester();

  readonly isStudent = computed(() => this.auth.role() === 'Student');

  readonly totalLessons = computed(() =>
    this.courses().reduce((total, course) => total + course.lessonCount, 0),
  );

  readonly completedLessons = computed(() =>
    this.courses().reduce(
      (total, course) => total + Math.round((course.progress / 100) * course.lessonCount),
      0,
    ),
  );

  readonly averageProgress = computed(() => {
    const courses = this.courses();
    if (courses.length === 0) {
      return 0;
    }
    return Math.round(courses.reduce((total, course) => total + course.progress, 0) / courses.length);
  });

  ngOnInit(): void {
    forkJoin({
      courses: this.api.get<Course[]>('/my/courses'),
      // The dashboard adds counts that are not part of the course list.
      dashboard: this.api.get<Dashboard>('/dashboard').pipe(catchError(() => of(null))),
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ courses, dashboard }) => {
          this.courses.set(courses);
          this.dashboard.set(dashboard);
        },
        error: () => this.error.set('Could not load your profile information.'),
      });
  }

  logout(): void {
    this.auth.logout();
  }
}
