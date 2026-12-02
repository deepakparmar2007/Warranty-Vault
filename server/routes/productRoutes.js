import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  createProduct,
  deleteProduct,
  getDashboardStats,
  getProductById,
  getProducts,
  exportProductsCsv,
  updateProduct,
} from '../controllers/productController.js';

const router = Router();

router.use(protect);
router.get('/', getProducts);
router.post('/', createProduct);
router.get('/export/csv', exportProductsCsv);
router.get('/stats', getDashboardStats);
router.get('/:id', getProductById);
router.put('/:id', updateProduct);
router.delete('/:id', deleteProduct);

export default router;
