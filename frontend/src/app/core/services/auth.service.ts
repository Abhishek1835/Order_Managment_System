import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthUser, LoginResponse, UserRole } from '../models/auth.models';

const TOKEN_KEY = 'pf_jwt_token';
const USER_KEY = 'pf_auth_user';
const EXP_KEY = 'pf_token_exp';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly currentUser = signal<AuthUser | null>(this.loadStoredUser());
  readonly isAuthenticated = computed(() => !!this.currentUser() && !!this.getToken() && !this.isTokenExpired());
  readonly userRole = computed<UserRole | null>(() => this.currentUser()?.role ?? null);

  login(email: string, password: string, rememberMe: boolean): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiBaseUrl}/auth/login`, { email, password })
      .pipe(
        tap((res) => {
          this.clearStorage();
          const store = rememberMe ? localStorage : sessionStorage;
          const expiresAt = Date.now() + res.expiresInSeconds * 1000;
          store.setItem(TOKEN_KEY, res.token);
          store.setItem(USER_KEY, JSON.stringify(res.user));
          store.setItem(EXP_KEY, String(expiresAt));
          this.currentUser.set(res.user);
        })
      );
  }

  refreshMe(): Observable<AuthUser> {
    return this.http.get<AuthUser>(`${environment.apiBaseUrl}/auth/me`).pipe(
      tap((user) => {
        this.currentUser.set(user);
        const store = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
        store.setItem(USER_KEY, JSON.stringify(user));
      })
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${environment.apiBaseUrl}/auth/change-password`, {
      currentPassword,
      newPassword
    });
  }

  logout(expired = false): void {
    this.clearStorage();
    this.currentUser.set(null);
    this.router.navigate(['/login'], expired ? { queryParams: { expired: '1' } } : undefined);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
  }

  isTokenExpired(): boolean {
    const raw = localStorage.getItem(EXP_KEY) || sessionStorage.getItem(EXP_KEY);
    if (!raw) return true;
    return Date.now() >= Number(raw);
  }

  hasRole(...roles: UserRole[]): boolean {
    const r = this.userRole();
    return !!r && roles.includes(r);
  }

  private clearStorage(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(EXP_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(EXP_KEY);
  }

  private loadStoredUser(): AuthUser | null {
    try {
      const token = localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
      const expRaw = localStorage.getItem(EXP_KEY) || sessionStorage.getItem(EXP_KEY);
      if (!token || !expRaw || Date.now() >= Number(expRaw)) {
        return null;
      }
      const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  }
}
