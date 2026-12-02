import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { setupApp } from './../src/app.setup';

// Needs Postgres and Redis: run `npm run services:init` first
describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET / is public', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('GET /auth/me requires a session', () => {
    return request(app.getHttpServer()).get('/auth/me').expect(401);
  });

  it('GET /auth/me clears a stale session cookie', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', 'bootcamp_starter_session=stale')
      .expect(401);

    expect(response.headers['set-cookie']?.[0]).toMatch(
      /^bootcamp_starter_session=;.*Expires=Thu, 01 Jan 1970/,
    );
  });

  it('POST /auth/magic-link validates the body', () => {
    return request(app.getHttpServer())
      .post('/auth/magic-link')
      .send({ email: 'not-an-email' })
      .expect(400);
  });

  it('POST /auth/magic-link accepts an unknown email', () => {
    return request(app.getHttpServer())
      .post('/auth/magic-link')
      .send({ email: '  Nobody@Example.com ' })
      .expect(200, { success: true });
  });
});
