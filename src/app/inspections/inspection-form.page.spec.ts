import { FormControl, FormGroup } from '@angular/forms';

import { followUpAfterInspection, notFutureDate } from './inspection-form.page';

describe('Validadores de inspección', () => {
  it('acepta fecha y hora de ion-datetime y rechaza fechas futuras o inválidas', () => {
    expect(notFutureDate(new FormControl('2020-02-29T10:00:00'))).toBeNull();
    expect(notFutureDate(new FormControl('2020-02-30T10:00:00'))).toEqual({ invalidDate: true });
    expect(notFutureDate(new FormControl('9999-01-01'))).toEqual({ invalidDate: true });
  });

  it('exige seguimiento posterior al día de inspección solo cuando está activado', () => {
    const form = new FormGroup({
      requiereSeguimiento: new FormControl(true),
      fechaInspeccion: new FormControl('2020-02-29T08:00:00'),
      fechaSeguimiento: new FormControl('2020-02-29T23:00:00'),
    });
    expect(followUpAfterInspection(form)).toEqual({ invalidFollowUp: true });
    form.controls.fechaSeguimiento.setValue('2020-03-01T00:00:00');
    expect(followUpAfterInspection(form)).toBeNull();
    form.controls.requiereSeguimiento.setValue(false);
    form.controls.fechaSeguimiento.setValue('2019-01-01');
    expect(followUpAfterInspection(form)).toBeNull();
  });
});
