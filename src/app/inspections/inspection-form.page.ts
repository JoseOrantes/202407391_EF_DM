import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Router } from '@angular/router';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonDatetime,
  IonHeader,
  IonInput,
  IonItem,
  IonRadio,
  IonRadioGroup,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTextarea,
  IonTitle,
  IonToast,
  IonToggle,
  IonToolbar,
  LoadingController,
  ToastController,
} from '@ionic/angular';

import { InspectionService } from './inspection.service';
import type { InspectionPhotoInput, InspectionSeverity, InspectionState, InspectionType } from './inspection.service';

function todayInGuatemala(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Guatemala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes): string => {
    const value = parts.find((item) => item.type === type)?.value;
    if (!value) throw new Error(`No se pudo determinar la fecha: ${type}`);
    return value;
  };
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1000-01-01') return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function dateOnly(value: unknown): string | null {
  if (typeof value !== 'string' || (value.length !== 10 && value[10] !== 'T')) return null;
  const date = value.slice(0, 10);
  return validDate(date) ? date : null;
}

export const notFutureDate: ValidatorFn = (control): ValidationErrors | null => {
  if (!control.value) return null;
  const date = dateOnly(control.value);
  return date && date <= todayInGuatemala() ? null : { invalidDate: true };
};

export const followUpAfterInspection: ValidatorFn = (control): ValidationErrors | null => {
  if (!control.get('requiereSeguimiento')?.value) return null;
  const followUpValue: unknown = control.get('fechaSeguimiento')?.value;
  if (!followUpValue) return null;
  const start = dateOnly(control.get('fechaInspeccion')?.value);
  const followUp = dateOnly(followUpValue);
  return start && followUp && followUp > start ? null : { invalidFollowUp: true };
};

function trimmedMinLength(minimum: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    typeof control.value === 'string' && control.value.trim().length >= minimum ? null : { trimmedLength: true };
}

@Component({
  selector: 'app-inspection-form',
  templateUrl: './inspection-form.page.html',
  imports: [
    ReactiveFormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonDatetime,
    IonHeader,
    IonInput,
    IonItem,
    IonRadio,
    IonRadioGroup,
    IonSelect,
    IonSelectOption,
    IonText,
    IonTextarea,
    IonTitle,
    IonToast,
    IonToggle,
    IonToolbar,
  ],
})
export class InspectionFormPage {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(InspectionService);
  private readonly router = inject(Router);
  private readonly loadingController = inject(LoadingController);
  private readonly toastController = inject(ToastController);
  readonly types = signal<InspectionType[]>([]);
  readonly typesLoaded = signal(false);
  readonly busy = signal(false);
  readonly savedCode = signal('');
  readonly message = signal('');
  readonly form = this.fb.group(
    {
      nombreSitio: this.fb.nonNullable.control('', [
        Validators.required,
        Validators.maxLength(60),
        trimmedMinLength(5),
      ]),
      tipoId: this.fb.control<number | null>(null, Validators.required),
      fechaInspeccion: this.fb.nonNullable.control('', [Validators.required, notFutureDate]),
      estado: this.fb.control<InspectionState | null>(null, Validators.required),
      severidad: this.fb.control<InspectionSeverity | null>(null),
      observaciones: this.fb.nonNullable.control(''),
      requiereSeguimiento: this.fb.nonNullable.control(false),
      fechaSeguimiento: this.fb.nonNullable.control({ value: '', disabled: true }),
      fotos: this.fb.nonNullable.control<InspectionPhotoInput[]>([], this.photoValidator()),
    },
    { validators: followUpAfterInspection },
  );

  constructor() {
    this.form.controls.estado.valueChanges.subscribe((state) => {
      const { severidad, observaciones } = this.form.controls;
      severidad.setValidators(state === 'no_conforme' ? [Validators.required] : []);
      observaciones.setValidators(state === 'no_conforme' ? [trimmedMinLength(20)] : []);
      if (state !== 'no_conforme') severidad.setValue(null);
      severidad.updateValueAndValidity();
      observaciones.updateValueAndValidity();
      this.form.controls.fotos.updateValueAndValidity();
    });
    this.form.controls.severidad.valueChanges.subscribe(() => this.form.controls.fotos.updateValueAndValidity());
    this.form.controls.requiereSeguimiento.valueChanges.subscribe((required) => {
      const date = this.form.controls.fechaSeguimiento;
      if (required) {
        date.setValidators([Validators.required]);
        date.enable();
      } else {
        date.clearValidators();
        date.reset('');
        date.disable();
      }
      date.updateValueAndValidity();
    });
  }

  ionViewWillEnter(): void {
    this.savedCode.set('');
    this.form.reset({
      nombreSitio: '',
      tipoId: null,
      fechaInspeccion: '',
      estado: null,
      severidad: null,
      observaciones: '',
      requiereSeguimiento: false,
      fechaSeguimiento: '',
      fotos: [],
    });
    void this.loadTypes();
  }

  async loadTypes(): Promise<void> {
    this.typesLoaded.set(false);
    try {
      this.types.set(await this.service.types());
      this.typesLoaded.set(true);
    } catch (error) {
      console.error('No se pudieron cargar los tipos de inspección.', error);
      this.message.set('No se pudieron cargar los tipos de inspección.');
    }
  }

  async takePhoto(): Promise<void> {
    if (this.busy() || this.form.controls.fotos.value.length >= 3) return;
    if (Capacitor.getPlatform() !== 'android') {
      this.message.set('La cámara está disponible en la aplicación Android.');
      return;
    }
    this.busy.set(true);
    try {
      let permissions = await Camera.checkPermissions();
      if (permissions.camera !== 'granted') permissions = await Camera.requestPermissions({ permissions: ['camera'] });
      if (permissions.camera !== 'granted') {
        this.message.set('Permite el acceso a la cámara en los ajustes del dispositivo.');
        return;
      }
      const photo = await Camera.getPhoto({
        source: CameraSource.Camera,
        resultType: CameraResultType.Base64,
        quality: 70,
        width: 1280,
        height: 1280,
        saveToGallery: false,
      });
      if (!photo.base64String || (photo.format !== 'jpeg' && photo.format !== 'jpg' && photo.format !== 'png')) {
        throw new Error('La cámara devolvió una imagen no compatible.');
      }
      const padding = photo.base64String.endsWith('==') ? 2 : photo.base64String.endsWith('=') ? 1 : 0;
      if ((photo.base64String.length * 3) / 4 - padding > 5 * 1024 * 1024) {
        this.message.set('La fotografía supera el límite de 5 MiB.');
        return;
      }
      const mimeType = photo.format === 'png' ? 'image/png' : 'image/jpeg';
      this.form.controls.fotos.setValue([...this.form.controls.fotos.value, { mimeType, base64: photo.base64String }]);
      this.form.controls.fotos.markAsTouched();
    } catch (error) {
      console.error('No se pudo capturar la fotografía.', error);
      this.message.set('No se pudo capturar la fotografía. Verifica los permisos o intenta de nuevo.');
    } finally {
      this.busy.set(false);
    }
  }

  removePhoto(index: number): void {
    this.form.controls.fotos.setValue(this.form.controls.fotos.value.filter((_, i) => i !== index));
    this.form.controls.fotos.markAsTouched();
  }

  async save(): Promise<void> {
    if (this.form.invalid || this.busy() || this.savedCode() || !this.typesLoaded()) return;
    const value = this.form.getRawValue();
    if (value.tipoId === null || value.estado === null) return;
    this.busy.set(true);
    try {
      const overlay = await this.loadingController.create({ message: 'Guardando inspección...' });
      await overlay.present();
      let result: { id: number; codigo: string };
      try {
        result = await this.service.create({
          ...value,
          tipoId: value.tipoId,
          estado: value.estado,
          fechaInspeccion: value.fechaInspeccion.slice(0, 10),
          nombreSitio: value.nombreSitio.trim(),
          observaciones: value.observaciones.trim() || null,
          severidad: value.estado === 'no_conforme' ? value.severidad : null,
          fechaSeguimiento: value.requiereSeguimiento ? value.fechaSeguimiento.slice(0, 10) : null,
        });
        this.savedCode.set(result.codigo);
      } finally {
        await overlay.dismiss();
      }
      await this.router.navigateByUrl('/home', { replaceUrl: true });
      const toast = await this.toastController.create({
        message: `Inspección ${result.codigo} guardada.`,
        color: 'success',
        duration: 4000,
      });
      await toast.present();
    } catch (error) {
      console.error('No se pudo guardar la inspección.', error);
      this.message.set(
        this.savedCode()
          ? `La inspección ${this.savedCode()} se guardó, pero no se pudo volver al listado.`
          : error instanceof HttpErrorResponse && typeof error.error?.error === 'string'
            ? error.error.error
            : 'No se pudo guardar la inspección. Inténtalo nuevamente.',
      );
    } finally {
      this.busy.set(false);
    }
  }

  private photoValidator(): ValidatorFn {
    return (control): ValidationErrors | null => {
      const photos: InspectionPhotoInput[] = control.value;
      const minimum = this.form?.controls.severidad.value === 'critica' ? 2 : 1;
      return Array.isArray(photos) && photos.length >= minimum && photos.length <= 3 ? null : { photoCount: true };
    };
  }
}
