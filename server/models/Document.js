import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    documentType: {
      type: String,
      enum: ['Receipt', 'Invoice', 'Warranty Card', 'Product Photo', 'Other'],
      default: 'Receipt',
    },
    fileName: { type: String, required: true },
    fileUrl: { type: String, required: true },
    fileId: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
  },
  { timestamps: true },
);

const Document = mongoose.models.Document || mongoose.model('Document', documentSchema);

export default Document;
