'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Download, FileText, HardDrive, Loader2, Upload } from 'lucide-react';
import { MAX_FILE_UPLOAD_BYTES } from '@repo/contracts';
import { useFiles } from '@/hooks/use-files';
import { ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const RUSTFS_CONSOLE_URL = 'http://localhost:9001';

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unit]}`;
}

function toastError(error: unknown) {
  toast.error(
    error instanceof ApiError
      ? error.message
      : 'Something went wrong. Please try again.',
  );
}

export function StorageDemo() {
  const { files, isLoading, error, upload, getDownloadUrl } = useFiles();
  const inputRef = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const onUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) {
      return;
    }
    if (selected.size > MAX_FILE_UPLOAD_BYTES) {
      toast.error(
        `${selected.name} is over the ${formatBytes(MAX_FILE_UPLOAD_BYTES)} limit`,
      );
      return;
    }

    setIsUploading(true);
    try {
      const file = await upload(selected);
      toast.success(`Uploaded ${file.filename}`);
      setSelected(null);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    } catch (uploadError) {
      toastError(uploadError);
    } finally {
      setIsUploading(false);
    }
  };

  const onDownload = async (id: string) => {
    setDownloadingId(id);
    try {
      const { url } = await getDownloadUrl(id);
      // Storage answers with Content-Disposition: attachment, so the browser
      // saves the file and stays on this page
      window.location.assign(url);
    } catch (downloadError) {
      toastError(downloadError);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">File storage</h1>
          <span className="inline-flex items-center rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-medium text-primary-base">
            Local only
          </span>
        </div>
        <p className="mt-1 text-sm text-gray-500">
          Upload a file to RustFS, the S3-compatible storage started by{' '}
          <code>docker compose</code>, then download it again. Browse the bucket
          in the{' '}
          <a
            href={RUSTFS_CONSOLE_URL}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-primary-base hover:underline"
          >
            RustFS console
          </a>
          .
        </p>
      </div>

      <Card className="border-gray-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-semibold text-gray-900">
            <Upload className="h-5 w-5 text-gray-500" />
            Upload a file
          </CardTitle>
          <CardDescription>
            Any type, up to {formatBytes(MAX_FILE_UPLOAD_BYTES)}. Your
            organization&apos;s members can see it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={onUpload}
            className="flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 flex-col gap-2">
              <Label htmlFor="file" className="sr-only">
                File
              </Label>
              <Input
                ref={inputRef}
                id="file"
                type="file"
                // Picking another file mid-upload would be cleared on success
                disabled={isUploading}
                onChange={(event) =>
                  setSelected(event.target.files?.[0] ?? null)
                }
              />
            </div>
            <Button type="submit" disabled={!selected || isUploading}>
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {isUploading ? 'Uploading…' : 'Upload'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-gray-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg font-semibold text-gray-900">
            <HardDrive className="h-5 w-5 text-gray-500" />
            Files
            {files && (
              <span className="text-sm font-normal text-gray-500">
                ({files.length})
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="py-10 text-center text-error">
              {error.message || 'Failed to load files'}
            </div>
          ) : !files?.length ? (
            <div className="py-10 text-center text-gray-500">
              No files yet. Upload one above.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Uploaded by</TableHead>
                  <TableHead>Uploaded</TableHead>
                  <TableHead className="w-0" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {files.map((file) => (
                  <TableRow key={file.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 shrink-0 text-gray-400" />
                        <div>
                          <div className="font-medium text-gray-900">
                            {file.filename}
                          </div>
                          <div className="text-xs text-gray-500">
                            {file.contentType}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-gray-600">
                      {formatBytes(file.size)}
                    </TableCell>
                    <TableCell className="text-gray-600">
                      {file.uploadedBy?.name ?? 'Deleted user'}
                    </TableCell>
                    <TableCell className="text-gray-600">
                      {new Date(file.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={downloadingId === file.id}
                        onClick={() => onDownload(file.id)}
                      >
                        {downloadingId === file.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                        Download
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
