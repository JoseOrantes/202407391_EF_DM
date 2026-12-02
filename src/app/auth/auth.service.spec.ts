import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Preferences } from '@capacitor/preferences';

import { environment } from '../../environments/environment';

import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  const token = (expiration: number) => `header.${btoa(JSON.stringify({ exp: expiration }))}.signature`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  it('stores the JWT returned by the existing login endpoint', async () => {
    const jwt = token(Math.floor(Date.now() / 1000) + 60);
    const set = vi.spyOn(Preferences, 'set').mockResolvedValue();

    const login = service.login('inspector@example.com', 'password');
    const request = http.expectOne(`${environment.apiUrl}/login`);
    expect(request.request.body).toEqual({ email: 'inspector@example.com', password: 'password' });
    request.flush({ body: { token: jwt } });

    await login;
    expect(set).toHaveBeenCalledWith({ key: 'inspecta_token', value: jwt });
  });

  it('removes an expired token instead of restoring the session', async () => {
    vi.spyOn(Preferences, 'get').mockResolvedValue({
      value: token(Math.floor(Date.now() / 1000) - 1),
    });
    const remove = vi.spyOn(Preferences, 'remove').mockResolvedValue();

    expect(await service.getToken()).toBeNull();
    expect(remove).toHaveBeenCalledWith({ key: 'inspecta_token' });
  });

  it('rejects a malformed token from the login endpoint', async () => {
    const set = vi.spyOn(Preferences, 'set').mockResolvedValue();
    const login = service.login('inspector@example.com', 'password');
    http.expectOne(`${environment.apiUrl}/login`).flush({ body: { token: 'invalid' } });

    await expect(login).rejects.toThrow('El servidor no devolvió una sesión válida.');
    expect(set).not.toHaveBeenCalled();
  });
});
