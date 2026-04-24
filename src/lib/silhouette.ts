import type { BBox, Rect } from '@/types';

/**
 * 透過PNGから不透明ピクセルのバウンディングボックスを計算
 * alpha > 10 の範囲で min/max を集計
 */
export function computeBoundingBox(img: HTMLImageElement): BBox {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { x: 0, y: 0, w: img.width, h: img.height };
  ctx.drawImage(img, 0, 0);
  const pixels = ctx.getImageData(0, 0, img.width, img.height).data;

  let minX = img.width;
  let minY = img.height;
  let maxX = 0;
  let maxY = 0;
  let found = false;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const alpha = pixels[(y * img.width + x) * 4 + 3];
      if (alpha > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }
  if (!found) return { x: 0, y: 0, w: img.width, h: img.height };
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

/**
 * シルエット化（alpha>10 のピクセルを黒に塗る）
 */
export function toSilhouette(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.drawImage(img, 0, 0);
  const imgData = ctx.getImageData(0, 0, img.width, img.height);
  const pixels = imgData.data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] > 10) {
      pixels[i] = 0;
      pixels[i + 1] = 0;
      pixels[i + 2] = 0;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * 出題用の切り出し矩形を決定
 * bbox 内でランダム位置に、zoomLevel に応じたサイズ（bbox.w / zoomLevel）の矩形を選ぶ
 */
export function pickCropRect(bbox: BBox, zoomLevel: number): Rect {
  const cropW = bbox.w / zoomLevel;
  const cropH = bbox.h / zoomLevel;
  const x = bbox.x + Math.random() * Math.max(0, bbox.w - cropW);
  const y = bbox.y + Math.random() * Math.max(0, bbox.h - cropH);
  return { x, y, w: cropW, h: cropH };
}
