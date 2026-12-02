import { Router } from 'express';
import { uploadDocument, getDocumentAccess, deleteDocument } from '../controllers/documentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { handleDocumentUpload } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(protect);
router.post('/upload/:productId', handleDocumentUpload, uploadDocument);
router.get('/:id', getDocumentAccess);
router.delete('/:id', deleteDocument);

export default router;
