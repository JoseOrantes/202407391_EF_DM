import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';

interface LoginResponse {
  body: { token: string };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenKey = 'inspecta_token';

  async login(email: string, password: string): Promise<void> {
    const response = await firstValueFrom(
      this.http.post<LoginResponse>(`${environment.apiUrl}/login`, { email, password }),
    );
    if (!response.body?.token || !this.isTokenCurrent(response.body.token)) {
      throw new Error('El servidor no devolvió una sesión válida.');
    }
    await Preferences.set({ key: this.tokenKey, value: response.body.token });
  }

  async getToken(): Promise<string | null> {
    const { value } = await Preferences.get({ key: this.tokenKey });
    if (value && !this.isTokenCurrent(value)) {
      await this.logout();
      return null;
    }
    return value;
  }

  async logout(): Promise<void> {
    await Preferences.remove({ key: this.tokenKey });
  }

  private isTokenCurrent(token: string): boolean {
    try {
      const payload = token.split('.')[1];
      if (!payload) return false;
      const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
      const data: unknown = JSON.parse(json);
      return (
        typeof data === 'object' &&
        data !== null &&
        'exp' in data &&
        typeof data.exp === 'number' &&
        data.exp * 1000 > Date.now()
      );
    } catch {
      return false;
    }
  }
}
