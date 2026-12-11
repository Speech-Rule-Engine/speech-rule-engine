//
// Copyright 2021-22 Volker Sorge
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @file Danish message file.
 * @author volker.sorge@gmail.com (Volker Sorge)
 */

import { createLocale, Locale } from '../locale.js';
import { nestingToString } from '../locale_util.js';
import { NUMBERS } from '../numbers/numbers_da.js';
import * as tr from '../transformers.js';

let locale: Locale = null;

/**
 * @returns The Danish locale.
 */
export function da(): Locale {
  if (!locale) {
    locale = create();
  }
  // TODO: Initialise the grammar methods here?
  return locale;
}

/**
 * @returns The Danish locale.
 */
function create(): Locale {
  const loc = createLocale();
  loc.NUMBERS = NUMBERS;
  loc.FUNCTIONS.radicalNestDepth = nestingToString;
  // Named roots are compounds: kvadratroden af ... kvadratrod slut.
  loc.FUNCTIONS.combineRootIndex = (postfix: string, index: string) => {
    const ms = loc.MESSAGES.MS;
    if (postfix === ms.STARTROOT || postfix === ms.ROOT) {
      return index + postfix;
    }
    return postfix === ms.ENDROOT
      ? postfix.replace(ms.ROOT, index + ms.ROOT)
      : postfix;
  };
  // Natural Danish reading does not announce the nesting depth.
  loc.FUNCTIONS.combineNestedRadical = (_a: string, _b: string, c: string) => c;
  loc.FUNCTIONS.fontRegexp = (font) => {
    return font === loc.ALPHABETS.capPrefix['default']
      ? RegExp('^' + font + ' ')
      : RegExp(' ' + font + '$');
  };
  loc.ALPHABETS.combiner = tr.Combiners.postfixCombiner;
  loc.ALPHABETS.digitTrans.default = NUMBERS.numberToWords;
  return loc;
}
