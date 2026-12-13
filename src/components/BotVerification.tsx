import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';

interface BotVerificationProps {
  enabled?: boolean;
  value: string;
  onVerify: (token: string) => void;
  resetSignal?: number;
  idPrefix?: string;
}

export const BotVerification: React.FC<BotVerificationProps> = ({
  enabled = true,
  value,
  onVerify,
  resetSignal = 0,
  idPrefix = 'kbi-bot',
}) => {
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [challengeToken, setChallengeToken] = useState('');
  const [svgDataUri, setSvgDataUri] = useState('');
  const [answer, setAnswer] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (resetSignal > 0) {
      setExpanded(false);
      setChallengeToken('');
      setSvgDataUri('');
      setAnswer('');
      setError('');
    }
  }, [resetSignal]);

  if (!enabled) return null;

  const loadChallenge = async () => {
    setLoading(true);
    setError('');
    setAnswer('');
    try {
      const res = await fetch('/api/security/challenge');
      const data = (await res.json()) as {
        challengeToken?: string;
        svgDataUri?: string;
        error?: string;
      };
      if (!res.ok || !data.challengeToken || !data.svgDataUri) {
        setError(data.error || 'Could not load security check. Please retry.');
        return;
      }
      setChallengeToken(data.challengeToken);
      setSvgDataUri(data.svgDataUri);
      setExpanded(true);
    } catch {
      setError('Unable to reach verification service.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!answer.trim()) {
      setError('Please enter the result shown in the image.');
      return;
    }
    setVerifying(true);
    setError('');
    try {
      const res = await fetch('/api/security/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeToken,
          answer: answer.trim(),
          honeypot,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        humanToken?: string;
        error?: string;
      };
      if (!res.ok || !data.humanToken) {
        setError(data.error || 'Verification failed. Try the new question.');
        onVerify('');
        await loadChallenge();
        return;
      }
      onVerify(data.humanToken);
      setExpanded(false);
    } catch {
      setError('Verification failed. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  if (value) {
    return (
      <div
        data-testid={`${idPrefix}-verified`}
        className="flex items-center justify-between gap-3 border border-[#166534]/35 bg-[#166534]/10 px-3.5 py-2.5 text-xs text-[#166534]"
      >
        <div className="flex items-center gap-2 font-semibold">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Verified — You are not a bot</span>
        </div>
        <button
          type="button"
          onClick={() => {
            onVerify('');
            void loadChallenge();
          }}
          className="text-[11px] font-medium text-[#166534] underline underline-offset-4 hover:opacity-80"
        >
          Reset
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid={`${idPrefix}-widget`}
      className="border border-[#D6CFC3] bg-[#FAF8F5] p-3.5"
    >
      {/* Hidden anti-spam honeypot field */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor={`${idPrefix}-hp`}>Leave blank</label>
        <input
          id={`${idPrefix}-hp`}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {!expanded ? (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => void loadChallenge()}
            disabled={loading}
            aria-label="Verify you are not a bot"
            className="flex flex-1 items-center gap-3 text-left"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center border border-[#111113] bg-white" />
            <span className="text-xs font-semibold text-[#111113]">
              {loading ? 'Loading security check...' : "Verify you're not a bot"}
            </span>
          </button>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider text-[#78716C] uppercase">
            <ShieldCheck className="h-3.5 w-3.5 text-[#D4B475]" />
            Security Check
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#111113]">
              Verify you&apos;re not a bot
            </span>
            <button
              type="button"
              onClick={() => void loadChallenge()}
              disabled={loading}
              aria-label="Refresh security challenge"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#57534E] hover:text-[#111113]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>New question</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {svgDataUri && (
              <img
                src={svgDataUri}
                alt="Security verification arithmetic question"
                className="h-[46px] w-[188px] shrink-0 border border-[#D6CFC3] bg-white"
              />
            )}

            <div className="flex min-w-[160px] flex-1 items-center gap-2">
              <label htmlFor={`${idPrefix}-answer`} className="sr-only">
                Security check answer
              </label>
              <input
                id={`${idPrefix}-answer`}
                type="text"
                inputMode="numeric"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleSubmitAnswer();
                  }
                }}
                placeholder="Answer"
                className="min-h-[42px] w-24 flex-1 border border-[#D6CFC3] bg-white px-3 text-sm text-[#111113] focus:border-[#111113] focus:outline-none"
              />
              <button
                type="button"
                disabled={verifying}
                onClick={() => void handleSubmitAnswer()}
                className="min-h-[42px] bg-[#111113] px-4 text-xs font-semibold tracking-wider text-white uppercase hover:bg-[#292524] disabled:opacity-50"
              >
                {verifying ? 'Checking...' : 'Verify'}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#9E2A2B]">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
