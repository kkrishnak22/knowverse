// How the memory picture (./memory-picture.js) shows each kind of value: its colour, the name Python
// gives the kind, and a short plain sentence about it for the hover text.

export const COLOUR_OF_EACH_KIND = {
  int: '#5eead4',
  float: '#38bdf8',
  str: '#fbbf24',
  bool: '#a78bfa',
  none: '#8b93a7',
  list: '#f472b6',
  tuple: '#fb923c',
  dict: '#4ade80',
  set: '#f87171',
  function: '#7c9cff',
  object: '#e879f9',
};

export const NAME_OF_EACH_KIND = { int: 'int', float: 'float', str: 'str', bool: 'bool', none: 'None', list: 'list', tuple: 'tuple', dict: 'dict', set: 'set', function: 'function', object: 'object' };

const WHAT_EACH_KIND_IS = {
  int: 'a whole number', float: 'a number with a decimal point', str: 'text', bool: 'True or False', none: 'means "no value"',
  list: 'an ordered group of values you can change', tuple: 'an ordered group of values you cannot change', dict: 'pairs of key and value',
  set: 'a group of unique values', function: 'a reusable block of code', object: 'a value',
};

/** Kinds that hold other values: shown as a tray with a chip for each value inside. */
export const HOLDS_OTHER_VALUES = new Set(['list', 'tuple', 'dict', 'set']);

export const colourOfKind = (kind) => COLOUR_OF_EACH_KIND[kind] || COLOUR_OF_EACH_KIND.object;
export const nameOfKind = (kind) => NAME_OF_EACH_KIND[kind] || NAME_OF_EACH_KIND.object;

/** The hover text of a value's block, with the names that point to it. */
export function hoverTextForAValue(value, names) {
  const named = names.length ? ` Named: ${names.join(', ')}.` : '';
  if (value.kind === 'none') return `None means "no value".${named}`;
  const kindName = nameOfKind(value.kind);
  return `${value.repr} is ${/^[aeio]/.test(kindName) ? 'an' : 'a'} ${kindName}: ${WHAT_EACH_KIND_IS[value.kind] || WHAT_EACH_KIND_IS.object}.${named}`;
}

/** The hover text of a name tag. */
export const hoverTextForAName = (name, value) => `The name ${name}. It points to ${value?.repr ?? '?'}.`;
