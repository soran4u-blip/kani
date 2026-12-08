import { Router } from 'express';
import { COMPANION } from '@kac/shared';

export const charactersRouter = Router();

charactersRouter.get('/', (_req, res) => {
  res.json({ character: COMPANION });
});

charactersRouter.get('/:id', (_req, res) => {
  res.json({ character: COMPANION });
});
