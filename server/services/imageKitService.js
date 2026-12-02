const signedUrlLifetimeSeconds = 60 * 60;

function getErrorStatus(error) {
  return error.statusCode ?? error.response?.status ?? error.response?.statusCode;
}

export function createSignedImageKitUrl(imagekit, fileUrl) {
  return imagekit.url({
    src: fileUrl,
    signed: true,
    expireSeconds: signedUrlLifetimeSeconds,
  });
}

export async function deleteImageKitFileIfPresent(imagekit, fileId) {
  if (!fileId) {
    return;
  }

  try {
    await imagekit.deleteFile(fileId);
  } catch (error) {
    if (getErrorStatus(error) !== 404) {
      throw error;
    }
  }
}
