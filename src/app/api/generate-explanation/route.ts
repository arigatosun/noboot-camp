import { NextResponse } from 'next/server';
import { generateExplanation } from '@/lib/claude';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const nameJa: string = body.nameJa;
    const audience: 'kids' | 'adult' = body.audience === 'adult' ? 'adult' : 'kids';
    if (!nameJa) {
      return NextResponse.json({ error: 'nameJa is required' }, { status: 400 });
    }
    const text = await generateExplanation(nameJa, audience);
    return NextResponse.json({
      explanation: text,
      source: text ? 'claude' : 'fallback',
    });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message, explanation: null, source: 'fallback' },
      { status: 200 }
    );
  }
}
