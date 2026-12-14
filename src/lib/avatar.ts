export const AVATAR_STORAGE_KEY = "biztrack:avatar";
export const AVATAR_EVENT = "biztrack:avatar-updated";

export function readCachedAvatar(): string {
  try {
    return localStorage.getItem(AVATAR_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function cacheAvatar(url: string) {
  try {
    if (url) {
      localStorage.setItem(AVATAR_STORAGE_KEY, url);
    } else {
      localStorage.removeItem(AVATAR_STORAGE_KEY);
    }
    window.dispatchEvent(new CustomEvent(AVATAR_EVENT, { detail: url }));
  } catch {
    // Ignore storage errors in private mode
  }
}

export function compressImageToDataUrl(file: File, maxSize = 200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported."));
          return;
        }
        const scale = Math.max(maxSize / img.width, maxSize / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        const x = (maxSize - w) / 2;
        const y = (maxSize - h) / 2;
        ctx.drawImage(img, x, y, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
