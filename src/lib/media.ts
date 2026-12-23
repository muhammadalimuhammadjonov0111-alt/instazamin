/** Rasmni brauzerda kichraytirib JPEG dataURL qaytaradi. */
export function compressImage(file: File, maxDim = 1080, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d')!.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error("Rasmni o'qib bo'lmadi"));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Faylni o'qib bo'lmadi"));
    reader.readAsDataURL(file);
  });
}

export function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Faylni o'qib bo'lmadi"));
    reader.readAsDataURL(file);
  });
}

/** Rasm bo'lsa siqadi, video bo'lsa tekshirib raw dataURL qaytaradi. */
export async function prepareMedia(file: File): Promise<string> {
  if (file.type.startsWith('image/')) return compressImage(file);
  if (file.type.startsWith('video/')) {
    if (file.size > 12 * 1024 * 1024) throw new Error('Video juda katta (12MB gacha)');
    return fileToDataURL(file);
  }
  throw new Error('Faqat rasm yoki video yuklang');
}

/**
 * CSS filtrni rasmga "kuydirib" yangi dataURL qaytaradi.
 * Video yoki filtrsiz holatda asl qiymat qaytadi.
 */
export function applyFilterToDataUrl(dataUrl: string, filter: string): Promise<string> {
  return processImage(dataUrl, filter, 'original');
}

export type AspectRatio = 'original' | '1:1' | '4:5' | '16:9';

const RATIO_VALUES: Record<AspectRatio, number | null> = {
  original: null,
  '1:1': 1,
  '4:5': 4 / 5,
  '16:9': 16 / 9,
};

/** Rasmni filtrlaydi va (kerak bo'lsa) markazdan nisbatga mos kesadi. */
export function processImage(
  dataUrl: string,
  filter: string,
  ratio: AspectRatio = 'original'
): Promise<string> {
  if (dataUrl.startsWith('data:video')) return Promise.resolve(dataUrl);
  const target = RATIO_VALUES[ratio];
  const hasFilter = !!filter && filter !== 'none';
  if (!hasFilter && !target) return Promise.resolve(dataUrl);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (target) {
        if (img.width / img.height > target) {
          sw = img.height * target;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / target;
          sy = (img.height - sh) / 2;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(sw));
      canvas.height = Math.max(1, Math.round(sh));
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve(dataUrl);
      if (hasFilter && 'filter' in ctx) ctx.filter = filter;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.9));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/** Rasmni belgilangan hajmgacha bosqichma-bosqich siqadi (canvas). */
export async function compressToLimit(dataUrl: string, maxBytes = 800_000, maxDim = 1080): Promise<string> {
  if (dataUrl.startsWith('data:video')) return dataUrl;
  let quality = 0.82;
  let out = dataUrl;
  for (let i = 0; i < 6 && out.length > maxBytes; i++) {
    quality = Math.max(0.35, quality - 0.12);
    out = await new Promise<string>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(out);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(out);
      img.src = out;
    });
  }
  return out;
}

/** Avatar uchun 300x300 kvadrat JPEG dataURL (30-50KB atrofida). */
export function avatarDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 300;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas xatosi'));
        const min = Math.min(img.width, img.height);
        const sx = (img.width - min) / 2;
        const sy = (img.height - min) / 2;
        ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error("Rasmni o'qib bo'lmadi"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Faylni o'qib bo'lmadi"));
    reader.readAsDataURL(file);
  });
}
