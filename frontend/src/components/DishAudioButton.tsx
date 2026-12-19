import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Square, Volume2 } from 'lucide-react';
import toast from 'react-hot-toast';
import type { MenuItemDTO } from '../types/models';
import { buildDishSpeechText, getIngredientNames, speakText, stopSpeaking } from '../utils/speech';

interface DishAudioControlsProps {
  item: MenuItemDTO;
  currency?: string;
}

export const DishAudioControls = ({ item, currency = 'INR' }: DishAudioControlsProps) => {
  const [speaking, setSpeaking] = useState(false);
  const [open, setOpen] = useState(false);
  const ingredients = getIngredientNames(item);
  const hasDetails = ingredients.length > 0 || Boolean(item.preparationSteps);

  useEffect(() => {
    return () => {
      if (speaking) stopSpeaking();
    };
  }, [speaking]);

  const toggleAudio = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }

    const ok = speakText(buildDishSpeechText(item, currency), {
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });

    if (!ok) {
      toast.error('Audio reading is not supported in this browser.');
      return;
    }

    setSpeaking(true);
    if (hasDetails) setOpen(true);
  };

  return (
    <div className="mt-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggleAudio}
          aria-label={speaking ? `Stop reading ${item.name}` : `Listen to ${item.name} ingredients and preparation`}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset transition ${
            speaking
              ? 'bg-brand-800 text-white ring-brand-800'
              : 'bg-brand-50 text-brand-800 ring-brand-200 hover:bg-brand-100'
          }`}
        >
          {speaking ? <Square className="h-3 w-3 fill-current" /> : <Volume2 className="h-3.5 w-3.5" />}
          {speaking ? 'Stop' : 'Listen'}
        </button>

        {hasDetails && (
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-medium text-stone-600 transition hover:text-ink"
          >
            {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            Ingredients &amp; Prep
          </button>
        )}
      </div>

      {open && hasDetails && (
        <div className="mt-2.5 space-y-2 rounded-xl border border-stone-200/80 bg-stone-50/70 p-3 text-xs text-stone-700">
          {ingredients.length > 0 && (
            <div>
              <p className="font-semibold text-ink">Ingredients used:</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {ingredients.map((name) => (
                  <span
                    key={name}
                    className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-stone-700 ring-1 ring-inset ring-stone-200"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {item.preparationSteps && (
            <div>
              <p className="font-semibold text-ink">How it&apos;s prepared:</p>
              <p className="mt-0.5 leading-relaxed text-stone-600">{item.preparationSteps}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
