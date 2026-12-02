import { handleGoogleAuthHttp } from '../../lib/googleVerify.mjs';

export default async function handler(req, res) {
  await handleGoogleAuthHttp(req, res);
}
