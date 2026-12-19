import { cateringStudioSceneLines, diningStudioSceneLines } from './studio-scene';

const COFFEE_NAME = /latte|cappuccino|macchiato|espresso|americano|caff|coffee|tea/i;
const DESSERT = /cake|tiramisu|pudding|cookie|cannol|nuvole|dolci|dessert/i;

export function isCateringSection(sectionName: string) {
  return sectionName.startsWith('Catering');
}

function diningExtras(dishName: string, description: string) {
  const haystack = `${dishName} ${description}`;
  const coffee = COFFEE_NAME.test(dishName)
    ? ' For coffee drinks: plain milk foam or crema only—no latte art, hearts, leaves, rosettes, or poured designs. This cafe does not do latte art.'
    : '';
  const cakeSlice = /cake/i.test(haystack)
    ? ' For cake: show ONE single triangular dining slice on the plate—never the whole cake, never a cake with a missing wedge, never a slice leaning against the rest. Keep the exact sponge layer count and fillings visible in the source cut face—do not invent extra layers.'
    : '';
  return { coffee, cakeSlice, requirePlate: DESSERT.test(haystack) };
}

/** Default Gemini prompt for a menu dish studio polish. */
export function buildStudioPrompt(options: { dishName: string; description: string; sectionName: string }): string {
  const name = options.dishName.trim() || 'this dish';
  const detail = options.description.trim() ? ` Menu description: ${options.description.trim()}` : '';
  if (isCateringSection(options.sectionName)) {
    return [
      `Adapt this restaurant food photo of "${name}" into a catering studio shot.${detail}`,
      'Keep the same dish identity, ingredients, and sauce colors so it still looks like what the kitchen serves.',
      ...cateringStudioSceneLines(),
    ].join(' ');
  }
  const extras = diningExtras(name, options.description);
  return [
    `Polish this restaurant food photo of "${name}" into a clean studio product shot.${detail}${extras.coffee}${extras.cakeSlice}`,
    'Keep the same dish identity, ingredients, portion size, and sauce colors so it still looks like what the kitchen serves.',
    ...diningStudioSceneLines({ requirePlate: extras.requirePlate }),
  ].join(' ');
}

/** Append staff steering without dropping the edited prompt body. */
export function composeStudioPrompt(prompt: string, steering: string) {
  const body = prompt.trim();
  const note = steering.trim();
  if (!note) return body;
  return `${body} Staff steering: ${note}`;
}
