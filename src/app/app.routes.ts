import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth.guard';
import { Shell } from './layout/shell/shell';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'courses',
        loadComponent: () => import('./pages/courses/courses').then((m) => m.Courses),
      },
      {
        path: 'courses/:id',
        loadComponent: () =>
          import('./pages/course-detail/course-detail').then((m) => m.CourseDetail),
      },
      {
        path: 'lessons/:id',
        loadComponent: () => import('./pages/lesson/lesson').then((m) => m.Lesson),
      },
      {
        path: 'assignments',
        loadComponent: () => import('./pages/assignments/assignments').then((m) => m.Assignments),
      },
      {
        path: 'quizzes',
        loadComponent: () => import('./pages/quizzes/quizzes').then((m) => m.Quizzes),
      },
      {
        path: 'quizzes/:id',
        loadComponent: () => import('./pages/quiz-take/quiz-take').then((m) => m.QuizTake),
      },
      {
        path: 'grades',
        loadComponent: () => import('./pages/grades/grades').then((m) => m.Grades),
      },
      {
        path: 'announcements',
        loadComponent: () =>
          import('./pages/announcements/announcements').then((m) => m.Announcements),
      },
      {
        path: 'profile',
        loadComponent: () => import('./pages/profile/profile').then((m) => m.Profile),
      },
      {
        path: 'manage',
        canActivate: [roleGuard('Instructor', 'Admin')],
        loadComponent: () => import('./pages/manage/manage').then((m) => m.Manage),
      },
      {
        path: 'admin/users',
        canActivate: [roleGuard('Admin')],
        loadComponent: () => import('./pages/admin-users/admin-users').then((m) => m.AdminUsers),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
