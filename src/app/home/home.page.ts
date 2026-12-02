import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonHeader, IonToolbar, IonTitle, IonContent, IonToast } from '@ionic/angular';

import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [IonButton, IonHeader, IonToolbar, IonTitle, IonContent, IonToast, RouterLink],
})
export class HomePage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly errorMessage = signal('');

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
