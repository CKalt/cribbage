import { CognitoJwtVerifier } from 'aws-jwt-verify';

let verifier;
export const denied = (status = 401) => Response.json(
  { success: false, error: status === 401 ? 'Sign in required' : 'Forbidden' },
  { status, headers: { 'Cache-Control': 'no-store' } }
);

// Older tabs use the session cookie. New requests bind to the account that
// opened the game, regardless of changes to the cookie in another tab.
export async function verifiedAccount(request) {
  const authorization = request.headers.get('authorization');
  const token = authorization === null ? request.cookies.get('token')?.value :
    /^Bearer (\S+)$/.exec(authorization)?.[1];
  if (!token) return null;
  try {
    verifier ??= CognitoJwtVerifier.create({
      userPoolId: process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID,
      clientId: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID,
      tokenUse: 'id',
    });
    const claims = await verifier.verify(token);
    if (!claims.exp || !/^[a-zA-Z0-9-]+$/.test(claims.sub || '')) return null;
    const email = claims.email_verified === true ? claims.email : null;
    return { userId: claims.sub, email, admin: email === 'chris@chrisk.com' };
  } catch {
    return null;
  }
}

export async function requireAdmin(request) {
  const account = await verifiedAccount(request);
  return account?.admin ? null : denied(account ? 403 : 401);
}
