import crypto from 'crypto';

export interface GeneratedBotChallenge {
  challengeId: string;
  promptText: string;
  answer: string;
  svgDataUri: string;
}

export function generateBotArithmeticChallenge(): GeneratedBotChallenge {
  const challengeId = crypto.randomUUID();
  const useSubtraction = Math.random() < 0.35;
  let a = 3 + Math.floor(Math.random() * 11); // 3..13
  let b = 2 + Math.floor(Math.random() * 8); // 2..9

  if (useSubtraction && a <= b) {
    a = b + 2 + Math.floor(Math.random() * 6);
  }

  const operator = useSubtraction ? '-' : '+';
  const result = useSubtraction ? a - b : a + b;
  const promptText = `${a} ${operator} ${b} = ?`;
  const svgDataUri = buildChallengeSvgDataUri(promptText);

  return {
    challengeId,
    promptText,
    answer: String(result),
    svgDataUri,
  };
}

export function buildChallengeSvgDataUri(promptText: string): string {
  const chars = promptText.split('');
  const width = 188;
  const height = 46;

  // Deterministic visual noise lines blended with light jitter
  const line1Y1 = 8 + Math.floor(Math.random() * 14);
  const line1Y2 = 24 + Math.floor(Math.random() * 16);
  const line2Y1 = 26 + Math.floor(Math.random() * 14);
  const line2Y2 = 6 + Math.floor(Math.random() * 14);

  const charElements = chars
    .map((ch, idx) => {
      const x = 18 + idx * 17 + Math.floor(Math.random() * 3 - 1);
      const y = 30 + Math.floor(Math.random() * 5 - 2);
      const rotate = Math.floor(Math.random() * 14 - 7);
      const safe = ch
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return `<text x="${x}" y="${y}" transform="rotate(${rotate} ${x} ${y})" font-family="Georgia,serif" font-size="22" font-weight="700" fill="#111113">${safe}</text>`;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#FAF8F5" stroke="#D6CFC3" stroke-width="1"/>
  <line x1="6" y1="${line1Y1}" x2="${width - 6}" y2="${line1Y2}" stroke="#D4B475" stroke-width="1.2" stroke-opacity="0.55"/>
  <line x1="8" y1="${line2Y1}" x2="${width - 10}" y2="${line2Y2}" stroke="#78716C" stroke-width="1" stroke-opacity="0.35"/>
  ${charElements}
</svg>`;

  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf-8').toString('base64')}`;
}

export function hashChallengeAnswer(answer: string, challengeId: string, secret: string): string {
  const normalized = answer.trim();
  return crypto.createHmac('sha256', secret).update(`${challengeId}:${normalized}`).digest('hex');
}

export function verifyChallengeAnswerHash(
  candidateAnswer: string,
  challengeId: string,
  expectedHash: string,
  secret: string,
): boolean {
  const candidateHash = hashChallengeAnswer(candidateAnswer, challengeId, secret);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
