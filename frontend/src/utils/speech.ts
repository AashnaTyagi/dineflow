import type { MenuItemDTO } from '../types/models';

export const getIngredientNames = (item: MenuItemDTO): string[] =>
  (item.recipe ?? [])
    .map((r) => (typeof r.ingredient === 'string' ? '' : r.ingredient?.name))
    .filter(Boolean);

export const buildDishSpeechText = (item: MenuItemDTO, currency = 'INR'): string => {
  const parts: string[] = [];
  parts.push(`${item.name}. ${currency === 'USD' ? `${item.price} dollars` : `${item.price} rupees`}.`);
  parts.push(item.isVeg ? 'Vegetarian dish.' : 'Non-vegetarian dish.');

  if (item.description) {
    parts.push(item.description);
  }

  const ingredients = getIngredientNames(item);
  if (ingredients.length > 0) {
    parts.push(`Ingredients used: ${ingredients.join(', ')}.`);
  }

  if (item.preparationSteps) {
    parts.push(`How it is prepared: ${item.preparationSteps}`);
  }

  return parts.join(' ');
};

export const stopSpeaking = (): void => {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
};

export const speakText = (
  text: string,
  callbacks?: { onEnd?: () => void; onError?: () => void }
): boolean => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.96;
  utterance.pitch = 1;
  utterance.lang = 'en-IN';
  if (callbacks?.onEnd) utterance.onend = callbacks.onEnd;
  if (callbacks?.onError) utterance.onerror = callbacks.onError;
  window.speechSynthesis.speak(utterance);
  return true;
};
