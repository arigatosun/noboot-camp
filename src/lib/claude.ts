import Anthropic from '@anthropic-ai/sdk';

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6';

function getClient(): Anthropic | null {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey.startsWith('sk-ant-XXXX')) return null;
  return new Anthropic({ apiKey });
}

async function callClaude(
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 512
): Promise<string | null> {
  const client = getClient();
  if (!client) return null;
  try {
    const res = await Promise.race([
      client.messages.create({
        model: MODEL,
        max_tokens: maxTokens,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error('timeout')), 5000)),
    ]);
    const block = res.content[0];
    return block.type === 'text' ? block.text : null;
  } catch (err) {
    console.warn('[claude] call failed:', (err as Error).message);
    return null;
  }
}

// ========== D.2 Distractors ==========
const DISTRACTOR_SYSTEM = `あなたはポケモンクイズの選択肢生成AIです。
指定されたポケモンと「見た目や鳴き声が似ていて間違えやすい」ポケモンを N-1 体、カタカナ名のみで挙げてください。
出力はJSON配列のみ。説明や前置きは不要。`;

const distractorUser = (nameJa: string, count: number) => `
正解ポケモン: ${nameJa}
欲しいダミーの数: ${count - 1}
同じタイプや同系統・似たシルエットのポケモンを優先してください。
出力例: ["ライチュウ","ピチュー","プラスル"]
`;

export async function generateDistractors(
  nameJa: string,
  count: number
): Promise<string[] | null> {
  const text = await callClaude(DISTRACTOR_SYSTEM, distractorUser(nameJa, count), 256);
  if (!text) return null;
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) return null;
  try {
    const arr = JSON.parse(match[0]);
    if (Array.isArray(arr) && arr.every((s) => typeof s === 'string')) {
      return arr.slice(0, count - 1);
    }
  } catch {
    return null;
  }
  return null;
}

// ========== D.3 Explanation ==========
const EXPLANATION_SYSTEM = `あなたはポケモン博士のナレーターです。
指定されたポケモンについて、60文字以内の親しみやすいトリビアを1つだけ話してください。
子ども向けモードではひらがな多めに、大人向けモードでは落ち着いた語り口で。
敬体（です・ます）で統一。絵文字不要。`;

const explanationUser = (nameJa: string, audience: 'kids' | 'adult') => `
ポケモン名: ${nameJa}
対象: ${audience === 'kids' ? '子ども向け（やさしい言葉で）' : '大人向け'}
トリビアを60文字以内で1つだけ出力。前置きや引用符は不要。
`;

export async function generateExplanation(
  nameJa: string,
  audience: 'kids' | 'adult'
): Promise<string | null> {
  return callClaude(EXPLANATION_SYSTEM, explanationUser(nameJa, audience), 160);
}

// ========== D.4 Soften ==========
const SOFTEN_SYSTEM = `あなたは絵本の編集者です。
ポケモン図鑑の古い表現や難読漢字を、小学校低学年でも読める表現に言い換えてください。
原文の情報量は保ち、長さも原文に近づけてください。出力は言い換え後のテキストのみ。`;

const softenUser = (flavorText: string) => `
原文: ${flavorText}
言い換え後のテキストのみ出力してください。
`;

export async function softenDescription(flavorText: string): Promise<string | null> {
  return callClaude(SOFTEN_SYSTEM, softenUser(flavorText), 512);
}
