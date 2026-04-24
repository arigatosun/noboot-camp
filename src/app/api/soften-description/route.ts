import { NextResponse } from 'next/server';
import { softenDescription } from '@/lib/claude';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const flavorText: string = body.flavorText;
    if (!flavorText) {
      return NextResponse.json({ error: 'flavorText is required' }, { status: 400 });
    }
    const text = await softenDescription(flavorText);
    return NextResponse.json({
      text: text ?? flavorText,
      source: text ? 'claude' : 'fallback',
    });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message, text: null, source: 'fallback' },
      { status: 200 }
    );
  }
}
