import { Router } from 'express';
import * as telemetryController from '../controllers/telemetry.controller';

const router = Router();

router.post('/navigate', telemetryController.navigate);

export default router;
