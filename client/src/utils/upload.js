import { api } from './api';

export const IMAGE_ACCEPT = '.jpg,.jpeg,.jfif,.png,.webp,.gif,.avif';
export const VIDEO_ACCEPT = '.mp4,.webm';
export const PDF_ACCEPT = '.pdf';
export const DOCUMENT_ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.webp';

export const formatSize = (bytes) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export const checkFile = (file, accept) => {
  const ext = `.${file.name.split('.').pop().toLowerCase()}`;
  if (!accept.split(',').includes(ext)) return `${file.name}: only ${accept.replace(/\./g, '').toUpperCase()} files are allowed`;
  if (!file.size) return `${file.name} is empty`;
  return '';
};

const MAX_SIDE = 2560;

// Shrinks a photo and converts it to WebP in the browser: the whole picture, same shape, fewer bytes.
// Falls back to the original file whenever that would not help.
export const optimizeImage = async (file) => {
  // .jfif is an ordinary JPEG under another name.
  const source = /\.jfif$/i.test(file.name)
    ? new File([file], file.name.replace(/\.jfif$/i, '.jpg'), { type: 'image/jpeg' })
    : file;
  if (!/\.(jpe?g|png|webp)$/i.test(source.name) || typeof createImageBitmap !== 'function') return source;
  try {
    const bitmap = await createImageBitmap(source, { imageOrientation: 'from-image' });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && source.size < 300 * 1024) return source;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.88));
    if (!blob || blob.type !== 'image/webp' || blob.size >= source.size) return source;
    return new File([blob], source.name.replace(/\.[^.]+$/, '.webp'), { type: 'image/webp' });
  } catch {
    return source;
  }
};

// Sends a file in pieces, so large videos work even where one request is limited to a few MB.
export const uploadFile = async (file, { onProgress, visibility } = {}) => {
  const { data } = await api.post('/media/init', { filename: file.name, size: file.size, visibility });
  for (let i = 0; i < data.chunks; i += 1) {
    const piece = file.slice(i * data.chunkSize, (i + 1) * data.chunkSize);
    const send = () =>
      api.put(`/media/${data.id}/chunk/${i}`, piece, {
        headers: { 'Content-Type': 'application/octet-stream' },
        timeout: 120000,
        onUploadProgress: (e) => onProgress?.(Math.min(99, Math.round(((i * data.chunkSize + e.loaded) / file.size) * 100))),
      });
    try {
      await send();
    } catch (error) {
      if (error.response) throw error;
      await send(); // one retry after a dropped connection
    }
  }
  const done = await api.post(`/media/${data.id}/complete`);
  onProgress?.(100);
  return done.data;
};

// Takes a still from a chosen video to use as its thumbnail. Resolves to null if the browser cannot.
export const captureVideoPoster = (file) =>
  new Promise((resolve) => {
    const video = document.createElement('video');
    const source = URL.createObjectURL(file);
    let done = false;
    const finish = (result) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(source);
      resolve(result);
    };
    video.muted = true;
    video.preload = 'auto';
    video.onloadeddata = () => {
      video.currentTime = Math.min(1, (video.duration || 2) / 2);
    };
    video.onseeked = () => {
      const width = Math.min(960, video.videoWidth);
      if (!width) return finish(null);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = Math.round((video.videoHeight / video.videoWidth) * width);
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      return canvas.toBlob(
        (blob) => finish(blob ? new File([blob], 'video-thumbnail.jpg', { type: 'image/jpeg' }) : null),
        'image/jpeg',
        0.85
      );
    };
    video.onerror = () => finish(null);
    setTimeout(() => finish(null), 8000);
    video.src = source;
  });
