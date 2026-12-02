import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';

export type InspectionState = 'conforme' | 'no_conforme';
export type InspectionSeverity = 'baja' | 'media' | 'alta' | 'critica';

export interface InspectionType {
  id: number;
  nombre: string;
}

export interface InspectionPhotoInput {
  mimeType: 'image/jpeg' | 'image/png';
  base64: string;
}

export interface InspectionInput {
  nombreSitio: string;
  tipoId: number;
  fechaInspeccion: string;
  estado: InspectionState;
  severidad: InspectionSeverity | null;
  observaciones: string | null;
  requiereSeguimiento: boolean;
  fechaSeguimiento: string | null;
  fotos: InspectionPhotoInput[];
}

export interface Inspection {
  id: number;
  codigo: string;
  nombreSitio: string;
  tipo: InspectionType;
  fechaInspeccion: string;
  estado: InspectionState;
  severidad: InspectionSeverity | null;
  observaciones: string | null;
  requiereSeguimiento: boolean;
  fechaSeguimiento: string | null;
  fotos: { id: number; url: string }[];
}

@Injectable({ providedIn: 'root' })
export class InspectionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/inspecta`;

  list(state: InspectionState | 'todas'): Promise<Inspection[]> {
    const params = state === 'todas' ? new HttpParams() : new HttpParams().set('estado', state);
    return firstValueFrom(this.http.get<Inspection[]>(`${this.url}/inspecciones`, { params }));
  }

  types(): Promise<InspectionType[]> {
    return firstValueFrom(this.http.get<InspectionType[]>(`${this.url}/tipos-inspeccion`));
  }

  create(inspection: InspectionInput): Promise<{ id: number; codigo: string }> {
    return firstValueFrom(this.http.post<{ id: number; codigo: string }>(`${this.url}/inspecciones`, inspection));
  }

  get(id: string): Promise<Inspection> {
    return firstValueFrom(this.http.get<Inspection>(`${this.url}/inspecciones/${encodeURIComponent(id)}`));
  }

  delete(id: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.url}/inspecciones/${id}`));
  }

  photo(id: number): Promise<Blob> {
    return firstValueFrom(this.http.get(`${this.url}/fotos/${id}`, { responseType: 'blob' }));
  }
}
