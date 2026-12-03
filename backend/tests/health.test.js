import request from 'supertest';
import app from '../src/app.js';

describe('API', () => {
  it('GET /health repond ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('route inconnue : 404 au format {code, message}', async () => {
    const res = await request(app).get('/api/v1/inconnu');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NOT_FOUND');
  });
});
