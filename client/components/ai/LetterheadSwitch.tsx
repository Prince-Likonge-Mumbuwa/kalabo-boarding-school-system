// @/components/ai/LetterheadSwitch.tsx — choosing the top of a document: the
// Ministry of Education's letterhead (coat of arms) or the school's own (its
// crest). Used on the form before generating and above a finished document.
// The rules are in @/lib/letterhead.ts.
import { COAT_OF_ARMS_URL, letterheadFor, type Letterhead, useUsualLetterhead } from '@/lib/letterhead';
import { cn } from '@/lib/utils';
import { SCHOOL_LOGO_URL } from './brand';

export function LetterheadSwitch({ value, onChange, disabled, small }: {
  /** The document's own choice, if it has one. */
  value?: string;
  onChange: (v: Letterhead) => void;
  disabled?: boolean;
  /** One line above a document, rather than two cards on the form. */
  small?: boolean;
}) {
  const shown = letterheadFor(value, true, useUsualLetterhead());
  const options = [
    { v: 'ministry' as const, name: small ? 'Ministry' : 'Ministry of Education', text: 'Coat of arms, Ministry, school name', src: COAT_OF_ARMS_URL },
    { v: 'school' as const, name: small ? 'School' : 'School letterhead', text: 'School crest, name and motto', src: SCHOOL_LOGO_URL },
  ];
  return (
    <div className={small ? 'flex flex-wrap items-center gap-x-3 gap-y-1.5' : ''}>
      {small && <span className="text-[13px] font-medium text-gray-500">Letterhead</span>}
      <div role="radiogroup" aria-label="Letterhead" className={small ? 'flex gap-1 rounded-xl bg-gray-200/60 p-1' : 'grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2'}>
        {options.map((o) => {
          const on = shown === o.v;
          return (
            <button key={o.v} type="button" role="radio" aria-checked={on} disabled={disabled} onClick={() => onChange(o.v)}
              className={cn('flex items-center text-left transition disabled:cursor-not-allowed disabled:opacity-60',
                small ? cn('h-9 touch:h-11 gap-2 rounded-lg px-3 text-[13px] font-semibold', on ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900')
                  : cn('gap-3 rounded-xl border p-3', on ? 'border-blue-600 bg-blue-50/60 ring-1 ring-blue-600' : 'border-gray-200 hover:border-gray-300'))}>
              <img src={o.src} alt="" className={cn('shrink-0 object-contain', small ? 'h-6 w-6' : 'h-10 w-10')} />
              {small ? o.name : <span className="min-w-0"><span className="block text-[13px] font-semibold leading-tight text-gray-900">{o.name}</span><span className="mt-0.5 block text-xs leading-snug text-gray-500">{o.text}</span></span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
