import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';

export interface InspectorProfile {
  nombreCompleto: string;
  telefono: string;
  cargo: string;
  zonaAsignada: string;
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/inspecta/perfil`;

  getProfile(): Promise<InspectorProfile> {
    return firstValueFrom(this.http.get<InspectorProfile>(this.url));
  }

  updateProfile(profile: InspectorProfile): Promise<InspectorProfile> {
    return firstValueFrom(this.http.put<InspectorProfile>(this.url, profile));
  }
}
