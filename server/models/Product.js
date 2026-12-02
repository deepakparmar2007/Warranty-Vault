import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      enum: [
        'Electronics',
        'Home Appliances',
        'Mobile Phones',
        'Laptops',
        'Furniture',
        'Kitchen Appliances',
        'Vehicles and Accessories',
        'Other',
      ],
      default: 'Electronics',
      required: true,
    },
    brand: { type: String, trim: true, default: '' },
    seller: { type: String, trim: true, default: '' },
    purchaseDate: { type: Date, required: true },
    purchasePrice: { type: Number, min: 0, default: 0 },
    invoiceNumber: { type: String, trim: true, default: '' },
    serialNumber: { type: String, trim: true, default: '' },
    warrantyDuration: { type: Number, required: true, min: 0 },
    warrantyUnit: {
      type: String,
      required: true,
      enum: ['months', 'years'],
      default: 'months',
    },
    expiryDate: { type: Date, required: true, index: true },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    productImageUrl: { type: String, default: '' },
  },
  { timestamps: true },
);

productSchema.index({ userId: 1, expiryDate: 1 });
productSchema.index({
  name: 'text',
  brand: 'text',
  seller: 'text',
  invoiceNumber: 'text',
  serialNumber: 'text',
});

const Product = mongoose.models.Product || mongoose.model('Product', productSchema);

export default Product;
