import type { Request, Response } from 'express';
import { ok } from '../../utils/response';
import type { LoginInput } from './auth.schemas';
import * as authService from './auth.service';

export async function login(req: Request, res: Response) {
  ok(res, await authService.login(req.body as LoginInput));
}

export async function me(req: Request, res: Response) {
  ok(res, await authService.getCurrentUser(req.user!.id));
}
