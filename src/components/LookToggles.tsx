import { Moon, Snowflake, Sun } from 'lucide-react';
import { isWinter, setDark, setSnow, useDark, useSnow } from '@/lib/theme';

const btn = 'relative grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:text-gold-600 focus-visible:text-gold-600';

/** Moon / sun switches between the day shop and the night shop. In the cold months a snowflake button adds falling snow. */
export function LookToggles({ className = '' }: { className?: string }) {
  const dark = useDark();
  const snow = useSnow();
  return (
    <div className={`flex items-center ${className}`}>
      {isWinter() && (
        <button type="button" onClick={() => setSnow(!snow)} aria-pressed={snow} aria-label={snow ? 'Turn snow off' : 'Turn snow on'} title={snow ? 'Snow: on' : 'Snow'} className={btn}>
          <Snowflake className={`h-[21px] w-[21px] ${snow ? 'text-gold-600' : ''}`} />
          {snow && <span className="absolute bottom-2 h-1 w-1 rounded-full bg-gold-500" aria-hidden />}
        </button>
      )}
      <button type="button" onClick={() => setDark(!dark)} aria-pressed={dark} aria-label={dark ? 'Switch to day mode' : 'Switch to night mode'} title={dark ? 'Day mode' : 'Night mode'} className={btn}>
        {dark ? <Sun className="h-[21px] w-[21px]" /> : <Moon className="h-[21px] w-[21px]" />}
      </button>
    </div>
  );
}
