import ImageKit from 'imagekit';

export const IMAGEKIT_CONFIGURATION_MESSAGE =
  'ImageKit cloud storage is not configured. Please set IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT in server/.env';

export class ImageKitConfigurationError extends Error {
  constructor() {
    super(IMAGEKIT_CONFIGURATION_MESSAGE);
    this.name = 'ImageKitConfigurationError';
    this.code = 'IMAGEKIT_NOT_CONFIGURED';
  }
}

export function getImageKitClient() {
  const { IMAGEKIT_PRIVATE_KEY, IMAGEKIT_PUBLIC_KEY, IMAGEKIT_URL_ENDPOINT } = process.env;
  if (!IMAGEKIT_PUBLIC_KEY || !IMAGEKIT_PRIVATE_KEY || !IMAGEKIT_URL_ENDPOINT) {
    throw new ImageKitConfigurationError();
  }

  return new ImageKit({
    publicKey: IMAGEKIT_PUBLIC_KEY,
    privateKey: IMAGEKIT_PRIVATE_KEY,
    urlEndpoint: IMAGEKIT_URL_ENDPOINT,
  });
}
