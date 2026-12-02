import { Router } from 'express';

import auth from '../../infrastructure/middleware/auth';
import * as profileController from '../controllers/InspectaProfileController';

const router = Router();

router.get('/perfil', auth, profileController.getProfile);
router.put('/perfil', auth, profileController.updateProfile);

export default router;
