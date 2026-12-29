// @/components/ai/PaperTabs.tsx — the switch between a test's two documents:
// the question paper and its marking key (or a CBC task's rubric). Each is
// shown, printed and downloaded on its own (see paperParts.ts).
import { FileText, KeyRound } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { PaperPart } from './paperParts';

export function PaperTabs({ value, onChange, keyLabel, keyReady, writing }: {
  value: PaperPart;
  onChange: (part: PaperPart) => void;
  keyLabel: string;
  /** False until the key has started arriving. */
  keyReady: boolean;
  /** Which part is being written now, if any (a small pulsing dot). */
  writing?: PaperPart | null;
}) {
  const tab = (part: PaperPart, label: string, Icon: typeof FileText, enabled: boolean) => (
    <button type="button" role="tab" aria-selected={value === part} disabled={!enabled} onClick={() => onChange(part)}
      className={cn('relative flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400',
        value === part ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-200' : 'text-gray-600 hover:text-gray-900',
        !enabled && 'cursor-not-allowed opacity-50 hover:text-gray-600')}>
      <Icon size={16} className="shrink-0" />
      <span className="truncate">{label}</span>
      {writing === part && <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-blue-500" aria-label="being written" />}
    </button>
  );
  return (
    <div role="tablist" aria-label="Question paper or marking key" className="flex w-full gap-1 rounded-xl bg-gray-100 p-1">
      {tab('paper', 'Question paper', FileText, true)}
      {tab('key', keyLabel, KeyRound, keyReady)}
    </div>
  );
}
