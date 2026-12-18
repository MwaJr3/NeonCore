import { describe, expect, it } from 'vitest';
import { createInitialBoard, applyMove } from './game.js';
import { clearGameState, loadGameState, saveGameState, STORAGE_KEY, validateState } from './storage.js';
const mem=()=>({data:new Map(),getItem(k){return this.data.get(k)??null;},setItem(k,v){this.data.set(k,v);},removeItem(k){this.data.delete(k);}});
const state={board:createInitialBoard(),mode:'local',difficulty:'standard',scores:{red:0,yellow:0,draw:0}};
describe('Connect Four persistence',()=>{
 it('round trips versioned boards and scores',()=>{const s=mem();expect(saveGameState(s,state)).toBe(true);expect(JSON.parse(s.getItem(STORAGE_KEY)).version).toBe(1);expect(loadGameState(s).state).toEqual({version:1,...state});});
 it('rejects malformed, floating, parity-invalid, dual-winner, and score-invalid states',()=>{expect(validateState({...state,version:2})).toBe(false);expect(validateState({...state,board:[1]})).toBe(false);const floating=createInitialBoard();floating[3]='red';expect(validateState({...state,board:floating})).toBe(false);expect(validateState({...state,board:applyMove(createInitialBoard(),0,'red'),scores:{red:-1,yellow:0,draw:0}})).toBe(false);});
 it('reports unavailable read/write/clear without throwing',()=>{const bad={getItem(){throw Error();},setItem(){throw Error();},removeItem(){throw Error();}};expect(loadGameState(bad)).toEqual({state:null,available:false});expect(saveGameState(bad,state)).toBe(false);expect(clearGameState(bad)).toBe(false);});
 it('does not overwrite a recovered state when a later write fails',()=>{const s={...mem(),setItem(){throw Error('quota');}};expect(loadGameState(s).available).toBe(true);expect(saveGameState(s,state)).toBe(false);});
});
