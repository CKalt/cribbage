import { createGameStateSnapshot } from './gameStateSerializer';

import { suits, rankValues } from './constants';

const validCard = card => suits.includes(card?.suit) &&
  Number.isInteger(card.value) && rankValues[card.rank] === card.value;
const validCards = cards => Array.isArray(cards) && cards.length <= 52 && cards.every(validCard);
const optionalCards = ['selectedCards', 'playerPlayHand', 'computerPlayHand',
  'playerPlayedCards', 'computerPlayedCards', 'allPlayedCards'];

const key = 'crib:guest:game:v1';
const phases = ['cutting', 'cribSelect', 'cutForStarter', 'play', 'counting'];

export function readGuestGame() {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const game = JSON.parse(raw);
    if (!phases.includes(game?.gameState) ||
        !['playerScore', 'computerScore'].every(k => Number.isInteger(game[k]) && game[k] >= 0 && game[k] < 121) ||
        !['deck', 'playerHand', 'computerHand', 'crib'].every(k => validCards(game[k])) ||
        optionalCards.some(k => k in game && !validCards(game[k])) ||
        ['playerCutCard', 'computerCutCard', 'cutCard'].some(k => game[k] != null && !validCard(game[k])) ||
        ['peggingHistory', 'countingHistory'].some(k => k in game && !Array.isArray(game[k])) ||
        (game.gameState === 'play' && (!game.playerPlayHand || !game.computerPlayHand ||
          !['player', 'computer'].includes(game.currentPlayer))) ||
        (game.gameState === 'cutting' && game.deck.length !== 52) ||
        (game.gameState === 'cribSelect' && (game.playerHand.length !== 6 || game.computerHand.length !== 6)) ||
        (game.gameState === 'cutForStarter' && !game.deck.length) ||
        (game.gameState !== 'cutting' && !['player', 'computer'].includes(game.dealer)) ||
        (['counting', 'play'].includes(game.gameState) && !game.cutCard?.rank)) {
      throw new Error('Invalid guest save');
    }
    return createGameStateSnapshot(game);
  } catch {
    clearGuestGame();
    return null;
  }
}

export function clearGuestGame() {
  try { sessionStorage.removeItem(key); } catch { /* Memory-only play. */ }
}

export function guestStorageAvailable() {
  try {
    sessionStorage.setItem(key + ':probe', '1');
    sessionStorage.removeItem(key + ':probe');
    return true;
  } catch { return false; }
}

export function saveGuestGame(state) {
  if (!phases.includes(state.gameState)) return true;
  const snapshot = createGameStateSnapshot(state);
  delete snapshot.debugLog;
  delete snapshot.gameLog;
  try {
    sessionStorage.setItem(key, JSON.stringify(snapshot));
    return true;
  } catch {
    clearGuestGame();
    return false;
  }
}
