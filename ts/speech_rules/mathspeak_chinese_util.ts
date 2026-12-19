//
// Copyright 2019-21 Volker Sorge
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
 * @file Utility functions for Chinese mathspeak rules.
 * @author volker.sorge@gmail.com (Volker Sorge)
 */

import { Span } from '../audio/span.js';
import { LOCALE } from '../l10n/locale.js';
import * as XpathUtil from '../common/xpath_util.js';

// Reuse the locale-agnostic Korean implementations (fraction/radical markers,
// ordinals, isSimpleIndex, etc.). Local exports below shadow the star re-export.
export * from './mathspeak_korean_util.js';

/**
 * A string indexing the root. Chinese fallback uses 次方根 (nth root).
 *
 * @param node The radical node.
 * @returns The localised indexing string.
 */
export function getRootIndex(node: Element): string {
  const content = XpathUtil.evalXPath(
    'children/*[1]',
    node
  )[0].textContent.trim();
  return LOCALE.MESSAGES.MSroots[content] || content + '次方根';
}

/**
 * Indexing string for radicals in Mathspeak mode.
 *
 * @param node The radical node.
 * @param postfix A postfix string.
 * @returns The indexing string.
 */
export function indexRadical(node: Element, postfix: string): string {
  const index = getRootIndex(node);
  return index ? index : postfix;
}

/**
 * Non-simple indexing string for radicals in Mathspeak verbose mode.
 *
 * @param node The radical node.
 * @returns The indexing string.
 */
export function indexRadicalVerbose(node: Element): Span[] {
  return Span.singleton(indexRadical(node, LOCALE.MESSAGES.MS.ROOTINDEX));
}

/**
 * Non-simple indexing string for radicals in Mathspeak brief mode.
 *
 * @param node The radical node.
 * @returns The indexing string.
 */
export function indexRadicalBrief(node: Element): Span[] {
  return Span.singleton(indexRadical(node, LOCALE.MESSAGES.MS.ROOTINDEX));
}

/**
 * Non-simple indexing string for radicals in Mathspeak superbrief mode.
 *
 * @param node The radical node.
 * @returns The indexing string.
 */
export function indexRadicalSbrief(node: Element): Span[] {
  return Span.singleton(indexRadical(node, LOCALE.MESSAGES.MS.INDEX));
}
