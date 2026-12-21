import { NextResponse, type NextRequest } from 'next/server';
import { signInAction } from '@/lib/actions/auth';
import type { SignInInput } from '@/lib/validators/auth';

export async function POST(request: NextRequest) {
  let body: Partial<SignInInput>;
  try {
    body = (await request.json()) as Partial<SignInInput>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid sign-in request.' },
      { status: 400 },
    );
  }

  const result = await signInAction({
    email: typeof body.email === 'string' ? body.email : '',
    password: typeof body.password === 'string' ? body.password : '',
    next: typeof body.next === 'string' ? body.next : undefined,
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
