import { NextResponse } from 'next/server';
import { generateDistractors } from '@/lib/claude';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const nameJa: string = body.nameJa;
    const count: number = Math.max(2, Math.min(8, body.count ?? 4));
    if (!nameJa || typeof nameJa !== 'string') {
      return NextResponse.json({ error: 'nameJa is required' }, { status: 400 });
    }
    const result = await generateDistractors(nameJa, count);
    if (!result) {
      return NextResponse.json({ distractors: null, source: 'fallback' }, { status: 200 });
    }
    return NextResponse.json({ distractors: result, source: 'claude' });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message, distractors: null, source: 'fallback' },
      { status: 200 }
    );
  }
}
