import { HttpErrorResponse } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { LoadingController } from '@ionic/angular';

import { AuthService } from '../auth/auth.service';

import { LoginPage } from './login.page';

describe('LoginPage', () => {
  const login = vi.fn();
  const present = vi.fn();
  const dismiss = vi.fn();
  const navigate = vi.fn();

  beforeEach(() => {
    login.mockReset();
    present.mockReset().mockResolvedValue(undefined);
    dismiss.mockReset().mockResolvedValue(true);
    navigate.mockReset().mockResolvedValue(true);
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: AuthService, useValue: { login } },
        { provide: Router, useValue: { navigateByUrl: navigate } },
        { provide: LoadingController, useValue: { create: () => ({ present, dismiss }) } },
      ],
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it('dismisses the loading overlay before navigating on success', async () => {
    login.mockResolvedValue(undefined);
    const component = TestBed.createComponent(LoginPage).componentInstance;

    await component.login();

    expect(dismiss).toHaveBeenCalledOnce();
    expect(dismiss.mock.invocationCallOrder[0]).toBeLessThan(navigate.mock.invocationCallOrder[0]);
    expect(component.loading()).toBe(false);
  });

  it('dismisses loading and updates the error toast when login fails', async () => {
    login.mockRejectedValue(new HttpErrorResponse({ status: 401 }));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();

    await fixture.componentInstance.login();
    await fixture.whenStable();

    expect(dismiss).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.loading()).toBe(false);
    expect(fixture.nativeElement.querySelector('ion-toast').message).toBe('Correo o contraseña incorrectos.');
  });
});
