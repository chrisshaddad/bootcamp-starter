// Upload limits for POST /files (multipart/form-data, one file in the `file`
// field). The API enforces them; the web app checks first for a faster error.
export const FILE_UPLOAD_FIELD = 'file';
export const MAX_FILE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
