const test = require('node:test');
const assert = require('node:assert/strict');

test('inspection persistence, user isolation and concurrent sequences', {
  skip: process.env.INSPECTA_TEST_DB !== '1',
}, async () => {
  if (
    process.env.DB_HOST !== '127.0.0.1' ||
    !process.env.DB_NAME?.startsWith('inspecta_ephemeral_') ||
    !process.env.INSPECTA_TEST_SOCKET?.startsWith('/')
  ) {
    throw new Error('Integration tests require a dedicated local socket and inspecta_ephemeral_ database');
  }
  process.env.JWT_SECRET = 'local-test-secret-only';

  const jwt = require('jsonwebtoken');
  const app = require('../dist/app').default;
  const { sequelize } = require('../dist/infrastructure/database/sequelize');
  sequelize.connectionManager.config.dialectOptions = { socketPath: process.env.INSPECTA_TEST_SOCKET };
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    await sequelize.query(
      "INSERT INTO users (id_user, email, password, createdAt, updatedAt) VALUES " +
      "(1, 'user1@example.invalid', 'test', NOW(), NOW()), (2, 'user2@example.invalid', 'test', NOW(), NOW())",
    );
    const base = `http://127.0.0.1:${server.address().port}/api/inspecta`;
    const headers = (id) => ({
      Authorization: `Bearer ${jwt.sign({ id }, process.env.JWT_SECRET)}`,
      'Content-Type': 'application/json',
    });
    const photo = {
      mimeType: 'image/png',
      base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==',
    };
    const inspection = {
      nombreSitio: 'Bodega central',
      tipoId: 1,
      fechaInspeccion: '2020-01-01',
      estado: 'conforme',
      requiereSeguimiento: false,
      fotos: [photo],
    };
    const create = (data) => fetch(`${base}/inspecciones`, {
      method: 'POST',
      headers: headers(1),
      body: JSON.stringify(data),
    });

    assert.equal((await fetch(`${base}/inspecciones`)).status, 401);
    const types = await fetch(`${base}/tipos-inspeccion`, { headers: headers(1) });
    assert.equal((await types.json()).length, 4);
    const invalid = await create({ ...inspection, estado: 'no_conforme', severidad: 'critica', observaciones: 'Observaciones suficientemente largas' });
    assert.equal(invalid.status, 422);

    const responses = await Promise.all([create(inspection), create(inspection)]);
    assert.deepEqual(responses.map((response) => response.status), [201, 201]);
    const created = await Promise.all(responses.map((response) => response.json()));
    assert.deepEqual(created.map((item) => item.codigo).sort(), ['INS-7391-001', 'INS-7391-002']);
    const detail = await fetch(`${base}/inspecciones/${created[0].id}`, { headers: headers(1) });
    const data = await detail.json();
    assert.equal(data.fotos.length, 1);
    assert.equal((await fetch(`${base}/inspecciones/${created[0].id}`, { headers: headers(2) })).status, 404);
    const image = await fetch(`http://127.0.0.1:${server.address().port}${data.fotos[0].url}`, { headers: headers(1) });
    assert.equal(image.headers.get('content-type'), 'image/png');
    assert.deepEqual(Buffer.from(await image.arrayBuffer()), Buffer.from(photo.base64, 'base64'));
    assert.equal((await fetch(`http://127.0.0.1:${server.address().port}${data.fotos[0].url}`, { headers: headers(2) })).status, 404);
    assert.equal((await fetch(`${base}/inspecciones/${created[0].id}`, { method: 'DELETE', headers: headers(2) })).status, 404);
    assert.equal((await fetch(`${base}/inspecciones/${created[0].id}`, { method: 'DELETE', headers: headers(1) })).status, 204);
    assert.equal((await fetch(`http://127.0.0.1:${server.address().port}${data.fotos[0].url}`, { headers: headers(1) })).status, 404);
    assert.equal((await (await create(inspection)).json()).codigo, 'INS-7391-003');

    const largeImage = Buffer.alloc(5 * 1024 * 1024);
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(largeImage);
    const largePhoto = { mimeType: 'image/png', base64: largeImage.toString('base64') };
    const largeResponse = await create({ ...inspection, fotos: [largePhoto, largePhoto, largePhoto] });
    assert.equal(largeResponse.status, 201, await largeResponse.text());
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await sequelize.close();
  }
});
