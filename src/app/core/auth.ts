import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { map, Observable, tap } from 'rxjs';
import { Api } from './api';
import { AuthResponse, Role, User } from './models';

const TOKEN_KEY = 'vu_lms_token';
const USER_KEY = 'vu_lms_user';

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly api = inject(Api);
  private readonly router = inject(Router);

  private readonly tokenSignal = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly userSignal = signal<User | null>(this.readStoredUser());

  readonly token = this.tokenSignal.asReadonly();
  readonly user = this.userSignal.asReadonly();
  readonly isLoggedIn = () => this.tokenSignal() !== null;
  readonly role = (): Role | null => this.userSignal()?.role ?? null;

  login(email: string, password: string): Observable<User> {
    return this.api
      .post<AuthResponse>('/auth/login', { email, password })
      .pipe(
        tap((response) => this.setSession(response)),
        map((response) => response.user),
      );
  }

  register(fullName: string, email: string, password: string): Observable<User> {
    return this.api
      .post<AuthResponse>('/auth/register', { fullName, email, password })
      .pipe(
        tap((response) => this.setSession(response)),
        map((response) => response.user),
      );
  }

  refreshMe(): Observable<User> {
    return this.api.get<User>('/auth/me').pipe(
      tap((user) => {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        this.userSignal.set(user);
      }),
    );
  }

  logout(navigate = true): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    if (navigate) {
      void this.router.navigate(['/login']);
    }
  }

  hasRole(...roles: Role[]): boolean {
    const current = this.role();
    return current !== null && roles.includes(current);
  }

  clearInvalidSession(): void {
    if (this.tokenSignal()) {
      this.logout(false);
    }
  }

  private setSession(response: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, response.token);
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    this.tokenSignal.set(response.token);
    this.userSignal.set(response.user);
  }

  private readStoredUser(): User | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as User;
    } catch {
      localStorage.removeItem(USER_KEY);
      return null;
    }
  }
}
