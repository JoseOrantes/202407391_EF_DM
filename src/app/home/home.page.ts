import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonChip,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonIcon,
  IonSpinner,
  IonTitle,
  IonToast,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add } from 'ionicons/icons';

import { AuthService } from '../auth/auth.service';
import { InspectionService } from '../inspections/inspection.service';
import type { Inspection, InspectionState } from '../inspections/inspection.service';
import { ProfileService } from '../profile/profile.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    IonButton,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardTitle,
    IonChip,
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonRefresher,
    IonRefresherContent,
    IonSearchbar,
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonIcon,
    IonSpinner,
    IonTitle,
    IonToast,
    IonToolbar,
    RouterLink,
  ],
})
export class HomePage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly inspections = inject(InspectionService);
  private readonly profileService = inject(ProfileService);
  private loadVersion = 0;
  private photoUrls: string[] = [];
  readonly errorMessage = signal('');
  readonly inspector = signal('');
  readonly loading = signal(false);
  readonly loaded = signal(false);
  readonly state = signal<InspectionState | 'todas'>('todas');
  readonly search = signal('');
  readonly items = signal<{ inspection: Inspection; photo: string | null }[]>([]);
  readonly filteredItems = computed(() => {
    const search = this.search().trim().toLocaleLowerCase();
    return this.items().filter(({ inspection }) =>
      `${inspection.nombreSitio} ${inspection.codigo}`.toLocaleLowerCase().includes(search),
    );
  });

  constructor() {
    addIcons({ add });
  }

  ionViewWillEnter(): void {
    void this.load();
    void this.loadProfile();
  }

  ionViewDidLeave(): void {
    this.loadVersion++;
    this.releasePhotos();
    this.items.set([]);
  }

  async loadProfile(): Promise<void> {
    try {
      const profile = await this.profileService.getProfile();
      this.inspector.set(profile.nombreCompleto);
    } catch (error) {
      console.error('No se pudo cargar el nombre del inspector.', error);
      this.errorMessage.set('No se pudo cargar el nombre del inspector.');
    }
  }

  async load(): Promise<void> {
    const version = ++this.loadVersion;
    this.loading.set(true);
    this.loaded.set(false);
    try {
      const inspections = await this.inspections.list(this.state());
      const photos = await Promise.all(
        inspections.map(async (inspection) => {
          const firstPhoto = inspection.fotos[0];
          if (!firstPhoto) return null;
          try {
            return await this.inspections.photo(firstPhoto.id);
          } catch (error) {
            console.error('No se pudo cargar una fotografía.', error);
            if (version === this.loadVersion) this.errorMessage.set('No se pudieron cargar algunas fotografías.');
            return null;
          }
        }),
      );
      if (version !== this.loadVersion) return;
      this.releasePhotos();
      const items = inspections.map((inspection, index) => {
        const blob = photos[index];
        const photo = blob ? URL.createObjectURL(blob) : null;
        if (photo) this.photoUrls.push(photo);
        return { inspection, photo };
      });
      this.items.set(items);
      this.loaded.set(true);
    } catch (error) {
      console.error('No se pudieron cargar las inspecciones.', error);
      if (version === this.loadVersion) this.errorMessage.set('No se pudieron cargar las inspecciones.');
    } finally {
      if (version === this.loadVersion) this.loading.set(false);
    }
  }

  setState(value: unknown): void {
    if (value !== 'todas' && value !== 'conforme' && value !== 'no_conforme') return;
    this.state.set(value);
    void this.load();
  }

  async refresh(event: CustomEvent): Promise<void> {
    try {
      await this.load();
    } finally {
      await (event.target as HTMLIonRefresherElement).complete();
    }
  }

  private releasePhotos(): void {
    this.photoUrls.forEach((url) => URL.revokeObjectURL(url));
    this.photoUrls = [];
  }

  async logout(): Promise<void> {
    try {
      await this.auth.logout();
      await this.router.navigateByUrl('/login', { replaceUrl: true });
    } catch (error) {
      console.error('No se pudo cerrar la sesión.', error);
      this.errorMessage.set('No se pudo cerrar la sesión. Inténtalo nuevamente.');
    }
  }
}
