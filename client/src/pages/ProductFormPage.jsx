import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, CircleAlert, PackagePlus } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Select,
  Skeleton,
} from '../components/ui/index.js';
import { PRODUCT_CATEGORIES, WARRANTY_DURATION_UNITS } from '../utils/constants.js';
import { formatDisplayDate, previewExpiryDate } from '../utils/warrantyHelpers.js';
import { createProduct, getProductById, updateProduct } from '../services/productService.js';

function ProductFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [loadedProduct, setLoadedProduct] = useState({ id: null, error: '' });
  const loadingProduct = isEditing && loadedProduct.id !== id;
  const loadError = loadedProduct.id === id ? loadedProduct.error : '';
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: '',
      category: 'Electronics',
      brand: '',
      seller: '',
      purchaseDate: '',
      purchasePrice: '',
      invoiceNumber: '',
      serialNumber: '',
      warrantyDuration: '',
      warrantyUnit: 'months',
      description: '',
    },
  });
  const purchaseDate = useWatch({ control, name: 'purchaseDate', defaultValue: '' });
  const warrantyDuration = useWatch({ control, name: 'warrantyDuration', defaultValue: '' });
  const warrantyUnit = useWatch({ control, name: 'warrantyUnit', defaultValue: 'months' });
  const expiryPreview = previewExpiryDate(purchaseDate, warrantyDuration, warrantyUnit);

  useEffect(() => {
    if (!isEditing) {
      return undefined;
    }

    const controller = new AbortController();

    getProductById(id, { signal: controller.signal })
      .then(({ product }) => {
        reset({
          name: product.name || '',
          category: product.category || 'Electronics',
          brand: product.brand || '',
          seller: product.seller || '',
          purchaseDate: new Date(product.purchaseDate).toISOString().slice(0, 10),
          purchasePrice: product.purchasePrice ?? '',
          invoiceNumber: product.invoiceNumber || '',
          serialNumber: product.serialNumber || '',
          warrantyDuration: product.warrantyDuration,
          warrantyUnit: product.warrantyUnit || 'months',
          description: product.description || '',
        });
        setLoadedProduct({ id, error: '' });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setLoadedProduct({
            id,
            error: error.response?.data?.message || 'We could not load this product.',
          });
        }
      });

    return () => controller.abort();
  }, [id, isEditing, reset]);

  async function onSubmit(values) {
    try {
      const result = isEditing
        ? await updateProduct(id, values)
        : await createProduct(values);
      toast.success(isEditing ? 'Product details updated.' : 'Product added to your vault.');
      navigate(`/products/${result.product._id}`, { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'We could not save this product. Please try again.');
    }
  }

  if (loadingProduct) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-7 w-56" />
          <Skeleton className="mt-3 h-4 w-80 max-w-full" />
        </CardHeader>
        <CardContent className="space-y-5">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (loadError) {
    return (
      <EmptyState
        icon={CircleAlert}
        title="Product could not be loaded"
        description={loadError}
        action={
          <Button variant="outline" onClick={() => navigate('/products')}>
            Back to products
          </Button>
        }
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/products"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-300"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to products
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-start gap-3">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
              <PackagePlus aria-hidden="true" className="size-5" />
            </span>
            <div>
              <CardTitle className="text-xl sm:text-2xl">
                {isEditing ? 'Edit product' : 'Add a product'}
              </CardTitle>
              <CardDescription className="mt-1">
                Enter the product and purchase details shown on your records.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <form className="space-y-7" onSubmit={handleSubmit(onSubmit)} noValidate>
            <section aria-labelledby="product-details-heading" className="space-y-4">
              <h2 id="product-details-heading" className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Product details
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Product name *"
                  placeholder="e.g. MacBook Air"
                  error={errors.name?.message}
                  {...register('name', {
                    required: 'Product name is required.',
                    maxLength: { value: 120, message: 'Use 120 characters or fewer.' },
                  })}
                />
                <Select
                  label="Category *"
                  placeholder=""
                  options={PRODUCT_CATEGORIES}
                  error={errors.category?.message}
                  {...register('category', { required: 'Choose a category.' })}
                />
                <Input
                  label="Brand / Manufacturer"
                  placeholder="e.g. Apple"
                  {...register('brand')}
                />
                <Input
                  label="Seller / Store"
                  placeholder="e.g. Croma"
                  {...register('seller')}
                />
              </div>
            </section>

            <section aria-labelledby="purchase-details-heading" className="space-y-4">
              <h2 id="purchase-details-heading" className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Purchase details
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Purchase date *"
                  type="date"
                  error={errors.purchaseDate?.message}
                  {...register('purchaseDate', { required: 'Purchase date is required.' })}
                />
                <Input
                  label="Purchase price (₹)"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0"
                  error={errors.purchasePrice?.message}
                  {...register('purchasePrice', {
                    setValueAs: (value) => (value === '' ? 0 : Number(value)),
                    validate: (value) =>
                      value === undefined ||
                      (Number.isFinite(value) && value >= 0) ||
                      'Enter a valid non-negative price.',
                  })}
                />
                <Input
                  label="Invoice number"
                  placeholder="Optional"
                  {...register('invoiceNumber')}
                />
                <Input
                  label="Serial number"
                  placeholder="Optional"
                  {...register('serialNumber')}
                />
              </div>
            </section>

            <section aria-labelledby="warranty-details-heading" className="space-y-4">
              <h2 id="warranty-details-heading" className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Warranty details
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Warranty duration *"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="e.g. 12"
                  error={errors.warrantyDuration?.message}
                  {...register('warrantyDuration', {
                    setValueAs: (value) => (value === '' ? undefined : Number(value)),
                    validate: (value) =>
                      Number.isSafeInteger(value) && value >= 0
                        ? true
                        : 'Enter a whole number of months or years.',
                  })}
                />
                <Select
                  label="Duration unit *"
                  placeholder=""
                  options={WARRANTY_DURATION_UNITS}
                  error={errors.warrantyUnit?.message}
                  {...register('warrantyUnit', { required: 'Choose a duration unit.' })}
                />
              </div>

              <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/40">
                <div className="flex items-start gap-3">
                  <CalendarDays aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-indigo-600 dark:text-indigo-300" />
                  <div>
                    <p className="text-sm font-semibold text-indigo-950 dark:text-indigo-100">
                      Warranty expiry preview
                    </p>
                    {expiryPreview ? (
                      <p className="mt-1 text-lg font-bold text-indigo-700 dark:text-indigo-300">
                        {formatDisplayDate(expiryPreview)}
                      </p>
                    ) : (
                      <p className="mt-1 text-sm text-indigo-800/80 dark:text-indigo-200/80">
                        Enter the purchase date and warranty duration to preview the expiry date.
                      </p>
                    )}
                    <p className="mt-1 text-xs leading-5 text-indigo-800/70 dark:text-indigo-200/70">
                      The server calculates the saved date and includes the full expiry day.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section aria-labelledby="notes-heading" className="space-y-2">
              <label htmlFor="description" id="notes-heading" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Notes / Description
              </label>
              <textarea
                id="description"
                rows="4"
                placeholder="Optional details that may help you identify or claim this product."
                aria-invalid={Boolean(errors.description)}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-indigo-500 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                {...register('description', {
                  maxLength: { value: 1000, message: 'Use 1000 characters or fewer.' },
                })}
              />
              {errors.description && (
                <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
                  {errors.description.message}
                </p>
              )}
            </section>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => navigate('/products')}>
                Cancel
              </Button>
              <Button type="submit" isLoading={isSubmitting}>
                {isEditing ? 'Save changes' : 'Save product'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default ProductFormPage;
