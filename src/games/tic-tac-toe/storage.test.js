import { describe, expect, it } from 'vitest';
import { createInitialBoard, createMatch, playMove } from './game.js';
import { loadGameState, saveGameState, STORAGE_KEY, validateState } from './storage.js';

const memoryStorage=()=>({data:new Map(),getItem(key){return this.data.get(key)??null;},setItem(key,value){this.data.set(key,value);},removeItem(key){this.data.delete(key);}});
const initialRecord={version:1,board:createInitialBoard(),mode:'local',scores:{X:0,O:0,draw:0}};
function winningRecord(){let match=createMatch('local');for(const index of [0,3,1,4,2])match=playMove(match,index);return {version:1,...match};}

describe('Tic Tac Toe persistence',()=>{
  it('round trips empty, active, and terminal records with mode and scores',()=>{
    const storage=memoryStorage();
    const active={...initialRecord,mode:'computer',board:playMove(createMatch('computer'),0).board,scores:{X:2,O:1,draw:3}};
    for(const record of [initialRecord,active,winningRecord()]){
      expect(saveGameState(storage,record)).toBe(true);
      expect(JSON.parse(storage.getItem(STORAGE_KEY))).toEqual(record);
      expect(loadGameState(storage)).toEqual({state:record,available:true});
    }
  });

  it('rejects malformed schemas, impossible mark parity, dual winners, and invalid scores',()=>{
    expect(validateState({...initialRecord,version:2})).toBe(false);
    expect(validateState({...initialRecord,board:[1]})).toBe(false);
    const oneO=createInitialBoard();oneO[0]='O';
    expect(validateState({...initialRecord,board:oneO})).toBe(false);
    const both=createInitialBoard();for(const i of [0,1,2])both[i]='X';for(const i of [3,4,5])both[i]='O';
    expect(validateState({...initialRecord,board:both})).toBe(false);
    expect(validateState({...initialRecord,scores:{X:-1,O:0,draw:0}})).toBe(false);
    expect(validateState({...initialRecord,scores:{X:0,O:0,draw:1.5}})).toBe(false);
  });

  it('recovers from bad JSON and reports storage read failures without throwing',()=>{
    const corrupt=memoryStorage();corrupt.setItem(STORAGE_KEY,'{broken');
    expect(loadGameState(corrupt)).toEqual({state:null,available:true});
    const inaccessible={getItem(){throw new Error('denied');}};
    expect(loadGameState(inaccessible)).toEqual({state:null,available:false});
  });

  it('does not increment a restored terminal score again and keeps later writes non-blocking',()=>{
    const storage=memoryStorage();const terminal=winningRecord();
    expect(saveGameState(storage,terminal)).toBe(true);
    const restored=loadGameState(storage);
    expect(restored.state.scores.X).toBe(1);
    const failing={...memoryStorage(),setItem(){throw new Error('quota');}};
    failing.setItem=()=>{throw new Error('quota');};
    expect(loadGameState(failing)).toEqual({state:null,available:true});
    expect(saveGameState(failing,{...initialRecord,board:playMove(createMatch('local'),0).board})).toBe(false);
  });
});
