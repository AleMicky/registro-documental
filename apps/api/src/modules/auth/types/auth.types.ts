import type { Request } from 'express';

export interface AuthenticatedUser {
  sub: string;
  username: string;
  email: string;
  name: string;
  roles: string[];
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}
