// superadmin/feedback.tsx: how the console answers you.
//
//   await ask({ title, text, yes })   a small window that asks before something
//                                     that cannot easily be undone; true = go on
//   say('Access granted')             a short message in the corner that says it worked
//
// Both can be called from any file in this folder. <Feedback /> draws them and
// is placed once, in ConsoleShell.tsx.
import { useEffect, useRef, useState } from 'react';
import { IconCircleCheck, IconX } from '@tabler/icons-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Btn } from './kit';

interface Question { title: string; text: string; yes: string; danger?: boolean }
type Asked = Question & { answer: (go: boolean) => void };

let showQuestion: ((q: Asked) => void) | null = null;
let showMessage: ((text: string) => void) | null = null;

export function ask(q: Question): Promise<boolean> {
  return new Promise((answer) => { if (showQuestion) showQuestion({ ...q, answer }); else answer(false); });
}
export function say(text: string) { showMessage?.(text); }

export function Feedback() {
  const [question, setQuestion] = useState<Asked | null>(null);
  const [message, setMessage] = useState('');
  // Kept while the window fades out, so its words do not vanish first.
  const last = useRef<Asked | null>(null);
  if (question) last.current = question;
  const q = question ?? last.current;

  useEffect(() => {
    let timer = 0;
    showQuestion = setQuestion;
    showMessage = (text) => { setMessage(text); window.clearTimeout(timer); timer = window.setTimeout(() => setMessage(''), 4000); };
    return () => { showQuestion = null; showMessage = null; window.clearTimeout(timer); };
  }, []);
  const close = (go: boolean) => { question?.answer(go); setQuestion(null); };

  return (
    <>
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 top-[72px] z-[60] flex justify-center lg:inset-x-auto lg:right-8 lg:top-20">
        {message && (
          <div className="page-enter pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-xl bg-slate-900 py-2 pl-4 pr-2 text-sm font-medium text-white shadow-xl">
            <IconCircleCheck size={19} className="shrink-0 text-emerald-400" /><span className="min-w-0">{message}</span>
            <button type="button" aria-label="Close" onClick={() => setMessage('')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"><IconX size={15} /></button>
          </div>
        )}
      </div>
      <Dialog open={!!question} onOpenChange={(open) => { if (!open) close(false); }}>
        <DialogContent className="max-w-[calc(100vw-2rem)] rounded-2xl sm:max-w-md">
          <DialogTitle className="pr-6 text-lg font-bold text-slate-900">{q?.title}</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-slate-600">{q?.text}</DialogDescription>
          <div className="mt-1 flex justify-end gap-2">
            <Btn onClick={() => close(false)}>Cancel</Btn>
            <Btn tone={q?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{q?.yes}</Btn>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
