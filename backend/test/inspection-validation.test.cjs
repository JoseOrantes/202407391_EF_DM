const test = require('node:test');
const assert = require('node:assert/strict');

const { validateInspection } = require('../dist/infrastructure/services/inspectionValidation');

const photo = {
  mimeType: 'image/png',
  base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==',
};

function validInspection() {
  return {
    nombreSitio: 'Bodega central',
    tipoId: 1,
    fechaInspeccion: '2020-01-01',
    estado: 'conforme',
    requiereSeguimiento: false,
    fotos: [photo],
  };
}

test('validates inspection dates and conditional follow-up dates', () => {
  assert.equal(validateInspection(validInspection()).ok, true);
  assert.equal(validateInspection({ ...validInspection(), fechaInspeccion: '9999-12-31' }).ok, false);
  assert.equal(validateInspection({ ...validInspection(), fechaInspeccion: '2020-02-30' }).ok, false);
  assert.equal(
    validateInspection({ ...validInspection(), requiereSeguimiento: true, fechaSeguimiento: '2020-01-01' }).ok,
    false,
  );
  assert.equal(
    validateInspection({ ...validInspection(), requiereSeguimiento: true, fechaSeguimiento: '2020-01-02' }).ok,
    true,
  );
});

test('requires conditional severity, observations and at least two critical photos', () => {
  const nonconforming = {
    ...validInspection(),
    estado: 'no_conforme',
    severidad: 'critica',
    observaciones: 'Es necesario reparar este equipo.',
  };
  assert.equal(validateInspection(nonconforming).ok, false);
  assert.equal(validateInspection({ ...nonconforming, fotos: [photo, photo] }).ok, true);
  assert.equal(validateInspection({ ...nonconforming, fotos: [photo, photo], observaciones: 'corto' }).ok, false);
  assert.equal(validateInspection({ ...validInspection(), severidad: 'alta' }).ok, false);
});

test('rejects invalid photo counts, formats and encoded content', () => {
  assert.equal(validateInspection({ ...validInspection(), fotos: [] }).ok, false);
  assert.equal(validateInspection({ ...validInspection(), fotos: [photo, photo, photo, photo] }).ok, false);
  assert.equal(validateInspection({ ...validInspection(), fotos: [{ ...photo, mimeType: 'image/jpeg' }] }).ok, false);
  assert.equal(validateInspection({ ...validInspection(), fotos: [{ ...photo, base64: 'invalid!' }] }).ok, false);
});

test('enforces the 5 MiB limit on decoded photo bytes', () => {
  const contents = Buffer.alloc(5 * 1024 * 1024 + 1);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(contents);
  const atLimit = { mimeType: 'image/png', base64: contents.subarray(0, -1).toString('base64') };
  const aboveLimit = { mimeType: 'image/png', base64: contents.toString('base64') };
  assert.equal(validateInspection({ ...validInspection(), fotos: [atLimit] }).ok, true);
  assert.equal(validateInspection({ ...validInspection(), fotos: [aboveLimit] }).ok, false);
});
