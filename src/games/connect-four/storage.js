import { COLUMNS, ROWS, getNextPlayer, getWinner } from './game.js';
export const STORAGE_KEY='neoncore.connect-four.v1';
function validBoard(board){
 if(!Array.isArray(board)||board.length!==ROWS*COLUMNS||!board.every(x=>x===null||x==='red'||x==='yellow'))return false;
 const reds=board.filter(x=>x==='red').length,yellows=board.filter(x=>x==='yellow').length;
 if(!(reds===yellows||reds===yellows+1))return false;
 for(let c=0;c<COLUMNS;c++){let gap=false;for(let r=ROWS-1;r>=0;r--){const x=board[r*COLUMNS+c];if(x===null)gap=true;else if(gap)return false;}}
 const redWins=getWinner(board)==='red',yellowWins=getWinner(board)==='yellow';
 if(redWins&&yellowWins)return false;
 if(redWins&&reds!==yellows+1)return false;
 if(yellowWins&&reds!==yellows)return false;
 return true;
}
export function validateState(value){
 if(!value||value.version!==1||!validBoard(value.board)||!['local','computer'].includes(value.mode)||!['casual','standard','expert'].includes(value.difficulty))return false;
 if(!value.scores||!['red','yellow','draw'].every(k=>Number.isSafeInteger(value.scores[k])&&value.scores[k]>=0))return false;
 if(value.mode==='computer'&&getNextPlayer(value.board)==='red'&&!getWinner(value.board))return false;
 return true;
}
export function loadGameState(storage){
	 try{const target=storage===undefined?globalThis.localStorage:storage;if(!target)return{state:null,available:false};const text=target.getItem(STORAGE_KEY);if(!text)return{state:null,available:true};let value;try{value=JSON.parse(text);}catch{return{state:null,available:true};}return validateState(value)?{state:{...value},available:true}:{state:null,available:true};}catch{return{state:null,available:false};}
}
export function saveGameState(storage,state){try{const target=storage===undefined?globalThis.localStorage:storage;if(!target)return false;const record={...state,version:1};if(!validateState(record))return false;target.setItem(STORAGE_KEY,JSON.stringify(record));return true;}catch{return false;}}
export function clearGameState(storage){try{const target=storage===undefined?globalThis.localStorage:storage;if(!target)return false;target.removeItem(STORAGE_KEY);return true;}catch{return false;}}
export { validBoard };
