import { Platform } from 'react-native';

export interface PickedPhoto {
  base64: string;
  mimeType: string;
  dataUrl: string;
}

const MAX_EDGE = 960;

/**
 * Picks an image from the device/browser and compresses it to JPEG <= 960px
 * so multimodal chat uploads stay fast and lightweight.
 */
export async function pickCompressedPhoto(): Promise<PickedPhoto | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return null;
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';

    let settled = false;
    const finish = (val: PickedPhoto | null) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(val);
    };

    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        finish(null);
        return;
      }
      try {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          try {
            const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height, 1));
            const w = Math.max(1, Math.round(img.width * scale));
            const h = Math.max(1, Math.round(img.height * scale));
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              finish(null);
              return;
            }
            ctx.drawImage(img, 0, 0, w, h);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
            const base64 = dataUrl.split(',')[1] ?? '';
            URL.revokeObjectURL(objectUrl);
            finish(base64 ? { base64, mimeType: 'image/jpeg', dataUrl } : null);
          } catch {
            URL.revokeObjectURL(objectUrl);
            finish(null);
          }
        };
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          finish(null);
        };
        img.src = objectUrl;
      } catch {
        finish(null);
      }
    };

    window.addEventListener(
      'focus',
      () => {
        setTimeout(() => {
          if (!input.files?.length) finish(null);
        }, 450);
      },
      { once: true },
    );

    document.body.appendChild(input);
    input.click();
  });
}
