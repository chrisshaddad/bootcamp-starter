'use client';

import useSWR from 'swr';
import { useCallback } from 'react';
import { apiPostForm, fetcher, type ApiError } from '@/lib/api';
import {
  FILE_UPLOAD_FIELD,
  type FileDownloadUrlResponse,
  type FileListResponse,
  type FileResponse,
} from '@repo/contracts';

interface UseFilesReturn {
  files: FileListResponse['files'] | undefined;
  isLoading: boolean;
  error: ApiError | undefined;
  upload: (file: File) => Promise<FileResponse>;
  getDownloadUrl: (id: string) => Promise<FileDownloadUrlResponse>;
}

/**
 * Hook for the organization's stored files: list them, upload one, and get a
 * link to download one
 */
export function useFiles(): UseFilesReturn {
  const { data, error, isLoading, mutate } = useSWR<FileListResponse, ApiError>(
    '/files',
  );

  const upload = useCallback(
    async (file: File) => {
      const body = new FormData();
      body.append(FILE_UPLOAD_FIELD, file);
      const result = await apiPostForm<FileResponse>('/files', body);
      await mutate();
      return result;
    },
    [mutate],
  );

  // Download URLs expire after a few minutes, so get a fresh one every time
  const getDownloadUrl = useCallback(
    (id: string) =>
      fetcher<FileDownloadUrlResponse>(`/files/${id}/download-url`),
    [],
  );

  return {
    files: data?.files,
    isLoading,
    error,
    upload,
    getDownloadUrl,
  };
}
