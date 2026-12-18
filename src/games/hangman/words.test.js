import { describe, expect, it } from 'vitest';
import { CATEGORY_IDS, WORDS, selectWord, validateDictionaries } from './words.js';

describe('Hangman dictionaries',()=>{
  it('ships at least twelve unique valid words in each of six categories',()=>{
    expect(Object.keys(WORDS)).toEqual(CATEGORY_IDS);
    for(const words of Object.values(WORDS)){
      expect(words.length).toBeGreaterThanOrEqual(12);
      expect(new Set(words).size).toBe(words.length);
      for(const word of words) expect(word).toMatch(/^[A-Z]+(?:[ -][A-Z]+)*$/);
    }
  });

  it('rejects too-small, duplicate-after-normalization, empty, and invalid entries',()=>{
    expect(()=>validateDictionaries({...WORDS,movies:WORDS.movies.slice(0,11)})).toThrow();
    expect(()=>validateDictionaries({...WORDS,movies:[...WORDS.movies.slice(0,11),` ${WORDS.movies[0].toLowerCase()} `]})).toThrow(/duplicate/i);
    expect(()=>validateDictionaries({...WORDS,movies:[...WORDS.movies.slice(0,11),'   ']})).toThrow(/empty/i);
    expect(()=>validateDictionaries({...WORDS,movies:[...WORDS.movies.slice(0,11),"D'ART"]})).toThrow(/invalid/i);
  });

  it('selects deterministic uniform buckets and rejects invalid RNG values',()=>{
    expect(selectWord('movies',()=>0)).toBe(WORDS.movies[0]);
    expect(selectWord('movies',()=>0.999999)).toBe(WORDS.movies.at(-1));
    expect(selectWord('movies',()=>0.25)).toBe(WORDS.movies[Math.floor(WORDS.movies.length*0.25)]);
    for(const value of [NaN,Infinity,-Infinity,-0.01,1,2]) expect(()=>selectWord('movies',()=>value)).toThrow(RangeError);
    expect(()=>selectWord('missing',()=>0)).toThrow(RangeError);
  });
});
