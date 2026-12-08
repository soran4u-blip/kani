import { Router } from 'express';
import { MVP_CHARACTERS } from '@kac/shared';
import { repo } from '../../db/index.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { requireAdmin } from '../../middleware/auth.js';

export const adminRouter = Router();

adminRouter.use(requireAdmin);

adminRouter.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [summary, users, reports, recentEvents] = await Promise.all([
      repo().summary(),
      repo().listUsers(100),
      repo().listReports(100),
      repo().recentEvents(25),
    ]);
    res.json({
      storage: repo().kind,
      summary,
      characters: MVP_CHARACTERS,
      users,
      reports,
      recentEvents,
    });
  }),
);

adminRouter.patch(
  '/reports/:id',
  asyncHandler(async (req, res) => {
    const status = req.body?.status;
    if (status !== 'open' && status !== 'reviewed' && status !== 'resolved') {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }

    const updated = await repo().updateReportStatus(String(req.params.id), status);
    if (!updated) {
      res.status(404).json({ error: 'Report not found' });
      return;
    }
    res.json({ report: updated });
  }),
);
