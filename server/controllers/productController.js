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
import { createProductImageUrlMap } from '../services/productImageService.js';
import { calculateExpiryDate, enrichProductWithWarranty } from '../services/warrantyService.js';

const editableFields = new Set([
  'name',
  'category',
  'brand',
  'seller',
  'purchaseDate',
  'purchasePrice',
  'invoiceNumber',
  'serialNumber',
  'warrantyDuration',
  'warrantyUnit',
  'description',
]);
const requiredFields = ['name', 'category', 'purchaseDate', 'warrantyDuration', 'warrantyUnit'];
const stringFields = ['name', 'brand', 'seller', 'invoiceNumber', 'serialNumber', 'description'];
const productCategories = Product.schema.path('category').enumValues;
const warrantyUnits = Product.schema.path('warrantyUnit').enumValues;
const sortOptions = {
  expiryAsc: { expiryDate: 1, _id: 1 },
  expiryDesc: { expiryDate: -1, _id: -1 },
  newest: { createdAt: -1, _id: -1 },
  priceDesc: { purchasePrice: -1, _id: -1 },
};
const statuses = new Set(['Active', 'Expiring Soon', 'Expired']);
const dayMilliseconds = 24 * 60 * 60 * 1000;
const csvColumns = [
  'Product Name',
  'Category',
  'Brand',
  'Seller',
  'Purchase Date',
  'Purchase Price (INR)',
  'Invoice Number',
  'Serial Number',
  'Warranty Duration',
  'Expiry Date',
  'Status',
  'Days Remaining',
];

function badRequest(res, message) {
  return res.status(400).json({ status: 'error', message });
}

function validateProductInput(input, { requireAll = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { data: null, error: 'A product object is required.' };
  }

  const unsupportedField = Object.keys(input).find((field) => !editableFields.has(field));
  if (unsupportedField) {
    return { data: null, error: `Unsupported product field: ${unsupportedField}.` };
  }

  const data = {};
  for (const field of stringFields) {
    if (!Object.hasOwn(input, field)) {
      continue;
    }

    if (typeof input[field] !== 'string') {
      return { data: null, error: `${field} must be a string.` };
    }
    data[field] = input[field].trim();
  }

  if (Object.hasOwn(data, 'name') && data.name.length === 0) {
    return { data: null, error: 'Product name is required.' };
  }
  if (Object.hasOwn(data, 'name') && data.name.length > 120) {
    return { data: null, error: 'Product name must be 120 characters or fewer.' };
  }
  if (Object.hasOwn(data, 'description') && data.description.length > 1000) {
    return { data: null, error: 'Description must be 1000 characters or fewer.' };
  }

  if (Object.hasOwn(input, 'category')) {
    if (typeof input.category !== 'string' || !productCategories.includes(input.category)) {
      return { data: null, error: 'Choose a valid product category.' };
    }
    data.category = input.category;
  }

  if (Object.hasOwn(input, 'purchaseDate')) {
    data.purchaseDate = input.purchaseDate;
  }

  for (const field of ['purchasePrice', 'warrantyDuration']) {
    if (!Object.hasOwn(input, field)) {
      continue;
    }

    if (typeof input[field] !== 'number' && typeof input[field] !== 'string') {
      return { data: null, error: `${field} must be a valid number.` };
    }

    const rawValue = typeof input[field] === 'string' ? input[field].trim() : input[field];
    if (rawValue === '') {
      if (field === 'purchasePrice') {
        data.purchasePrice = 0;
        continue;
      }
      return { data: null, error: `${field} must be a valid number.` };
    }

    const value = Number(rawValue);
    if (!Number.isFinite(value) || value < 0) {
      return { data: null, error: `${field} must be a non-negative number.` };
    }
    if (field === 'warrantyDuration' && !Number.isSafeInteger(value)) {
      return { data: null, error: 'Warranty duration must be a non-negative integer.' };
    }
    data[field] = value;
  }

  if (Object.hasOwn(input, 'warrantyUnit')) {
    if (typeof input.warrantyUnit !== 'string' || !warrantyUnits.includes(input.warrantyUnit)) {
      return { data: null, error: 'Warranty unit must be months or years.' };
    }
    data.warrantyUnit = input.warrantyUnit;
  }

  if (requireAll) {
    const missingField = requiredFields.find(
      (field) =>
        !Object.hasOwn(input, field) ||
        input[field] === null ||
        input[field] === undefined ||
        (typeof input[field] === 'string' && input[field].trim() === ''),
    );
    if (missingField) {
      return { data: null, error: `${missingField} is required.` };
    }
  } else if (Object.keys(input).length === 0) {
    return { data: null, error: 'At least one product field must be provided.' };
  }

  return { data, error: null };
}

function parsePageNumber(value, defaultValue, field, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined) {
    return { value: defaultValue, error: null };
  }

  if (typeof value !== 'string' && typeof value !== 'number') {
    return { value: null, error: `${field} must be a single integer value.` };
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    return { value: null, error: `${field} must be an integer between 1 and ${maximum}.` };
  }

  return { value: parsed, error: null };
}

function utcDayStart(date) {
  const start = new Date(0);
  start.setUTCFullYear(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  start.setUTCHours(0, 0, 0, 0);
  return start;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function ownsProduct(req, res) {
  if (!/^[\da-f]{24}$/i.test(req.params.id)) {
    badRequest(res, 'A valid product ID is required.');
    return false;
  }
  return true;
}

function warrantyThreshold(user) {
  return user.expiringSoonThresholdDays || 30;
}

function escapeCsvField(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (typeof value === 'string' && /^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function csvDate(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : '';
}

async function getProductImageUrls(products, userId) {
  if (products.length === 0) {
    return new Map();
  }

  const photoDocuments = await Document.find({
    userId,
    productId: { $in: products.map((product) => product._id) },
    documentType: 'Product Photo',
  })
    .sort({ createdAt: 1, _id: 1 })
    .select('productId fileUrl');
  if (photoDocuments.length === 0) {
    return new Map();
  }

  return createProductImageUrlMap(photoDocuments, getImageKitClient());
}

function productImageError(res, error) {
  if (error instanceof ImageKitConfigurationError) {
    return res.status(503).json({ status: 'error', message: error.message });
  }

  console.error(`ImageKit product photo URL generation failed: ${error.message}`);
  return res.status(502).json({
    status: 'error',
    message: 'Product photos could not be loaded. Please try again.',
  });
}

export async function createProduct(req, res) {
  const { data, error } = validateProductInput(req.body, { requireAll: true });
  if (error) {
    return badRequest(res, error);
  }

  let expiryDate;
  try {
    expiryDate = calculateExpiryDate(data.purchaseDate, data.warrantyDuration, data.warrantyUnit);
  } catch (validationError) {
    return badRequest(res, validationError.message);
  }

  data.purchaseDate = new Date(data.purchaseDate);
  const product = await Product.create({
    ...data,
    userId: req.user._id,
    expiryDate,
  });

  return res.status(201).json({
    product: enrichProductWithWarranty(product, warrantyThreshold(req.user)),
  });
}

export async function getProducts(req, res) {
  const referenceDate = new Date();
  const search = req.query.search;
  const category = req.query.category;
  const status = req.query.status;
  const sortKey = req.query.sort || 'expiryAsc';

  if (search !== undefined && (typeof search !== 'string' || search.length > 100)) {
    return badRequest(res, 'Search must be 100 characters or fewer.');
  }
  if (category !== undefined && typeof category !== 'string') {
    return badRequest(res, 'Category must be a single value.');
  }
  if (category !== undefined && category !== 'All' && !productCategories.includes(category)) {
    return badRequest(res, 'Choose a valid product category.');
  }
  if (status !== undefined && (typeof status !== 'string' || (status !== 'All' && !statuses.has(status)))) {
    return badRequest(res, 'Choose a valid warranty status.');
  }
  if (typeof sortKey !== 'string' || !Object.hasOwn(sortOptions, sortKey)) {
    return badRequest(res, 'Choose a valid sort order.');
  }

  const { value: page, error: pageError } = parsePageNumber(req.query.page, 1, 'page');
  if (pageError) {
    return badRequest(res, pageError);
  }
  const { value: limit, error: limitError } = parsePageNumber(req.query.limit, 12, 'limit', 100);
  if (limitError) {
    return badRequest(res, limitError);
  }
  if (!Number.isSafeInteger((page - 1) * limit)) {
    return badRequest(res, 'The requested page is too large.');
  }

  const filter = { userId: req.user._id };
  if (search?.trim()) {
    const expression = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = ['name', 'brand', 'seller', 'invoiceNumber', 'serialNumber'].map((field) => ({
      [field]: expression,
    }));
  }
  if (category && category !== 'All') {
    filter.category = category;
  }

  if (status && status !== 'All') {
    const today = utcDayStart(referenceDate);
    const thresholdDays = warrantyThreshold(req.user);
    const expiringCutoff = new Date(today.getTime() + (thresholdDays + 1) * dayMilliseconds);

    if (status === 'Expired') {
      filter.expiryDate = { $lt: today };
    } else if (status === 'Expiring Soon') {
      filter.expiryDate = { $gte: today, $lt: expiringCutoff };
    } else {
      filter.expiryDate = { $gte: expiringCutoff };
    }
  }

  const [total, products] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter)
      .sort(sortOptions[sortKey])
      .skip((page - 1) * limit)
      .limit(limit),
  ]);
  const thresholdDays = warrantyThreshold(req.user);
  let imageUrls;
  try {
    imageUrls = await getProductImageUrls(products, req.user._id);
  } catch (error) {
    return productImageError(res, error);
  }

  return res.status(200).json({
    products: products.map((product) => ({
      ...enrichProductWithWarranty(product, thresholdDays, referenceDate),
      productImageUrl: imageUrls.get(product._id.toString())?.url || '',
      productImageDocumentId: imageUrls.get(product._id.toString())?.documentId || '',
    })),
    pagination: {
      total,
      page,
      pages: Math.ceil(total / limit),
      limit,
    },
  });
}

export async function exportProductsCsv(req, res) {
  const referenceDate = new Date();
  const products = await Product.find({ userId: req.user._id }).sort({ createdAt: 1, _id: 1 });
  const rows = products.map((product) => {
    const enrichedProduct = enrichProductWithWarranty(
      product,
      warrantyThreshold(req.user),
      referenceDate,
    );
    return [
      enrichedProduct.name,
      enrichedProduct.category,
      enrichedProduct.brand,
      enrichedProduct.seller,
      csvDate(enrichedProduct.purchaseDate),
      enrichedProduct.purchasePrice,
      enrichedProduct.invoiceNumber,
      enrichedProduct.serialNumber,
      `${enrichedProduct.warrantyDuration} ${enrichedProduct.warrantyUnit}`,
      csvDate(enrichedProduct.expiryDate),
      enrichedProduct.warrantyStatus.status,
      enrichedProduct.warrantyStatus.daysRemaining,
    ];
  });
  const csv = [
    csvColumns.map(escapeCsvField).join(','),
    ...rows.map((row) => row.map(escapeCsvField).join(',')),
  ].join('\r\n');

  return res
    .status(200)
    .set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="warranty-vault-export.csv"',
    })
    .send(csv);
}

export async function getDashboardStats(req, res) {
  const referenceDate = new Date();
  const thresholdDays = warrantyThreshold(req.user);
  const [products, totalDocuments, recentDocuments] = await Promise.all([
    Product.find({ userId: req.user._id }),
    Document.countDocuments({ userId: req.user._id }),
    Document.find({ userId: req.user._id })
      .select('fileName documentType fileSize mimeType createdAt productId')
      .sort({ createdAt: -1 })
      .limit(5)
      .populate({
        path: 'productId',
        match: { userId: req.user._id },
        select: 'name brand',
      }),
  ]);
  const enrichedProducts = products.map((product) =>
    enrichProductWithWarranty(product, thresholdDays, referenceDate),
  );
  const totalProducts = enrichedProducts.length;
  const categoryTotals = new Map();
  let activeCount = 0;
  let expiringSoonCount = 0;
  let expiredCount = 0;
  let totalAssetValue = 0;
  let protectedAssetValue = 0;

  for (const product of enrichedProducts) {
    const rawPrice = Number(product.purchasePrice);
    const purchasePrice = Number.isFinite(rawPrice) ? rawPrice : 0;
    const status = product.warrantyStatus.status;

    totalAssetValue += purchasePrice;
    if (status === 'Active') {
      activeCount += 1;
      protectedAssetValue += purchasePrice;
    } else if (status === 'Expiring Soon') {
      expiringSoonCount += 1;
      protectedAssetValue += purchasePrice;
    } else if (status === 'Expired') {
      expiredCount += 1;
    }

    const category = categoryTotals.get(product.category) || { category: product.category, count: 0, totalValue: 0 };
    category.count += 1;
    category.totalValue += purchasePrice;
    categoryTotals.set(product.category, category);
  }

  const roundCurrency = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100;
  const categoryStats = [...categoryTotals.values()]
    .map((category) => ({ ...category, totalValue: roundCurrency(category.totalValue) }))
    .sort((left, right) => right.count - left.count || left.category.localeCompare(right.category));
  const recentlyAdded = [...enrichedProducts]
    .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt))
    .slice(0, 5);
  let recentImageUrls;
  try {
    recentImageUrls = await getProductImageUrls(recentlyAdded, req.user._id);
  } catch (error) {
    return productImageError(res, error);
  }
  const recentlyAddedWithImages = recentlyAdded.map((product) => ({
    ...product,
    productImageUrl: recentImageUrls.get(product._id.toString())?.url || '',
    productImageDocumentId: recentImageUrls.get(product._id.toString())?.documentId || '',
  }));
  const upcomingExpiries = enrichedProducts
    .filter((product) => product.warrantyStatus.daysRemaining >= 0)
    .sort((left, right) => left.warrantyStatus.daysRemaining - right.warrantyStatus.daysRemaining)
    .slice(0, 5);

  return res.status(200).json({
    totalProducts,
    activeCount,
    expiringSoonCount,
    expiredCount,
    totalAssetValue: roundCurrency(totalAssetValue),
    protectedAssetValue: roundCurrency(protectedAssetValue),
    totalDocuments,
    categoryStats,
    upcomingExpiries,
    recentlyAdded: recentlyAddedWithImages,
    recentDocuments,
  });
}

export async function getProductById(req, res) {
  if (!ownsProduct(req, res)) {
    return undefined;
  }

  const product = await Product.findOne({ _id: req.params.id, userId: req.user._id });
  if (!product) {
    return res.status(404).json({ status: 'error', message: 'Product not found.' });
  }

  const documents = await Document.find({
    productId: product._id,
    userId: req.user._id,
  }).sort({ createdAt: -1, _id: -1 });
  let accessibleDocuments = documents;
  if (documents.length > 0) {
    let imagekit;
    try {
      imagekit = getImageKitClient();
    } catch (error) {
      if (error instanceof ImageKitConfigurationError) {
        return res.status(503).json({ status: 'error', message: error.message });
      }
      throw error;
    }

    try {
      accessibleDocuments = documents.map((document) => ({
        ...document.toObject(),
        fileUrl: createSignedImageKitUrl(imagekit, document.fileUrl),
      }));
    } catch (error) {
      console.error(`ImageKit document access URL generation failed: ${error.message}`);
      return res.status(502).json({
        status: 'error',
        message: 'Document access links could not be generated. Please try again.',
      });
    }
  }

  const firstProductPhoto = [...accessibleDocuments]
    .reverse()
    .find((document) => document.documentType === 'Product Photo');

  return res.status(200).json({
    product: {
      ...enrichProductWithWarranty(product, warrantyThreshold(req.user)),
      productImageUrl: firstProductPhoto?.fileUrl || '',
      productImageDocumentId: firstProductPhoto?._id?.toString() || '',
    },
    documents: accessibleDocuments,
  });
}

export async function updateProduct(req, res) {
  if (!ownsProduct(req, res)) {
    return undefined;
  }

  const { data, error } = validateProductInput(req.body);
  if (error) {
    return badRequest(res, error);
  }

  const product = await Product.findOne({ _id: req.params.id, userId: req.user._id });
  if (!product) {
    return res.status(404).json({ status: 'error', message: 'Product not found.' });
  }

  const updatesWarranty = ['purchaseDate', 'warrantyDuration', 'warrantyUnit'].some((field) =>
    Object.hasOwn(data, field),
  );
  if (updatesWarranty) {
    const purchaseDate = data.purchaseDate ?? product.purchaseDate;
    const warrantyDuration = data.warrantyDuration ?? product.warrantyDuration;
    const warrantyUnit = data.warrantyUnit ?? product.warrantyUnit;

    try {
      data.expiryDate = calculateExpiryDate(purchaseDate, warrantyDuration, warrantyUnit);
    } catch (validationError) {
      return badRequest(res, validationError.message);
    }
    if (Object.hasOwn(data, 'purchaseDate')) {
      data.purchaseDate = new Date(data.purchaseDate);
    }
  }

  const updatedProduct = await Product.findOneAndUpdate(
    { _id: product._id, userId: req.user._id, __v: product.__v },
    { $set: data, $inc: { __v: 1 } },
    { new: true, runValidators: true },
  );
  if (!updatedProduct) {
    return res.status(409).json({
      status: 'error',
      message: 'This product changed while you were editing it. Reload and try again.',
    });
  }

  return res.status(200).json({
    product: enrichProductWithWarranty(updatedProduct, warrantyThreshold(req.user)),
  });
}

export async function deleteProduct(req, res) {
  if (!ownsProduct(req, res)) {
    return undefined;
  }

  const product = await Product.findOne({ _id: req.params.id, userId: req.user._id });
  if (!product) {
    return res.status(404).json({ status: 'error', message: 'Product not found.' });
  }

  const documents = await Document.find({
    productId: product._id,
    userId: req.user._id,
  }).select('fileId');

  const fileIds = [...new Set(documents.map((document) => document.fileId).filter(Boolean))];
  if (fileIds.length > 0) {
    let imagekit;
    try {
      imagekit = getImageKitClient();
    } catch (error) {
      if (error instanceof ImageKitConfigurationError) {
        return res.status(503).json({ status: 'error', message: error.message });
      }
      throw error;
    }

    for (const fileId of fileIds) {
      try {
        await deleteImageKitFileIfPresent(imagekit, fileId);
      } catch (error) {
        console.error(`ImageKit file deletion failed for an attached document: ${error.message}`);
        return res.status(502).json({
          status: 'error',
          message: 'Attached cloud documents could not be deleted. Please try again.',
        });
      }
    }
  }

  await Document.deleteMany({ productId: product._id, userId: req.user._id });
  const deletion = await Product.deleteOne({ _id: product._id, userId: req.user._id });
  if (deletion.deletedCount !== 1) {
    return res.status(404).json({ status: 'error', message: 'Product not found.' });
  }

  return res.status(200).json({ message: 'Product deleted successfully' });
}
