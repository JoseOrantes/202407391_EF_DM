import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonText,
  IonTitle,
  IonToast,
  IonToolbar,
  LoadingController,
} from '@ionic/angular';

import type { InspectorProfile } from './profile.service';
import { ProfileService } from './profile.service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  imports: [
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonText,
    IonTitle,
    IonToast,
    IonToolbar,
  ],
})
export class ProfilePage {
  private readonly profileService = inject(ProfileService);
  private readonly loadingController = inject(LoadingController);

  profile: InspectorProfile = { nombreCompleto: '', telefono: '', cargo: '', zonaAsignada: '' };
  readonly busy = signal(false);
  readonly loaded = signal(false);
  readonly toastMessage = signal('');
  readonly toastColor = signal<'success' | 'danger'>('success');

  ionViewWillEnter(): void {
    void this.loadProfile();
  }

  async loadProfile(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.loaded.set(false);
    try {
      const overlay = await this.loadingController.create({ message: 'Cargando perfil...' });
      await overlay.present();
      try {
        this.profile = await this.profileService.getProfile();
        this.loaded.set(true);
      } finally {
        await overlay.dismiss();
      }
    } catch (error) {
      console.error('No se pudo cargar el perfil.', error);
      this.showToast('No se pudo cargar el perfil. Inténtalo nuevamente.', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  async saveProfile(): Promise<void> {
    if (this.busy() || !this.loaded()) return;
    this.busy.set(true);
    try {
      const overlay = await this.loadingController.create({ message: 'Guardando perfil...' });
      await overlay.present();
      try {
        this.profile = await this.profileService.updateProfile(this.profile);
      } finally {
        await overlay.dismiss();
      }
      this.showToast('Perfil actualizado correctamente.', 'success');
    } catch (error) {
      console.error('No se pudo actualizar el perfil.', error);
      this.showToast('No se pudo actualizar el perfil. Inténtalo nuevamente.', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  private showToast(message: string, color: 'success' | 'danger'): void {
    this.toastColor.set(color);
    this.toastMessage.set(message);
  }
}
