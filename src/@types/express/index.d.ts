import { REQUEST_TOKEN_PAYLOAD_KEY } from '../../auth/auth.constants.js';
import { JwtPayload } from 'jsonwebtoken';

declare module 'express' {
  interface Request {
    [REQUEST_TOKEN_PAYLOAD_KEY]?: JwtPayload;
  }
}
