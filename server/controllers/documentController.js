import mongoose from 'mongoose';
import Document from '../models/Document.js';
import Product from '../models/Product.js';
import {
  getImageKitClient,
  ImageKitConfigurationError,
} from '../config/imagekit.js';
import {
  createSignedImageKitUrl,
  deleteImageKitFileIfPresent,
} from '../services/imageKitService.js';

const documentTypes = Document.schema.path('documentType').enumValues;

function configurationUnavailable(res, error) {
  if (!(error instanceof ImageKitConfigurationError)) {
    return false;
  }

  res.status(503).json({ status: 'error', message: error.message });
  return true;
}

function imageKitFailure(res, error, action) {
  console.error(`ImageKit ${action} failed: ${error.message}`);
  return res.status(502).json({
    status: 'error',
    message: `The document could not be ${action}. Please try again.`,
  });
}

function signDocumentUrl(document, imagekit) {
  const plainDocument =
    typeof document.toObject === 'function' ? document.toObject() : { ...document };
  return {
    ...plainDocument,
    fileUrl: createSignedImageKitUrl(imagekit, plainDocument.fileUrl),
  };
}

function isValidObjectId(value) {
  return mongoose.isObjectIdOrHexString(value);
}

export async function uploadDocument(req, res) {
  if (!isValidObjectId(req.params.productId)) {
    return res.status(404).json({ status: 'error', message: 'Product not found.' });
  }

  const product = await Product.findOne({
    _id: req.params.productId,
    userId: req.user._id,
  });
  if (!product) {
    return res.status(404).json({ status: 'error', message: 'Product not found.' });
  }
  if (!req.file) {
    return res.status(400).json({ status: 'error', message: 'Choose a file to upload.' });
  }

  const documentType = req.body.documentType || 'Receipt';
  if (!documentTypes.includes(documentType)) {
    return res.status(400).json({ status: 'error', message: 'Choose a valid document type.' });
  }

  let imagekit;
  try {
    imagekit = getImageKitClient();
  } catch (error) {
    if (configurationUnavailable(res, error)) {
      return undefined;
    }
    throw error;
  }

  let uploadResponse;
  try {
    uploadResponse = await imagekit.upload({
      file: req.file.buffer,
      folder: `/warranty-vault/${req.user._id}`,
      fileName: `${Date.now()}_${req.file.originalname}`,
      useUniqueFileName: true,
    });
  } catch (error) {
    return imageKitFailure(res, error, 'uploaded');
  }

  if (!uploadResponse?.url || !uploadResponse?.fileId) {
    if (uploadResponse?.fileId) {
      try {
        await deleteImageKitFileIfPresent(imagekit, uploadResponse.fileId);
      } catch (error) {
        console.error(`ImageKit cleanup after an incomplete upload response failed: ${error.message}`);
      }
    }
    return res.status(502).json({
      status: 'error',
      message: 'Cloud storage did not return the uploaded document details.',
    });
  }

  let document;
  try {
    document = await Document.create({
      userId: req.user._id,
      productId: product._id,
      documentType,
      fileName: req.file.originalname,
      fileUrl: uploadResponse.url,
      fileId: uploadResponse.fileId,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
    });
  } catch (error) {
    try {
      await deleteImageKitFileIfPresent(imagekit, uploadResponse.fileId);
    } catch (cleanupError) {
      console.error(`ImageKit cleanup after a failed document save failed: ${cleanupError.message}`);
    }
    throw error;
  }

  return res.status(201).json({ document: signDocumentUrl(document, imagekit) });
}

export async function getDocumentAccess(req, res) {
  if (!isValidObjectId(req.params.id)) {
    return res.status(404).json({ status: 'error', message: 'Document not found.' });
  }

  const document = await Document.findOne({ _id: req.params.id, userId: req.user._id });
  if (!document) {
    return res.status(404).json({ status: 'error', message: 'Document not found.' });
  }

  let imagekit;
  try {
    imagekit = getImageKitClient();
  } catch (error) {
    if (configurationUnavailable(res, error)) {
      return undefined;
    }
    throw error;
  }

  try {
    return res.status(200).json({ document: signDocumentUrl(document, imagekit) });
  } catch (error) {
    return imageKitFailure(res, error, 'accessed');
  }
}

export async function deleteDocument(req, res) {
  if (!isValidObjectId(req.params.id)) {
    return res.status(404).json({ status: 'error', message: 'Document not found.' });
  }

  const document = await Document.findOne({ _id: req.params.id, userId: req.user._id });
  if (!document) {
    return res.status(404).json({ status: 'error', message: 'Document not found.' });
  }

  if (document.fileId) {
    let imagekit;
    try {
      imagekit = getImageKitClient();
    } catch (error) {
      if (configurationUnavailable(res, error)) {
        return undefined;
      }
      throw error;
    }

    try {
      await deleteImageKitFileIfPresent(imagekit, document.fileId);
    } catch (error) {
      return imageKitFailure(res, error, 'deleted');
    }
  }

  const deletion = await Document.deleteOne({ _id: document._id, userId: req.user._id });
  if (deletion.deletedCount !== 1) {
    return res.status(404).json({ status: 'error', message: 'Document not found.' });
  }

  return res.status(200).json({ message: 'Document deleted successfully' });
}
