import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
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

import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  imports: [FormsModule, IonButton, IonContent, IonHeader, IonInput, IonItem, IonText, IonTitle, IonToast, IonToolbar],
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly loadingController = inject(LoadingController);

  email = '';
  password = '';
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  async login(): Promise<void> {
    this.loading.set(true);
    try {
      const overlay = await this.loadingController.create({ message: 'Iniciando sesión...' });
      await overlay.present();
      try {
        await this.auth.login(this.email.trim(), this.password);
      } finally {
        await overlay.dismiss();
      }
      this.password = '';
      await this.router.navigateByUrl('/home', { replaceUrl: true });
    } catch (error) {
      this.errorMessage.set(
        error instanceof HttpErrorResponse && error.status === 401
          ? 'Correo o contraseña incorrectos.'
          : 'No se pudo iniciar sesión. Revisa la conexión e inténtalo nuevamente.',
      );
      console.error('Error al iniciar sesión.', error);
    } finally {
      this.loading.set(false);
    }
  }
}
