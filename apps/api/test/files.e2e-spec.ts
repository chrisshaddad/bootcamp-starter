import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { randomUUID } from 'crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import {
  MAX_FILE_UPLOAD_BYTES,
  type FileDownloadUrlResponse,
  type FileListResponse,
  type FileResponse,
} from '@repo/contracts';
import { AppModule } from './../src/app.module';
import { setupApp } from './../src/app.setup';
import { PrismaService } from './../src/database/prisma.service';
import { SessionService } from './../src/auth/session.service';
import { SESSION_COOKIE_NAME } from './../src/auth/session.constants';
import { StorageService } from './../src/storage/storage.service';

// Needs Postgres, Redis and RustFS: run `npm run services:init` first
describe('Files (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const userIds: string[] = [];
  const organizationIds: string[] = [];

  /**
   * Signs in a new user, in a new organization unless `withOrganization` is
   * false, and returns the session as a Cookie header
   */
  async function signIn({ withOrganization = true } = {}): Promise<string> {
    const user = await prisma.user.create({
      data: {
        email: `files-e2e-${randomUUID()}@example.com`,
        name: 'Files E2E',
        role: withOrganization ? 'ORG_ADMIN' : 'SUPER_ADMIN',
        isConfirmed: true,
      },
    });
    userIds.push(user.id);

    if (withOrganization) {
      const organization = await prisma.organization.create({
        data: { name: 'Files E2E', status: 'ACTIVE', createdById: user.id },
      });
      organizationIds.push(organization.id);
      await prisma.user.update({
        where: { id: user.id },
        data: { organizationId: organization.id },
      });
    }

    const sessionId = await app.get(SessionService).createSession(user.id);
    return `${SESSION_COOKIE_NAME}=${sessionId}`;
  }

  function upload(cookie: string, content: string, filename: string) {
    return request(app.getHttpServer())
      .post('/files')
      .set('Cookie', cookie)
      .attach('file', Buffer.from(content), {
        filename,
        contentType: 'text/plain',
      });
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    const files = await prisma.storedFile.findMany({
      where: { organizationId: { in: organizationIds } },
      select: { key: true },
    });
    const storage = app.get(StorageService);
    await Promise.all(files.map(({ key }) => storage.deleteObject(key)));

    const sessions = app.get(SessionService);
    await Promise.all(userIds.map((id) => sessions.deleteAllUserSessions(id)));
    // Organizations first: they block deleting their creators, and their
    // deletion cascades to the file rows
    await prisma.organization.deleteMany({
      where: { id: { in: organizationIds } },
    });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });

    await app.close();
  });

  it('GET /files requires a session', () => {
    return request(app.getHttpServer()).get('/files').expect(401);
  });

  it('uploads a file, lists it and downloads it from storage', async () => {
    const cookie = await signIn();

    const uploaded = await upload(cookie, 'hello storage', 'héllo.txt').expect(
      201,
    );
    const file = uploaded.body as FileResponse;
    expect(file).toMatchObject({
      filename: 'héllo.txt',
      contentType: 'text/plain',
      size: 13,
    });

    const list = await request(app.getHttpServer())
      .get('/files')
      .set('Cookie', cookie)
      .expect(200);
    expect((list.body as FileListResponse).files.map(({ id }) => id)).toEqual([
      file.id,
    ]);

    const link = await request(app.getHttpServer())
      .get(`/files/${file.id}/download-url`)
      .set('Cookie', cookie)
      .expect(200);
    // The presigned URL works on its own, without the session cookie
    const download = await fetch((link.body as FileDownloadUrlResponse).url);
    expect(download.status).toBe(200);
    expect(await download.text()).toBe('hello storage');
    expect(download.headers.get('content-disposition')).toBe(
      `attachment; filename="h_llo.txt"; filename*=UTF-8''h%C3%A9llo.txt`,
    );
  });

  it("keeps an organization's files away from other organizations", async () => {
    const owner = await signIn();
    const outsider = await signIn();

    const uploaded = await upload(owner, 'private', 'private.txt').expect(201);
    const { id } = uploaded.body as FileResponse;

    await request(app.getHttpServer())
      .get(`/files/${id}/download-url`)
      .set('Cookie', outsider)
      .expect(404);
    await request(app.getHttpServer())
      .get('/files')
      .set('Cookie', outsider)
      .expect(200, { files: [] });
  });

  it('refuses users without an organization', async () => {
    const cookie = await signIn({ withOrganization: false });

    await upload(cookie, 'nope', 'nope.txt').expect(403);
  });

  it('POST /files requires a file', async () => {
    const cookie = await signIn();

    await request(app.getHttpServer())
      .post('/files')
      .set('Cookie', cookie)
      .expect(400);
  });

  it('POST /files rejects files over the size limit', async () => {
    const cookie = await signIn();

    await upload(
      cookie,
      'x'.repeat(MAX_FILE_UPLOAD_BYTES + 1),
      'big.txt',
    ).expect(413);
  });
});
