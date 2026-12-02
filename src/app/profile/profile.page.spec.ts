import { TestBed } from '@angular/core/testing';
import { LoadingController } from '@ionic/angular';

import { ProfilePage } from './profile.page';
import { ProfileService } from './profile.service';

describe('ProfilePage', () => {
  const getProfile = vi.fn();
  const updateProfile = vi.fn();
  const dismiss = vi.fn();
  const profile = {
    nombreCompleto: 'Inspector Prueba',
    telefono: '12345678',
    cargo: 'Inspector',
    zonaAsignada: 'Zona Norte',
  };

  beforeEach(() => {
    getProfile.mockReset();
    updateProfile.mockReset();
    dismiss.mockReset().mockResolvedValue(true);
    TestBed.configureTestingModule({
      providers: [
        { provide: ProfileService, useValue: { getProfile, updateProfile } },
        {
          provide: LoadingController,
          useValue: { create: () => ({ present: () => Promise.resolve(), dismiss }) },
        },
      ],
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it('loads the profile and closes the loading indicator', async () => {
    getProfile.mockResolvedValue(profile);
    const component = TestBed.createComponent(ProfilePage).componentInstance;

    await component.loadProfile();

    expect(component.profile).toEqual(profile);
    expect(component.loaded()).toBe(true);
    expect(component.busy()).toBe(false);
    expect(dismiss).toHaveBeenCalledOnce();
  });

  it('allows a retry after a load failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    getProfile.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(profile);
    const component = TestBed.createComponent(ProfilePage).componentInstance;

    await component.loadProfile();
    expect(component.loaded()).toBe(false);
    expect(component.toastColor()).toBe('danger');

    await component.loadProfile();
    expect(component.loaded()).toBe(true);
    expect(component.profile).toEqual(profile);
  });

  it('retains the edited values and reports a failed update', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    getProfile.mockResolvedValue(profile);
    updateProfile.mockRejectedValue(new Error('offline'));
    const component = TestBed.createComponent(ProfilePage).componentInstance;
    await component.loadProfile();
    component.profile = { ...profile, cargo: 'Supervisor' };

    await component.saveProfile();

    expect(component.profile.cargo).toBe('Supervisor');
    expect(component.toastColor()).toBe('danger');
    expect(component.busy()).toBe(false);
  });
});
