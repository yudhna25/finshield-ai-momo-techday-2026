import sharp from 'sharp';
import { randomInt } from 'node:crypto';
import { callDeepSeekJson, modelName } from '../../src/lib/ai/deepseek-client';

async function main() {
  if (!process.env.DEEPSEEK_API_KEY) throw new Error('Missing DEEPSEEK_API_KEY');
  const colors = ['red', 'green', 'blue'] as const;
  const color = colors[randomInt(colors.length)];
  const png = await sharp({ create: { width: 96, height: 96, channels: 3, background: color } }).png().toBuffer();
  const response = await callDeepSeekJson<{ color: string }>({
    systemPrompt: 'Identify the dominant color of the supplied image. Return JSON with color equal to red, green or blue.',
    userPrompt: 'Read the image.', imageBase64: 'data:image/png;base64,' + png.toString('base64'), maxTokens: 200,
  });
  if (response.data?.color !== color) throw new Error('Vision JSON did not match the image');
  console.log(modelName(), 'Vision JSON OK', response.usage, response.estimatedCostVnd, 'VND estimated');
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
