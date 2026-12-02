import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonChip,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonModal,
  IonRow,
  IonSpinner,
  IonTitle,
  IonToast,
  IonToolbar,
  LoadingController,
  ToastController,
} from '@ionic/angular';

import { InspectionService } from './inspection.service';
import type { Inspection } from './inspection.service';

@Component({
  selector: 'app-inspection-detail',
  templateUrl: './inspection-detail.page.html',
  imports: [
    IonBackButton,
    IonButton,
    IonButtons,
    IonChip,
    IonCol,
    IonContent,
    IonGrid,
    IonHeader,
    IonModal,
    IonRow,
    IonSpinner,
    IonTitle,
    IonToast,
    IonToolbar,
  ],
})
export class InspectionDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(InspectionService);
  private readonly alerts = inject(AlertController);
  private readonly loadingController = inject(LoadingController);
  private readonly toasts = inject(ToastController);
  private loadVersion = 0;
  readonly inspection = signal<Inspection | null>(null);
  readonly photos = signal<string[]>([]);
  readonly selectedPhoto = signal<string | null>(null);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly message = signal('');

  ionViewWillEnter(): void {
    void this.load();
  }

  ionViewDidLeave(): void {
    this.loadVersion++;
    this.releasePhotos();
    this.inspection.set(null);
  }

  async load(): Promise<void> {
    const version = ++this.loadVersion;
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.loading.set(true);
    try {
      const inspection = await this.service.get(id);
      const blobs = await Promise.all(
        inspection.fotos.map(async (photo) => {
          try {
            return await this.service.photo(photo.id);
          } catch (error) {
            console.error('No se pudo cargar una fotografía.', error);
            if (version === this.loadVersion) this.message.set('No se pudieron cargar algunas fotografías.');
            return null;
          }
        }),
      );
      if (version !== this.loadVersion) return;
      this.releasePhotos();
      this.inspection.set(inspection);
      this.photos.set(blobs.filter((blob): blob is Blob => blob !== null).map((blob) => URL.createObjectURL(blob)));
    } catch (error) {
      if (version !== this.loadVersion) return;
      console.error('No se pudo cargar la inspección.', error);
      if (error instanceof HttpErrorResponse && error.status === 404) {
        await this.router.navigateByUrl('/home', { replaceUrl: true });
        const toast = await this.toasts.create({
          message: 'Inspección no encontrada.',
          color: 'danger',
          duration: 4000,
        });
        await toast.present();
      } else {
        this.message.set('No se pudo cargar la inspección. Inténtalo nuevamente.');
      }
    } finally {
      if (version === this.loadVersion) this.loading.set(false);
    }
  }

  async confirmDelete(): Promise<void> {
    if (this.busy() || !this.inspection()) return;
    const alert = await this.alerts.create({
      header: 'Eliminar inspección',
      message: '¿Deseas eliminar esta inspección y sus fotografías?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            void this.delete();
          },
        },
      ],
    });
    await alert.present();
  }

  private async delete(): Promise<void> {
    const inspection = this.inspection();
    if (!inspection || this.busy()) return;
    this.busy.set(true);
    try {
      const overlay = await this.loadingController.create({ message: 'Eliminando inspección...' });
      await overlay.present();
      try {
        await this.service.delete(inspection.id);
      } finally {
        await overlay.dismiss();
      }
      await this.router.navigateByUrl('/home', { replaceUrl: true });
      const toast = await this.toasts.create({ message: 'Inspección eliminada.', color: 'success', duration: 4000 });
      await toast.present();
    } catch (error) {
      console.error('No se pudo eliminar la inspección.', error);
      this.message.set('No se pudo eliminar la inspección. Inténtalo nuevamente.');
    } finally {
      this.busy.set(false);
    }
  }

  private releasePhotos(): void {
    this.selectedPhoto.set(null);
    this.photos().forEach((url) => URL.revokeObjectURL(url));
    this.photos.set([]);
  }
}
