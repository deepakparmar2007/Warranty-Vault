import { createSignedImageKitUrl } from './imageKitService.js';

export function createProductImageUrlMap(photoDocuments, imagekit) {
  const imageUrls = new Map();

  for (const document of photoDocuments) {
    const productId = document.productId?.toString();
    if (!productId || imageUrls.has(productId)) {
      continue;
    }

    imageUrls.set(productId, {
      documentId: document._id.toString(),
      url: createSignedImageKitUrl(imagekit, document.fileUrl),
    });
  }

  return imageUrls;
}
