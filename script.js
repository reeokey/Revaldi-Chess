'use strict';

/* ============================================================
   REVALDI CHESS — custom vanilla JavaScript chess implementation
   Developer: Rahmad Revaldi | Rev Industri
   Includes legal move validation, castling, en passant,
   promotion, check, checkmate, stalemate, undo and PGN export.
   ============================================================ */

const $ = (selector) => document.querySelector(selector);
const boardElement = $('#board');
const PIECES = {
  K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟'
};
const VALUES = { p: 100, n: 320, b: 335, r: 500, q: 900, k: 20000 };
const FILES = 'abcdefgh';
const KNIGHT_STEPS = [-33, -31, -18, -14, 14, 18, 31, 33];
const BISHOP_STEPS = [-17, -15, 15, 17];
const ROOK_STEPS = [-16, -1, 1, 16];
const KING_STEPS = [-17, -16, -15, -1, 1, 15, 16, 17];

const translations = {
  id: {
    localGame:'PERMAINAN LOKAL', edition:'ARENA CATUR PERSONAL',
    headline:'Berpikir jauh.<br><em>Kuasai papan.</em>',
    subheadline:'Ruang catur modern untuk pikiran yang ingin berkembang dan strategi berani.',
    movesPlayed:'LANGKAH DIMAINKAN',sessionTime:'DURASI SESI',
    black:'Hitam',white:'Putih',waiting:'Menunggu',yourTurn:'Giliranmu',
    controlRoom:'RUANG KONTROL',gameControl:'Kontrol permainan',
    gameMode:'MODE PERMAINAN',localMode:'Lokal · 2 pemain',
    computerMode:'Lawan Komputer · Mudah',newGame:'Permainan baru',
    undo:'Urungkan',hint:'Petunjuk',flip:'Balik papan',
    matchStatus:'Status pertandingan',notation:'NOTASI',moveHistory:'Riwayat langkah',
    copyPgn:'Salin PGN',noMoves:'Langkah permainan akan muncul di sini.',
    capturedWhite:'BIDAK PUTIH DITANGKAP',capturedBlack:'BIDAK HITAM DITANGKAP',
    promoteTo:'Promosikan pion menjadi',chessNote:'CATATAN CATUR',
    tipTitle:'Setiap langkah punya cerita.',
    tipText:'Kuasai pusat, kembangkan buah catur, dan lindungi rajamu. Keunggulan kecil bisa menjadi rencana besar.',
    quickTools:'ALAT CEPAT',toolsTitle:'Atur permainanmu sendiri.',
    resign:'Menyerah',offerDraw:'Tawarkan remis',reset:'Reset',
    gameOver:'PERMAINAN SELESAI',playAgain:'Main lagi',
    whiteToMove:'Giliran Putih',blackToMove:'Giliran Hitam',
    check:'Skak!',checkmate:'Skakmat!',stalemate:'Remis — stalemate.',
    checkmateWhite:'Skakmat! Putih menang.',checkmateBlack:'Skakmat! Hitam menang.',
    draw:'Remis.',drawAccepted:'Remis disepakati.',drawOffered:'Tawaran remis dikirim.',
    illegal:'Langkah tidak legal.',hintText:'Petunjuk: coba {move}.',
    noHint:'Belum ada petunjuk yang tersedia.',newStarted:'Permainan baru dimulai.',
    undone:'Langkah terakhir diurungkan.',resigned:'menyerah. Permainan selesai.',
    computerThinking:'Komputer sedang berpikir...',yourMove:'Giliranmu.',
    ready:'SIAP',playing:'BERMAIN',finished:'SELESAI',
    drawConfirm:'Setujui hasil remis?',resignConfirm:'Yakin ingin menyerah?',
    copied:'PGN berhasil disalin.',copyFail:'Tidak dapat menyalin otomatis.',
    whiteWins:'Putih menang',blackWins:'Hitam menang',gameDraw:'Permainan remis',
    promotion:'Pilih buah untuk promosi.',computer:'Komputer',
    whitePlayer:'Pemain Putih',blackPlayer:'Pemain Hitam',
    moveLabel:'Langkah',youAreInCheck:'Rajamu sedang skak!',
    noLegalMoves:'Tidak ada langkah legal.'
  },
  en: {
    localGame:'LOCAL GAME',edition:'THE PERSONAL CHESS ARENA',
    headline:'Think ahead.<br><em>Own the board.</em>',
    subheadline:'A focused chess room built for curious minds and bold strategies.',
    movesPlayed:'MOVES PLAYED',sessionTime:'SESSION TIME',
    black:'Black',white:'White',waiting:'Waiting',yourTurn:'Your turn',
    controlRoom:'CONTROL ROOM',gameControl:'Game control',
    gameMode:'GAME MODE',localMode:'Local · 2 players',
    computerMode:'Vs Computer · Easy',newGame:'New game',undo:'Undo',
    hint:'Hint',flip:'Flip board',matchStatus:'Match status',
    notation:'NOTATION',moveHistory:'Move history',copyPgn:'Copy PGN',
    noMoves:'Your moves will appear here.',capturedWhite:'WHITE CAPTURED',
    capturedBlack:'BLACK CAPTURED',promoteTo:'Promote pawn to',
    chessNote:'CHESS NOTE',tipTitle:'Every move tells a story.',
    tipText:'Control the center, develop your pieces, and keep your king safe. Small advantages become powerful plans.',
    quickTools:'QUICK TOOLS',toolsTitle:'Your match, your rhythm.',
    resign:'Resign',offerDraw:'Offer draw',reset:'Reset',
    gameOver:'GAME OVER',playAgain:'Play again',
    whiteToMove:'White to move',blackToMove:'Black to move',
    check:'Check!',checkmate:'Checkmate!',stalemate:'Draw — stalemate.',
    checkmateWhite:'Checkmate! White wins.',checkmateBlack:'Checkmate! Black wins.',
    draw:'Draw.',drawAccepted:'Draw agreed.',drawOffered:'Draw offer sent.',
    illegal:'Illegal move.',hintText:'Hint: try {move}.',
    noHint:'No hint is available right now.',newStarted:'A new game has started.',
    undone:'Last move undone.',resigned:'resigned. Game over.',
    computerThinking:'Computer is thinking...',yourMove:'Your turn.',
    ready:'READY',playing:'PLAYING',finished:'FINISHED',
    drawConfirm:'Accept a draw?',resignConfirm:'Are you sure you want to resign?',
    copied:'PGN copied successfully.',copyFail:'Could not copy automatically.',
    whiteWins:'White wins',blackWins:'Black wins',gameDraw:'Draw',
    promotion:'Choose a promotion piece.',computer:'Computer',
    whitePlayer:'White player',blackPlayer:'Black player',
    moveLabel:'Move',youAreInCheck:'Your king is in check!',
    noLegalMoves:'No legal moves.'
  }
};

let language = 'id';
let boardTheme = 0;
let soundEnabled = true;
let flipped = false;
let gameMode = 'local';
let level = 'easy';
let selected = -1;
let legalTargets = [];
let pendingPromotion = null;
let toastTimer = null;
let startedAt = Date.now();
let timerInterval = null;
let history = [];
let moves = [];
let lastMove = null;
let gameFinished = false;

const initialPosition = () => ({
  board: [
    'r','n','b','q','k','b','n','r',
    'p','p','p','p','p','p','p','p',
    '.','.','.','.','.','.','.','.',
    '.','.','.','.','.','.','.','.',
    '.','.','.','.','.','.','.','.',
    '.','.','.','.','.','.','.','.',
    'P','P','P','P','P','P','P','P',
    'R','N','B','Q','K','B','N','R'
  ].reduce((arr, piece, index) => { arr[Math.floor(index / 8) * 16 + index % 8] = piece; return arr; }, Array(128).fill('.')),
  turn: 1, castle: 15, ep: -1, half: 0, full: 1
});

function clonePosition(position) {
  return {...position, board: position.board.slice()};
}
function inside(square) {
  return square >= 0 && square < 128 && (square & 0x88) === 0;
}
function colorOf(piece) {
  if (!piece || piece === '.') return 0;
  return piece === piece.toUpperCase() ? 1 : -1;
}
function pieceType(piece) {
  return piece.toLowerCase();
}
function squareName(square) {
  return FILES[square & 7] + (8 - (square >> 4));
}
function squareIndex(name) {
  return (8 - Number(name[1])) * 16 + FILES.indexOf(name[0]);
}
function opposite(color) {
  return -color;
}
function findKing(position, color) {
  return position.board.indexOf(color === 1 ? 'K' : 'k');
}
function isAttacked(position, target, byColor) {
  for (let from = 0; from < 128; from++) {
    if (!inside(from)) { from += 7; continue; }
    const piece = position.board[from];
    if (colorOf(piece) !== byColor) continue;
    const type = pieceType(piece);
    if (type === 'p') {
      const attackA = from - 16 * byColor - 1;
      const attackB = from - 16 * byColor + 1;
      if (target === attackA || target === attackB) return true;
      continue;
    }
    const directions = type === 'n' ? KNIGHT_STEPS :
      type === 'b' ? BISHOP_STEPS :
      type === 'r' ? ROOK_STEPS :
      type === 'q' ? [...BISHOP_STEPS, ...ROOK_STEPS] : KING_STEPS;
    for (const direction of directions) {
      let to = from + direction;
      while (inside(to)) {
        if (to === target) return true;
        if (position.board[to] !== '.' || type === 'n' || type === 'k') break;
        to += direction;
      }
    }
  }
  return false;
}
function inCheck(position, color = position.turn) {
  const king = findKing(position, color);
  return king < 0 || isAttacked(position, king, opposite(color));
}
function applyMove(position, move) {
  const next = clonePosition(position);
  const piece = next.board[move.from];
  const captured = next.board[move.to];
  next.board[move.from] = '.';
  next.board[move.to] = move.promotion
    ? (position.turn === 1 ? move.promotion.toUpperCase() : move.promotion)
    : piece;
  if (move.enPassant) next.board[move.to + 16 * position.turn] = '.';
  if (move.castle) {
    const rookFrom = move.to > move.from ? move.from + 3 : move.from - 4;
    const rookTo = move.to > move.from ? move.from + 1 : move.from - 1;
    next.board[rookTo] = next.board[rookFrom];
    next.board[rookFrom] = '.';
  }
  if (piece === 'K') next.castle &= ~3;
  if (piece === 'k') next.castle &= ~12;
  const rookRights = {[119]:1,[112]:2,[7]:4,[0]:8};
  if (pieceType(piece) === 'r') next.castle &= ~(rookRights[move.from] || 0);
  if (pieceType(captured) === 'r') next.castle &= ~(rookRights[move.to] || 0);
  next.ep = pieceType(piece) === 'p' && Math.abs(move.to - move.from) === 32
    ? (move.to + move.from) / 2 : -1;
  next.half = pieceType(piece) === 'p' || captured !== '.' || move.enPassant
    ? 0 : next.half + 1;
  if (position.turn === -1) next.full++;
  next.turn = -position.turn;
  return next;
}
function pseudoMoves(position) {
  const result = [];
  const add = (from, to, flags = {}) => {
    const piece = position.board[from];
    if (pieceType(piece) === 'p' && ((to >> 4) === 0 || (to >> 4) === 7)) {
      ['q','r','b','n'].forEach(promotion => result.push({from,to,promotion,...flags}));
    } else {
      result.push({from,to,...flags});
    }
  };
  for (let from = 0; from < 128; from++) {
    if (!inside(from)) { from += 7; continue; }
    const piece = position.board[from];
    if (colorOf(piece) !== position.turn) continue;
    const type = pieceType(piece);
    if (type === 'p') {
      const forward = from - 16 * position.turn;
      if (inside(forward) && position.board[forward] === '.') {
        add(from, forward);
        const startRank = position.turn === 1 ? 6 : 1;
        const double = forward - 16 * position.turn;
        if ((from >> 4) === startRank && position.board[double] === '.') add(from, double);
      }
      for (const offset of [-1,1]) {
        const target = forward + offset;
        if (!inside(target)) continue;
        if (colorOf(position.board[target]) === -position.turn) add(from,target);
        else if (target === position.ep && position.board[target] === '.') {
          add(from,target,{enPassant:true});
        }
      }
      continue;
    }
    const directions = type === 'n' ? KNIGHT_STEPS :
      type === 'b' ? BISHOP_STEPS :
      type === 'r' ? ROOK_STEPS :
      type === 'q' ? [...BISHOP_STEPS, ...ROOK_STEPS] : KING_STEPS;
    for (const direction of directions) {
      let target = from + direction;
      while (inside(target)) {
        if (colorOf(position.board[target]) === position.turn) break;
        if (pieceType(position.board[target]) !== 'k') add(from,target);
        if (position.board[target] !== '.' || type === 'n' || type === 'k') break;
        target += direction;
      }
    }
    if (type === 'k') {
      const home = position.turn === 1 ? 116 : 4;
      const rook = position.turn === 1 ? 'R' : 'r';
      const kingSide = position.turn === 1 ? 1 : 4;
      const queenSide = position.turn === 1 ? 2 : 8;
      if (from === home && !inCheck(position)) {
        if ((position.castle & kingSide) && position.board[from+3] === rook &&
            position.board[from+1] === '.' && position.board[from+2] === '.' &&
            !isAttacked(position,from+1,-position.turn) &&
            !isAttacked(position,from+2,-position.turn)) add(from,from+2,{castle:true});
        if ((position.castle & queenSide) && position.board[from-4] === rook &&
            position.board[from-1] === '.' && position.board[from-2] === '.' &&
            position.board[from-3] === '.' &&
            !isAttacked(position,from-1,-position.turn) &&
            !isAttacked(position,from-2,-position.turn)) add(from,from-2,{castle:true});
      }
    }
  }
  return result;
}
function legalMoves(position) {
  return pseudoMoves(position).filter(move => {
    const next = applyMove(position,move);
    return !inCheck(next,position.turn);
  });
}
function sameMove(a,b) {
  return a.from === b.from && a.to === b.to &&
    (a.promotion || '') === (b.promotion || '');
}
function moveToSan(position, move) {
  const piece = position.board[move.from];
  const type = pieceType(piece);
  const capture = position.board[move.to] !== '.' || move.enPassant;
  let notation = '';
  if (move.castle) notation = move.to > move.from ? 'O-O' : 'O-O-O';
  else {
    if (type !== 'p') {
      notation = piece.toUpperCase();
      const alternatives = legalMoves(position).filter(other =>
        other.from !== move.from && other.to === move.to &&
        position.board[other.from] === piece);
      if (alternatives.length) {
        const sameFile = alternatives.some(other => (other.from & 7) === (move.from & 7));
        const sameRank = alternatives.some(other => (other.from >> 4) === (move.from >> 4));
        notation += !sameFile ? squareName(move.from)[0] :
          !sameRank ? squareName(move.from)[1] : squareName(move.from);
      }
    } else if (capture) notation = squareName(move.from)[0];
    notation += capture ? 'x' : '';
    notation += squareName(move.to);
    if (move.promotion) notation += '=' + move.promotion.toUpperCase();
  }
  const next = applyMove(position,move);
  if (inCheck(next)) notation += legalMoves(next).length ? '+' : '#';
  return notation;
}
function positionKey(position) {
  return position.board.join('') + position.turn + position.castle + position.ep;
}
function getGameResult() {
  const position = currentPosition();
  const options = legalMoves(position);
  if (!options.length) {
    if (inCheck(position)) return {over:true, result:position.turn === 1 ? '0-1' : '1-0',
      title:position.turn === 1 ? t('blackWins') : t('whiteWins'),
      message:t(position.turn === 1 ? 'checkmateBlack' : 'checkmateWhite')};
    return {over:true,result:'1/2-1/2',title:t('gameDraw'),message:t('stalemate')};
  }
  if (position.half >= 100) return {over:true,result:'1/2-1/2',title:t('gameDraw'),message:'50-move rule.'};
  const repetitions = history.filter(item => positionKey(item.position) === positionKey(position)).length;
  if (repetitions >= 3) return {over:true,result:'1/2-1/2',title:t('gameDraw'),message:'Threefold repetition.'};
  const nonKings = position.board.filter(piece => piece !== '.' && pieceType(piece) !== 'k');
  if (!nonKings.length || (nonKings.length === 1 && ['b','n'].includes(pieceType(nonKings[0])))) {
    return {over:true,result:'1/2-1/2',title:t('gameDraw'),message:'Insufficient material.'};
  }
  return {over:false};
}
function currentPosition() {
  return history[history.length - 1].position;
}
function t(key) {
  return translations[language][key] || translations.en[key] || key;
}
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}
function playTone(frequency = 420, duration = .055) {
  if (!soundEnabled) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.055,context.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+duration);
    oscillator.connect(gain); gain.connect(context.destination);
    oscillator.start(); oscillator.stop(context.currentTime+duration);
    oscillator.onended = () => context.close();
  } catch (error) { /* Audio is optional. */ }
}
function formatMove(position, move) {
  return moveToSan(position,move);
}
function startNewGame() {
  history = [{position:initialPosition(),move:null,san:null}];
  moves = [];
  selected = -1;
  legalTargets = [];
  pendingPromotion = null;
  lastMove = null;
  gameFinished = false;
  startedAt = Date.now();
  $('#modal').classList.add('hidden');
  $('#promotionBox').classList.add('hidden');
  render();
  window.onGameStart?.();
  showToast(t('newStarted'));
}
function renderBoard() {
  boardElement.innerHTML = '';
  const position = currentPosition();
  for (let visualRank = 0; visualRank < 8; visualRank++) {
    for (let visualFile = 0; visualFile < 8; visualFile++) {
      const rank = flipped ? 7 - visualRank : visualRank;
      const file = flipped ? 7 - visualFile : visualFile;
      const index = rank * 16 + file;
      const piece = position.board[index];
      const square = document.createElement('button');
      square.type = 'button';
      square.className = 'square ' + ((rank + file) % 2 === 0 ? 'light' : 'dark');
      square.dataset.square = index;
      square.setAttribute('role','gridcell');
      square.setAttribute('aria-label',squareName(index) + (piece === '.' ? '' : ' ' + piece));
      if (selected === index) square.classList.add('selected');
      if (lastMove && (lastMove.from === index || lastMove.to === index)) square.classList.add('last-move');
      if (legalTargets.some(move => move.to === index)) {
        square.classList.add('legal');
        if (piece !== '.') square.classList.add('capture');
      }
      if (piece !== '.') {
        const pieceElement = document.createElement('span');
        pieceElement.className = 'piece ' + (colorOf(piece) === 1 ? 'white' : 'black');
        pieceElement.textContent = PIECES[piece];
        square.appendChild(pieceElement);
      }
      square.addEventListener('click', () => onSquareClick(index));
      boardElement.appendChild(square);
    }
  }
}
function renderMoveList() {
  const list = $('#moveList');
  list.innerHTML = '';
  if (!moves.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = t('noMoves');
    list.appendChild(empty);
    return;
  }
  for (let index = 0; index < moves.length; index += 2) {
    const row = document.createElement('div');
    row.className = 'move-row';
    const number = document.createElement('span');
    number.className = 'move-number';
    number.textContent = (index / 2 + 1) + '.';
    const white = document.createElement('span');
    white.className = 'move-san' + (index === moves.length - 1 ? ' latest' : '');
    white.textContent = moves[index]?.san || '';
    const black = document.createElement('span');
    black.className = 'move-san' + (index + 1 === moves.length - 1 ? ' latest' : '');
    black.textContent = moves[index + 1]?.san || '';
    row.append(number,white,black);
    list.appendChild(row);
  }
  list.scrollTop = list.scrollHeight;
}
function renderCaptured() {
  const initial = {p:8,n:2,b:2,r:2,q:1};
  const remaining = {white:{p:0,n:0,b:0,r:0,q:0},black:{p:0,n:0,b:0,r:0,q:0}};
  currentPosition().board.forEach(piece => {
    if (piece === '.') return;
    const side = colorOf(piece) === 1 ? 'white' : 'black';
    const type = pieceType(piece);
    if (type !== 'k') remaining[side][type]++;
  });
  const icons = {p:'♟',n:'♞',b:'♝',r:'♜',q:'♛'};
  const capturedByWhite = [], capturedByBlack = [];
  Object.keys(initial).forEach(type => {
    for (let count = remaining.black[type]; count < initial[type]; count++) capturedByWhite.push(icons[type]);
    for (let count = remaining.white[type]; count < initial[type]; count++) capturedByBlack.push(icons[type]);
  });
  $('#whiteCaptured').textContent = capturedByWhite.join(' ') || '—';
  $('#blackCaptured').textContent = capturedByBlack.join(' ') || '—';
}
function renderStatus() {
  const position = currentPosition();
  const result = getGameResult();
  if (result.over && !gameFinished) {
    gameFinished = true;
    $('#modalTitle').textContent = result.title;
    $('#modalText').textContent = result.message;
    $('#modal').classList.remove('hidden');
    $('#statusBadge').textContent = t('finished');
    $('#statusMessage').textContent = result.message;
    window.onGameEnd?.(result.result);
  } else if (!result.over) {
    const check = inCheck(position);
    $('#statusBadge').textContent = t('playing');
    $('#statusMessage').textContent = (check ? t('youAreInCheck') + ' ' : '') +
      (position.turn === 1 ? t('whiteToMove') : t('blackToMove')) + '.';
  }
  $('#turnText').textContent = position.turn === 1 ? t('whiteToMove') : t('blackToMove');
  $('#blackPlayer').classList.toggle('active',position.turn === -1);
  $('#blackLabel').textContent = gameMode === 'computer' ? t('computer') : t('yourTurn');
  $('#moveCount').textContent = moves.length;
}
function render() {
  renderBoard();
  renderMoveList();
  renderCaptured();
  renderStatus();
  $('#undoBtn').disabled = history.length <= 1;
  $('#undoBtn').style.opacity = history.length <= 1 ? '.4' : '1';
  $('#year').textContent = new Date().getFullYear();
}
function clearSelection() {
  selected = -1;
  legalTargets = [];
}
function onSquareClick(square) {
  if (gameFinished || pendingPromotion) return;
  const position = currentPosition();
  if (gameMode === 'computer' && position.turn === -1) return;
  const piece = position.board[square];
  if (selected === -1) {
    if (colorOf(piece) === position.turn) {
      selected = square;
      legalTargets = legalMoves(position).filter(move => move.from === square);
      renderBoard();
    }
    return;
  }
  if (square === selected) {
    clearSelection(); renderBoard(); return;
  }
  const options = legalTargets.filter(move => move.to === square);
  if (options.length > 1) {
    showPromotionPicker(options);
    return;
  }
  if (options.length === 1) {
    makeMove(options[0]);
    return;
  }
  if (colorOf(piece) === position.turn) {
    selected = square;
    legalTargets = legalMoves(position).filter(move => move.from === square);
  } else {
    clearSelection();
    showToast(t('illegal'));
  }
  renderBoard();
}
function showPromotionPicker(options) {
  pendingPromotion = options;
  const box = $('#promotionBox');
  const choices = $('#promotionChoices');
  choices.innerHTML = '';
  const color = currentPosition().turn === 1 ? 1 : -1;
  options.forEach(move => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = PIECES[color === 1 ? move.promotion.toUpperCase() : move.promotion];
    button.title = move.promotion;
    button.addEventListener('click', () => {
      box.classList.add('hidden');
      pendingPromotion = null;
      makeMove(move);
    });
    choices.appendChild(button);
  });
  box.classList.remove('hidden');
}
function makeMove(move, computerMove = false) {
  const position = currentPosition();
  const san = formatMove(position,move);
  const next = applyMove(position,move);
  history.push({position:next,move,san});
  moves.push({san,move,fenKey:positionKey(next)});
  lastMove = move;
  setTimeout(() => window.onMove?.(), 0);
  clearSelection();
  pendingPromotion = null;
  $('#promotionBox').classList.add('hidden');
  playTone(next.half === 0 ? 560 : 420);
  render();
  if (computerMove) return;
  if (!gameFinished && gameMode === 'computer' && next.turn === -1) {
    $('#statusMessage').textContent = t('computerThinking');
    window.setTimeout(computerTurn,420);
  }
}
function undoMove() {
  if (history.length <= 1) return;
  const count = gameMode === 'computer' && currentPosition().turn === 1 && history.length >= 3 ? 2 : 1;
  history.splice(-count,count);
  moves.splice(-count,count);
  lastMove = history[history.length - 1].move;
  gameFinished = false;
  $('#modal').classList.add('hidden');
  clearSelection();
  render();
  showToast(t('undone'));
}
function evaluate(position) {
  let score = 0;
  for (let square = 0; square < 128; square++) {
    if (!inside(square)) { square += 7; continue; }
    const piece = position.board[square];
    if (piece === '.') continue;
    const color = colorOf(piece);
    const type = pieceType(piece);
    const rank = 7 - (square >> 4);
    const file = square & 7;
    const center = 3.5 - (Math.abs(3.5-file) + Math.abs(3.5-rank)) / 2;
    let positional = type === 'p' ? rank * 7 + center * 3 :
      type === 'n' || type === 'b' ? center * 8 :
      type === 'q' ? center * 2 : 0;
    score += color * (VALUES[type] + positional);
  }
  return score;
}
// Alpha-beta negamax; skor dari sisi yang sedang jalan.
function orderMoves(position, list) {
  const gain = m => position.board[m.to] === '.' ? 0 : VALUES[pieceType(position.board[m.to])];
  return list.sort((x, y) => gain(y) - gain(x));
}
function search(position, depth, alpha, beta) {
  const options = legalMoves(position);
  if (!options.length) return inCheck(position) ? -100000 - depth : 0;
  if (depth === 0) return position.turn * evaluate(position);
  for (const move of orderMoves(position, options)) {
    const score = -search(applyMove(position, move), depth - 1, -beta, -alpha);
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}
function chooseMove(position) {
  const options = orderMoves(position, legalMoves(position));
  // Easy: sering acak. Medium: 2 langkah. Hard: 3 langkah.
  if (level === 'easy' && Math.random() < .6) return options[Math.floor(Math.random() * options.length)];
  const depth = level === 'hard' ? 3 : level === 'medium' ? 2 : 1;
  const noise = level === 'hard' ? 4 : 30;
  let best = options[0], bestScore = -Infinity;
  for (const move of options) {
    const score = -search(applyMove(position, move), depth - 1, -Infinity, Infinity) + Math.random() * noise;
    if (score > bestScore) { bestScore = score; best = move; }
  }
  return best;
}
function computerTurn() {
  if (gameFinished || gameMode !== 'computer' || currentPosition().turn !== -1) return;
  const position = currentPosition();
  if (legalMoves(position).length) makeMove(chooseMove(position), true);
}
function showHint() {
  if (gameFinished) return;
  const position = currentPosition();
  const options = legalMoves(position);
  if (!options.length) return;
  let ranked = options.map(move => {
    const next = applyMove(position,move);
    let score = evaluate(next);
    if (inCheck(next,-position.turn)) score += position.turn * 25;
    if (position.board[move.to] !== '.') score += position.turn * VALUES[pieceType(position.board[move.to])] * .75;
    return {move,score:position.turn * score};
  }).sort((a,b) => b.score-a.score);
  const move = ranked[0].move;
  selected = move.from;
  legalTargets = options.filter(option => option.from === move.from);
  renderBoard();
  showToast(t('hintText').replace('{move}',squareName(move.from)+' → '+squareName(move.to)));
}
function createPgn() {
  let pgn = '[Event "Revaldi Chess"]\n[Site "Local"]\n[Date "' +
    new Date().toISOString().slice(0,10).replaceAll('-','.') + '"]\n[White "White"]\n[Black "' +
    (gameMode === 'computer' ? 'Computer' : 'Black') + '"]\n[Result "' +
    (getGameResult().result || '*') + '"]\n\n';
  for (let index = 0; index < moves.length; index++) {
    if (index % 2 === 0) pgn += (Math.floor(index/2)+1) + '. ';
    pgn += moves[index].san + ' ';
  }
  return pgn + (getGameResult().result || '*');
}
async function copyPgn() {
  try {
    await navigator.clipboard.writeText(createPgn());
    showToast(t('copied'));
  } catch (error) {
    showToast(t('copyFail'));
  }
}
function changeLanguage() {
  language = language === 'id' ? 'en' : 'id';
  $('#languageBtn').textContent = language.toUpperCase();
  document.documentElement.lang = language;
  document.querySelectorAll('[data-i18n]').forEach(element => {
    const value = t(element.dataset.i18n);
    if (element.tagName === 'OPTION') element.textContent = value;
    else if (value.includes('<br>') || value.includes('<em>')) element.innerHTML = value;
    else element.textContent = value;
  });
  render();
}
function flipBoard() {
  flipped = !flipped;
  renderBoard();
}
function resign() {
  if (gameFinished) return;
  if (!confirm(t('resignConfirm'))) return;
  gameFinished = true;
  const winner = gameMode === 'computer' || currentPosition().turn === 1 ? -1 : 1;
  window.onGameEnd?.(winner === 1 ? '1-0' : '0-1');
  $('#modalTitle').textContent = winner === 1 ? t('whiteWins') : t('blackWins');
  $('#modalText').textContent = (winner === 1 ? t('black') : t('white')) + ' ' + t('resigned');
  $('#modal').classList.remove('hidden');
  $('#statusBadge').textContent = t('finished');
}
function offerDraw() {
  if (gameFinished) return;
  if (confirm(t('drawConfirm'))) {
    gameFinished = true;
    $('#modalTitle').textContent = t('gameDraw');
    $('#modalText').textContent = t('drawAccepted');
    window.onGameEnd?.('1/2-1/2', true);
    $('#modal').classList.remove('hidden');
    $('#statusBadge').textContent = t('finished');
  } else showToast(t('drawOffered'));
}
function toggleTheme() {
  boardTheme = (boardTheme + 1) % 3;
  document.body.classList.toggle('board-blue',boardTheme === 1);
  document.body.classList.toggle('board-wood',boardTheme === 2);
  showToast(boardTheme === 0 ? 'Classic theme' : boardTheme === 1 ? 'Ocean theme' : 'Wood theme');
}
function updateClock() {
  if (gameFinished) return;
  const elapsed = Math.floor((Date.now()-startedAt)/1000);
  const minutes = String(Math.floor(elapsed/60)).padStart(2,'0');
  const seconds = String(elapsed%60).padStart(2,'0');
  $('#gameClock').textContent = minutes+':'+seconds;
}
function changeMode() {
  const value = $('#modeSelect').value;
  gameMode = value === 'local' ? 'local' : 'computer';
  level = value === 'local' ? 'easy' : value;
  $('#rival').hidden = gameMode !== 'local';
  startNewGame();
  $('#blackLabel').textContent = gameMode === 'computer' ? t('computer') : t('waiting');
}

$('#newGameBtn').addEventListener('click',startNewGame);
$('#modalNewBtn').addEventListener('click',startNewGame);
$('#undoBtn').addEventListener('click',undoMove);
$('#hintBtn').addEventListener('click',showHint);
$('#flipBtn').addEventListener('click',flipBoard);
$('#copyPgnBtn').addEventListener('click',copyPgn);
$('#languageBtn').addEventListener('click',changeLanguage);
$('#themeBtn').addEventListener('click',toggleTheme);
$('#soundBtn').addEventListener('click',() => {
  soundEnabled = !soundEnabled;
  $('#soundBtn').textContent = soundEnabled ? '♫' : '♪';
  showToast(soundEnabled ? 'Sound on' : 'Sound off');
});
$('#modeSelect').addEventListener('change',changeMode);
$('#resignBtn').addEventListener('click',resign);
$('#drawBtn').addEventListener('click',offerDraw);
$('#resetBtn').addEventListener('click',startNewGame);

startNewGame();
timerInterval = window.setInterval(updateClock,1000);
