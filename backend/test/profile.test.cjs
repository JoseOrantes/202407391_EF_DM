const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'local-test-secret-only';

const jwt = require('jsonwebtoken');
const app = require('../dist/app').default;
const User = require('../dist/models/usermodel').default;
const Profile = require('../dist/models/profilemodel').default;
const InspectaProfile = require('../dist/models/inspectaprofilemodel').default;
const { sequelize } = require('../dist/infrastructure/database/sequelize');

test('profile endpoints authenticate, isolate users and preserve census routes', async () => {
  const saved = new Map();
  User.findByPk = async (id) =>
    id === 1 || id === 2 ? { id_user: id, nombre: `Inspector ${id}`, apellido: 'Prueba' } : null;
  Profile.findOne = async () => ({ telefono: '12345678' });
  InspectaProfile.findByPk = async (id) => saved.get(id) ?? null;
  InspectaProfile.upsert = async (profile) => saved.set(profile.userId, profile);
  sequelize.query = async () => [];

  const server = await new Promise((resolve) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const headers = (id) => ({
      Authorization: `Bearer ${jwt.sign({ id }, process.env.JWT_SECRET)}`,
      'Content-Type': 'application/json',
    });

    assert.equal((await fetch(`${base}/api/inspecta/perfil`)).status, 401);
    const initial = await fetch(`${base}/api/inspecta/perfil`, { headers: headers(1) });
    assert.deepEqual(await initial.json(), {
      nombreCompleto: 'Inspector 1 Prueba',
      telefono: '12345678',
      cargo: '',
      zonaAsignada: '',
    });

    const invalid = await fetch(`${base}/api/inspecta/perfil`, {
      method: 'PUT',
      headers: headers(1),
      body: JSON.stringify({ nombreCompleto: ' ', telefono: '123', cargo: 'Inspector', zonaAsignada: 'Norte' }),
    });
    assert.equal(invalid.status, 422);

    const profile = {
      nombreCompleto: 'Inspector Actualizado',
      telefono: '55555555',
      cargo: 'Supervisor',
      zonaAsignada: 'Norte',
    };
    const updated = await fetch(`${base}/api/inspecta/perfil`, {
      method: 'PUT',
      headers: headers(1),
      body: JSON.stringify({ ...profile, userId: 2 }),
    });
    assert.equal(updated.status, 200);
    assert.deepEqual(await updated.json(), profile);
    assert.deepEqual(
      await (await fetch(`${base}/api/inspecta/perfil`, { headers: headers(1) })).json(),
      profile,
    );
    assert.equal(
      (await (await fetch(`${base}/api/inspecta/perfil`, { headers: headers(2) })).json()).nombreCompleto,
      'Inspector 2 Prueba',
    );
    assert.equal((await fetch(`${base}/api/censos`)).status, 200);
    assert.equal((await fetch(`${base}/api/censo`)).status, 200);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await sequelize.close();
  }
});
