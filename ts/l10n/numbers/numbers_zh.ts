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
 * @file Translating numbers into Chinese.
 * @author volker.sorge@gmail.com (Volker Sorge)
 */

import { Numbers, NUMBERS as NUMB } from '../messages.js';

/**
 * String representation of one to nine. The zero position is left empty.
 */
const ones = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/**
 * String representation of ten to ninety. Provided for interface completeness,
 * the conversion algorithm builds the tens digits from the ones table.
 */
const tens = [
  '',
  '十',
  '二十',
  '三十',
  '四十',
  '五十',
  '六十',
  '七十',
  '八十',
  '九十'
];

/**
 * String representation of the myriads: index 1 is 10^4, index 2 is 10^8 etc.
 */
const large = [
  '',
  '万',
  '亿',
  '兆',
  '京',
  '垓',
  '秭',
  '穰',
  '沟',
  '涧',
  '正',
  '载'
];

/**
 * Translates a number of up to four digits into a string representation.
 *
 * @param g The number to translate (1..9999).
 * @returns The string representation of that number section.
 */
function sectionToWords(g: number): string {
  const d3 = Math.floor(g / 1000);
  const d2 = Math.floor((g % 1000) / 100);
  const d1 = Math.floor((g % 100) / 10);
  const d0 = g % 10;
  let s = '';
  let zeroPending = false;
  if (d3 > 0) s += ones[d3] + '千';
  if (d2 > 0) s += ones[d2] + '百';
  else if (d3 > 0 && (d1 > 0 || d0 > 0)) zeroPending = true;
  if (d1 > 0) {
    if (zeroPending) {
      s += '零';
      zeroPending = false;
    }
    s += ones[d1] + '十';
  } else if ((d3 > 0 || d2 > 0) && d0 > 0) zeroPending = true;
  if (d0 > 0) {
    if (zeroPending) {
      s += '零';
      zeroPending = false;
    }
    s += ones[d0];
  }
  return s;
}

/**
 * Translates a number into a string representation.
 *
 * @param num The number to translate.
 * @returns The string representation of that number.
 */
function numberToWords(num: number): string {
  if (num === 0) return NUMBERS.zero;
  if (num >= Math.pow(10, 36)) return num.toString();
  if (num >= 10 && num <= 19) return '十' + (num % 10 ? ones[num % 10] : '');
  const groups: number[] = [];
  let n = num;
  while (n > 0) {
    groups.push(n % 10000);
    n = Math.floor(n / 10000);
  }
  let result = '';
  let needZero = false;
  for (let pos = groups.length - 1; pos >= 0; pos--) {
    const g = groups[pos];
    if (g === 0) {
      if (result !== '') needZero = true;
      continue;
    }
    if (result !== '' && (needZero || g < 1000)) result += '零';
    result += sectionToWords(g) + large[pos];
    needZero = false;
  }
  return result;
}

/**
 * Translates a number into a string representation of its ordinal.
 *
 * @param num The number to translate.
 * @param _plural A flag indicating if the ordinal is in plural.
 * @returns The ordinal of the number as string.
 */
function numberToOrdinal(num: number, _plural: boolean): string {
  return '第' + numberToWords(num);
}

/**
 * Creates a word ordinal string from a number.
 *
 * @param num The number to be converted.
 * @returns The ordinal string.
 */
function wordOrdinal(num: number): string {
  return '第' + numberToWords(num);
}

/**
 * Creates a numeric ordinal string from a number.
 *
 * @param num The number to be converted.
 * @returns The ordinal string.
 */
function numericOrdinal(num: number): string {
  return numberToOrdinal(num, false);
}

export const NUMBERS: Numbers = NUMB({
  zero: '零',
  ones: ones,
  tens: tens,
  large: large,
  vulgarSep: '',
  numSep: '',
  wordOrdinal: wordOrdinal,
  numericOrdinal: numericOrdinal,
  numberToWords: numberToWords,
  numberToOrdinal: numberToOrdinal
});
