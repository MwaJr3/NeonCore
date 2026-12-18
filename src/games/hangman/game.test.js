import { describe, expect, it } from 'vitest';
import { createMatch, getOutcome, getRevealedPattern, getWrongCount, guessLetter } from './game.js';

const cat=()=>createMatch('animals',()=>0);

describe('Hangman game rules',()=>{
  it('reveals every matching letter and normalizes a lowercase guess',()=>{
    const next=guessLetter(cat(),'a');
    expect(next.guessedLetters).toEqual(['A']);
    expect(getRevealedPattern(next)).toEqual(['_','A','_','_','_','A','_','A']);
  });

  it('shows spaces and hyphens without guesses',()=>{
    const match=createMatch('countries',()=>0.55);
    expect(getRevealedPattern(match)).toEqual(['_','_','_',' ','_','_','_','_','_','_','_']);
    const hyphen=createMatch('countries',()=>0.9);
    expect(getRevealedPattern(hyphen)).toContain('-');
  });

  it('counts unique wrong guesses and ignores duplicates and invalid input',()=>{
    let match=guessLetter(cat(),'D');
    expect(getWrongCount(match)).toBe(1);
    expect(guessLetter(match,'d')).toBe(match);
    expect(guessLetter(match,'!')).toBe(match);
    expect(getWrongCount(guessLetter(match,'E'))).toBe(2);
  });

  it('wins by revealing all letters and ignores input after a result',()=>{
    let match=cat();
    for(const letter of ['C','A','P','Y','B','R']) match=guessLetter(match,letter);
    expect(getOutcome(match)).toBe('won');
    expect(guessLetter(match,'D')).toBe(match);
  });

  it('loses on the eighth distinct wrong guess and ignores later input',()=>{
    let match=cat();
    for(const letter of ['D','E','F','G','H','I','J','K']) match=guessLetter(match,letter);
    expect(getWrongCount(match)).toBe(8);
    expect(getOutcome(match)).toBe('lost');
    expect(guessLetter(match,'L')).toBe(match);
  });
});
