import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { User } from '@repo/db';
import { FilesService } from './files.service';
import { PrismaService } from '../database/prisma.service';
import { StorageService } from '../storage/storage.service';

describe('FilesService', () => {
  let service: FilesService;
  const prisma = {
    storedFile: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
    },
  };
  const storage = {
    putObject: jest.fn(),
    deleteObject: jest.fn(),
    getDownloadUrl: jest.fn(),
  };

  const member = { id: 'user-1', organizationId: 'org-1' } as User;
  const superAdmin = { id: 'admin-1', organizationId: null } as User;
  const upload = {
    originalname: 'report.pdf',
    mimetype: 'application/pdf',
    size: 3,
    buffer: Buffer.from('pdf'),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FilesService,
        { provide: PrismaService, useValue: prisma },
        { provide: StorageService, useValue: storage },
      ],
    }).compile();

    service = module.get<FilesService>(FilesService);
  });

  it("lists only the user's organization's files", async () => {
    prisma.storedFile.findMany.mockResolvedValue([]);

    await expect(service.findAll(member)).resolves.toEqual({ files: [] });
    expect(prisma.storedFile.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { organizationId: 'org-1' } }),
    );
  });

  it('stores the object under an organization key, then records it', async () => {
    prisma.storedFile.create.mockResolvedValue({ id: 'file-1' });

    await expect(service.upload(member, upload)).resolves.toEqual({
      id: 'file-1',
    });

    const [key, body, contentType] = storage.putObject.mock.calls[0] as [
      string,
      Buffer,
      string,
    ];
    expect(key).toMatch(/^organizations\/org-1\/[0-9a-f-]{36}$/);
    expect(body).toBe(upload.buffer);
    expect(contentType).toBe('application/pdf');
    expect(prisma.storedFile.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          key,
          organizationId: 'org-1',
          uploadedById: 'user-1',
          filename: 'report.pdf',
          size: 3,
        }) as unknown,
      }),
    );
  });

  it('deletes the object when the database insert fails', async () => {
    prisma.storedFile.create.mockRejectedValue(new Error('db down'));
    storage.deleteObject.mockResolvedValue(undefined);

    await expect(service.upload(member, upload)).rejects.toThrow('db down');
    const [uploadedKey] = storage.putObject.mock.calls[0] as [string];
    expect(storage.deleteObject).toHaveBeenCalledWith(uploadedKey);
  });

  it('refuses users without an organization', async () => {
    await expect(service.findAll(superAdmin)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(service.upload(superAdmin, upload)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(storage.putObject).not.toHaveBeenCalled();
  });

  it("only signs download URLs for the organization's own files", async () => {
    prisma.storedFile.findFirst.mockResolvedValue(null);

    await expect(
      service.getDownloadUrl(member, 'file-from-another-org'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.storedFile.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'file-from-another-org', organizationId: 'org-1' },
      }),
    );
    expect(storage.getDownloadUrl).not.toHaveBeenCalled();
  });

  it('returns a download URL for a file in the organization', async () => {
    prisma.storedFile.findFirst.mockResolvedValue({
      key: 'organizations/org-1/abc',
      filename: 'report.pdf',
    });
    storage.getDownloadUrl.mockResolvedValue('http://storage/signed');

    await expect(service.getDownloadUrl(member, 'file-1')).resolves.toEqual({
      url: 'http://storage/signed',
    });
    expect(storage.getDownloadUrl).toHaveBeenCalledWith(
      'organizations/org-1/abc',
      'report.pdf',
    );
  });
});
