import { BreakpointObserver } from '@angular/cdk/layout';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map } from 'rxjs';
import { Api } from '../../core/api';
import { currentSemester } from '../../core/academic';
import { Auth } from '../../core/auth';
import { Announcement } from '../../core/models';

interface NavItem {
  label: string;
  icon: string;
  route?: string;
  hint?: string;
}

const COLLAPSE_KEY = 'vu-lms:nav-collapsed';

@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatBadgeModule,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatMenuModule,
    MatToolbarModule,
    MatTooltipModule,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell implements OnInit {
  private readonly auth = inject(Auth);
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly destroyRef = inject(DestroyRef);

  readonly user = this.auth.user;

  readonly collapsed = signal(this.readCollapsedState());
  readonly mobileOpen = signal(false);
  readonly servicesOpen = signal(false);
  readonly notificationCount = signal(0);
  readonly announcements = signal<Announcement[]>([]);
  readonly now = signal(new Date());

  readonly isHandset = toSignal(
    this.breakpoints.observe('(max-width: 899px)').pipe(map((result) => result.matches)),
    { initialValue: false },
  );

  /** Labels are hidden only on the desktop icon rail; the mobile tray is full width. */
  readonly showLabels = computed(() => this.isHandset() || !this.collapsed());

  readonly mainNav: NavItem[] = [
    { label: 'Home', icon: 'home', route: '/dashboard' },
    { label: 'My Courses', icon: 'school', route: '/courses' },
    { label: 'Assignments', icon: 'assignment', route: '/assignments' },
    { label: 'Quizzes', icon: 'quiz', route: '/quizzes' },
    { label: 'Grade Book', icon: 'grading', route: '/grades' },
    { label: 'Notice Board', icon: 'campaign', route: '/announcements' },
  ];

  readonly accountNav: NavItem[] = [
    { label: 'My Profile', icon: 'person', route: '/profile' },
  ];

  /* VU portal sections with no connected service in this deployment.
     They are listed for orientation only and never link to fake pages. */
  readonly serviceNav: NavItem[] = [
    { label: 'Account Book', icon: 'account_balance_wallet', hint: 'Not connected in this deployment' },
    { label: 'Personal Diary', icon: 'event_note', hint: 'Not connected in this deployment' },
    { label: 'Lecture Schedule', icon: 'calendar_month', hint: 'Not connected in this deployment' },
    { label: 'Student Services', icon: 'support_agent', hint: 'Not connected in this deployment' },
    { label: 'Mail', icon: 'mail', hint: 'Not connected in this deployment' },
    { label: 'My Study Scheme', icon: 'checklist', hint: 'Not connected in this deployment' },
  ];

  readonly adminNav = computed<NavItem[]>(() => {
    const role = this.auth.role();
    const items: NavItem[] = [];
    if (role === 'Instructor' || role === 'Admin') {
      items.push({ label: 'Manage Content', icon: 'library_add', route: '/manage' });
    }
    if (role === 'Admin') {
      items.push({ label: 'Users & Roles', icon: 'manage_accounts', route: '/admin/users' });
    }
    return items;
  });

  readonly semester = computed(() => currentSemester(this.now()));

  readonly pageTitle = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => this.resolvePageTitle(event.urlAfterRedirects)),
    ),
    { initialValue: this.resolvePageTitle(this.router.url) },
  );

  readonly pakistanTime = computed(() =>
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Karachi',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(this.now()),
  );

  constructor() {
    const timer = setInterval(() => this.now.set(new Date()), 30_000);
    this.destroyRef.onDestroy(() => clearInterval(timer));

    // The mobile tray never stays open when the layout grows to a desktop width.
    effect(() => {
      if (!this.isHandset() && this.mobileOpen()) {
        this.mobileOpen.set(false);
      }
    });
  }

  ngOnInit(): void {
    this.api.get<Announcement[]>('/announcements').subscribe({
      next: (items) => {
        this.announcements.set(items.slice(0, 5));
        this.notificationCount.set(items.length);
      },
      // Notifications are an enhancement; never block the shell if this fails.
      error: () => this.notificationCount.set(0),
    });
  }

  toggleNavigation(): void {
    if (this.isHandset()) {
      this.mobileOpen.update((open) => !open);
      return;
    }

    this.collapsed.update((collapsed) => !collapsed);
    try {
      localStorage.setItem(COLLAPSE_KEY, String(this.collapsed()));
    } catch {
      // Persistence is optional.
    }
    if (this.collapsed()) {
      this.servicesOpen.set(false);
    }
  }

  toggleServices(): void {
    this.servicesOpen.update((open) => !open);
  }

  closeMobileNav(): void {
    if (this.isHandset()) {
      this.mobileOpen.set(false);
    }
  }

  navigateToProfile(): void {
    this.closeMobileNav();
    void this.router.navigate(['/profile']);
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }

  private readCollapsedState(): boolean {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  private resolvePageTitle(url: string): string {
    const path = url.split('?')[0];

    if (path.startsWith('/courses/')) {
      return 'Course Website';
    }
    if (path.startsWith('/lessons/')) {
      return 'Lesson';
    }
    if (path.startsWith('/quizzes/')) {
      return 'Quiz';
    }

    const titles: Record<string, string> = {
      '/dashboard': 'Home',
      '/courses': 'My Courses',
      '/assignments': 'Assignments',
      '/quizzes': 'Quizzes',
      '/grades': 'Grade Book',
      '/announcements': 'Notice Board',
      '/profile': 'My Profile',
      '/manage': 'Manage Content',
      '/admin/users': 'Users & Roles',
    };

    return titles[path] ?? 'VU LMS';
  }
}
