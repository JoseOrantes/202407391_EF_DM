import { Router, json } from 'express';

import auth from '../../infrastructure/middleware/auth';
import * as profileController from '../controllers/InspectaProfileController';
import * as inspectionController from '../controllers/InspectionController';

const router = Router();

router.get('/perfil', auth, profileController.getProfile);
router.put('/perfil', auth, json(), profileController.updateProfile);
router.get('/tipos-inspeccion', auth, inspectionController.listTypes);
router.get('/inspecciones', auth, inspectionController.listInspections);
router.post('/inspecciones', auth, json({ limit: '21mb' }), inspectionController.createInspection);
router.get('/inspecciones/:id', auth, inspectionController.getInspection);
router.delete('/inspecciones/:id', auth, inspectionController.deleteInspection);
router.get('/fotos/:id', auth, inspectionController.getPhoto);

export default router;
