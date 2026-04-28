import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { RotateCcw, Crown, AlertCircle, Cpu, User, Loader, Volume2, VolumeX } from 'lucide-react';

const PIECE_TYPES = {
  K: { name: '王', promotedName: null, canPromote: false, value: 10000 },
  R: { name: '飛', promotedName: '龍', canPromote: true, value: 1000 },
  B: { name: '角', promotedName: '馬', canPromote: true, value: 900 },
  G: { name: '金', promotedName: null, canPromote: false, value: 600 },
  S: { name: '銀', promotedName: '全', canPromote: true, value: 500 },
  N: { name: '桂', promotedName: '圭', canPromote: true, value: 400 },
  L: { name: '香', promotedName: '杏', canPromote: true, value: 300 },
  P: { name: '歩', promotedName: 'と', canPromote: true, value: 100 },
};
const PROMOTED_BONUS = { R: 200, B: 200, S: 100, N: 200, L: 200, P: 400 };

const createInitialBoard = () => {
  const board = Array(9).fill(null).map(() => Array(9).fill(null));
  board[0] = [
    { type: 'L', owner: 'gote', promoted: false }, { type: 'N', owner: 'gote', promoted: false },
    { type: 'S', owner: 'gote', promoted: false }, { type: 'G', owner: 'gote', promoted: false },
    { type: 'K', owner: 'gote', promoted: false }, { type: 'G', owner: 'gote', promoted: false },
    { type: 'S', owner: 'gote', promoted: false }, { type: 'N', owner: 'gote', promoted: false },
    { type: 'L', owner: 'gote', promoted: false },
  ];
  board[1][1] = { type: 'R', owner: 'gote', promoted: false };
  board[1][7] = { type: 'B', owner: 'gote', promoted: false };
  for (let i = 0; i < 9; i++) board[2][i] = { type: 'P', owner: 'gote', promoted: false };
  for (let i = 0; i < 9; i++) board[6][i] = { type: 'P', owner: 'sente', promoted: false };
  board[7][1] = { type: 'B', owner: 'sente', promoted: false };
  board[7][7] = { type: 'R', owner: 'sente', promoted: false };
  board[8] = [
    { type: 'L', owner: 'sente', promoted: false }, { type: 'N', owner: 'sente', promoted: false },
    { type: 'S', owner: 'sente', promoted: false }, { type: 'G', owner: 'sente', promoted: false },
    { type: 'K', owner: 'sente', promoted: false }, { type: 'G', owner: 'sente', promoted: false },
    { type: 'S', owner: 'sente', promoted: false }, { type: 'N', owner: 'sente', promoted: false },
    { type: 'L', owner: 'sente', promoted: false },
  ];
  return board;
};

const getPieceMoves = (piece, row, col, board) => {
  const moves = [];
  const dir = piece.owner === 'sente' ? -1 : 1;
  const { type, promoted } = piece;

  const addMove = (r, c) => {
    if (r < 0 || r > 8 || c < 0 || c > 8) return false;
    const target = board[r][c];
    if (target && target.owner === piece.owner) return false;
    moves.push([r, c]);
    return !target;
  };

  const addRay = (dr, dc) => {
    let r = row + dr, c = col + dc;
    while (r >= 0 && r <= 8 && c >= 0 && c <= 8) {
      const target = board[r][c];
      if (target && target.owner === piece.owner) break;
      moves.push([r, c]);
      if (target) break;
      r += dr; c += dc;
    }
  };

  const goldMoves = () => {
    [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,0]].forEach(([dr,dc]) => {
      addMove(row + dr * dir, col + dc);
    });
  };

  if (promoted && (type === 'S' || type === 'N' || type === 'L' || type === 'P')) {
    goldMoves();
    return moves;
  }

  switch (type) {
    case 'K':
      [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr,dc]) => addMove(row+dr, col+dc));
      break;
    case 'R':
      addRay(-1,0); addRay(1,0); addRay(0,-1); addRay(0,1);
      if (promoted) [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([dr,dc]) => addMove(row+dr, col+dc));
      break;
    case 'B':
      addRay(-1,-1); addRay(-1,1); addRay(1,-1); addRay(1,1);
      if (promoted) [[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc]) => addMove(row+dr, col+dc));
      break;
    case 'G': goldMoves(); break;
    case 'S':
      [[-1,-1],[-1,0],[-1,1],[1,-1],[1,1]].forEach(([dr,dc]) => addMove(row + dr * dir, col + dc));
      break;
    case 'N':
      [[-2,-1],[-2,1]].forEach(([dr,dc]) => addMove(row + dr * dir, col + dc));
      break;
    case 'L': {
      let r = row + dir;
      while (r >= 0 && r <= 8) {
        const target = board[r][col];
        if (target && target.owner === piece.owner) break;
        moves.push([r, col]);
        if (target) break;
        r += dir;
      }
      break;
    }
    case 'P': addMove(row + dir, col); break;
  }
  return moves;
};

const getDropMoves = (pieceType, owner, board) => {
  const moves = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c]) continue;
      if (pieceType === 'P' || pieceType === 'L') {
        if (owner === 'sente' && r === 0) continue;
        if (owner === 'gote' && r === 8) continue;
      }
      if (pieceType === 'N') {
        if (owner === 'sente' && r <= 1) continue;
        if (owner === 'gote' && r >= 7) continue;
      }
      if (pieceType === 'P') {
        let nifu = false;
        for (let rr = 0; rr < 9; rr++) {
          const p = board[rr][c];
          if (p && p.type === 'P' && !p.promoted && p.owner === owner) { nifu = true; break; }
        }
        if (nifu) continue;
      }
      moves.push([r, c]);
    }
  }
  return moves;
};

const inPromotionZone = (row, owner) => owner === 'sente' ? row <= 2 : row >= 6;

const mustPromote = (piece, toRow) => {
  const { type, owner } = piece;
  if (type === 'P' || type === 'L') {
    if (owner === 'sente' && toRow === 0) return true;
    if (owner === 'gote' && toRow === 8) return true;
  }
  if (type === 'N') {
    if (owner === 'sente' && toRow <= 1) return true;
    if (owner === 'gote' && toRow >= 7) return true;
  }
  return false;
};

// 王手判定: defender側の王にattacker側の駒が利いていればtrue
const isInCheck = (board, defenderOwner) => {
  let kingPos = null;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (p && p.type === 'K' && p.owner === defenderOwner) {
        kingPos = [r, c];
      }
    }
  }
  if (!kingPos) return false;
  const attacker = defenderOwner === 'sente' ? 'gote' : 'sente';
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p || p.owner !== attacker) continue;
      const moves = getPieceMoves(p, r, c, board);
      if (moves.some(([mr, mc]) => mr === kingPos[0] && mc === kingPos[1])) {
        return true;
      }
    }
  }
  return false;
};

// AI評価
const evaluateBoard = (board, hands, aiOwner) => {
  let score = 0;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p) continue;
      let v = PIECE_TYPES[p.type].value;
      if (p.promoted && PROMOTED_BONUS[p.type]) v += PROMOTED_BONUS[p.type];
      if (p.type === 'P' && !p.promoted) {
        v += p.owner === 'sente' ? (8 - r) * 5 : r * 5;
      }
      v += (4 - Math.abs(4 - c)) * 2;
      score += p.owner === aiOwner ? v : -v;
    }
  }
  hands.sente.forEach(t => {
    const v = PIECE_TYPES[t].value * 0.9;
    score += aiOwner === 'sente' ? v : -v;
  });
  hands.gote.forEach(t => {
    const v = PIECE_TYPES[t].value * 0.9;
    score += aiOwner === 'gote' ? v : -v;
  });
  return score;
};

const generateAllMoves = (board, hands, owner) => {
  const moves = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p || p.owner !== owner) continue;
      const dests = getPieceMoves(p, r, c, board);
      for (const [tr, tc] of dests) {
        const def = PIECE_TYPES[p.type];
        const canPromote = def.canPromote && !p.promoted &&
          (inPromotionZone(r, owner) || inPromotionZone(tr, owner));
        const must = mustPromote(p, tr);
        if (must) {
          moves.push({ kind: 'move', from: [r, c], to: [tr, tc], promote: true });
        } else if (canPromote) {
          moves.push({ kind: 'move', from: [r, c], to: [tr, tc], promote: true });
          moves.push({ kind: 'move', from: [r, c], to: [tr, tc], promote: false });
        } else {
          moves.push({ kind: 'move', from: [r, c], to: [tr, tc], promote: false });
        }
      }
    }
  }
  const uniquePieces = [...new Set(hands[owner])];
  for (const t of uniquePieces) {
    const dests = getDropMoves(t, owner, board);
    for (const [tr, tc] of dests) {
      moves.push({ kind: 'drop', piece: t, to: [tr, tc] });
    }
  }
  return moves;
};

const applyMove = (board, hands, owner, move) => {
  const newBoard = board.map(row => [...row]);
  const newHands = { sente: [...hands.sente], gote: [...hands.gote] };
  let kingCaptured = false;

  if (move.kind === 'move') {
    const [fr, fc] = move.from;
    const [tr, tc] = move.to;
    const piece = newBoard[fr][fc];
    const captured = newBoard[tr][tc];
    if (captured) {
      if (captured.type === 'K') kingCaptured = true;
      newHands[owner].push(captured.type);
    }
    newBoard[tr][tc] = { ...piece, promoted: piece.promoted || move.promote };
    newBoard[fr][fc] = null;
  } else {
    const [tr, tc] = move.to;
    newBoard[tr][tc] = { type: move.piece, owner, promoted: false };
    const idx = newHands[owner].indexOf(move.piece);
    newHands[owner].splice(idx, 1);
  }
  return { board: newBoard, hands: newHands, kingCaptured };
};

const search = (board, hands, owner, aiOwner, depth, alpha, beta) => {
  if (depth === 0) {
    return { score: evaluateBoard(board, hands, aiOwner) };
  }
  const moves = generateAllMoves(board, hands, owner);
  if (moves.length === 0) {
    return { score: owner === aiOwner ? -50000 : 50000 };
  }

  moves.sort((a, b) => {
    const va = a.kind === 'move' && board[a.to[0]][a.to[1]] ? PIECE_TYPES[board[a.to[0]][a.to[1]].type].value : 0;
    const vb = b.kind === 'move' && board[b.to[0]][b.to[1]] ? PIECE_TYPES[board[b.to[0]][b.to[1]].type].value : 0;
    return vb - va;
  });

  let bestMove = null;
  if (owner === aiOwner) {
    let best = -Infinity;
    for (const move of moves) {
      const { board: nb, hands: nh, kingCaptured } = applyMove(board, hands, owner, move);
      let score;
      if (kingCaptured) score = 50000 - (10 - depth);
      else score = search(nb, nh, owner === 'sente' ? 'gote' : 'sente', aiOwner, depth - 1, alpha, beta).score;
      if (score > best) { best = score; bestMove = move; }
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return { score: best, move: bestMove };
  } else {
    let best = Infinity;
    for (const move of moves) {
      const { board: nb, hands: nh, kingCaptured } = applyMove(board, hands, owner, move);
      let score;
      if (kingCaptured) score = -50000 + (10 - depth);
      else score = search(nb, nh, owner === 'sente' ? 'gote' : 'sente', aiOwner, depth - 1, alpha, beta).score;
      if (score < best) { best = score; bestMove = move; }
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return { score: best, move: bestMove };
  }
};

const chooseAIMove = (board, hands, aiOwner, difficulty) => {
  const moves = generateAllMoves(board, hands, aiOwner);
  if (moves.length === 0) return null;

  if (difficulty === 'beginner') {
    const captureMoves = moves.filter(m => m.kind === 'move' && board[m.to[0]][m.to[1]]);
    if (captureMoves.length > 0 && Math.random() < 0.6) {
      captureMoves.sort((a, b) => 
        PIECE_TYPES[board[b.to[0]][b.to[1]].type].value - PIECE_TYPES[board[a.to[0]][a.to[1]].type].value
      );
      return captureMoves[0];
    }
    return moves[Math.floor(Math.random() * moves.length)];
  }

  if (difficulty === 'intermediate') {
    const result = search(board, hands, aiOwner, aiOwner, 2, -Infinity, Infinity);
    return result.move || moves[0];
  }

  const result = search(board, hands, aiOwner, aiOwner, 3, -Infinity, Infinity);
  return result.move || moves[0];
};

// ========== 和風BGM (太鼓・ビート強化版) ==========
class JapaneseBGM {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.scheduleId = null;
    this.nextNoteTime = 0;
    this.currentBeat = 0;
    // 都節音階
    this.scale = [
      146.83, 164.81, 174.61, 220.00, 233.08,
      293.66, 329.63, 349.23, 440.00, 466.16,
      587.33, 659.25, 698.46,
    ];
    this.bassNotes = [73.42, 87.31, 110.00, 65.41]; // D2, F2, A2, C2
    this.melodyPatterns = [
      [7, -1, 8, 9, -1, 7, 6, -1, 5, 6, 7, -1, 9, -1, -1, -1],
      [9, 8, 7, 6, 7, -1, 5, 4, 5, 6, 7, 8, 9, 10, -1, -1],
      [10, -1, 9, -1, 7, -1, 6, -1, 5, 6, 7, -1, 6, 5, 4, -1],
      [7, 9, 10, 9, 7, 6, 7, 9, 5, 4, 5, 7, 9, 10, -1, -1],
    ];
    this.currentPattern = 0;
  }

  async init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.22;
    
    // 軽いリバーブ
    const delay = this.ctx.createDelay();
    delay.delayTime.value = 0.18;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.2;
    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.25;
    this.masterGain.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wetGain);
    wetGain.connect(this.ctx.destination);
    this.masterGain.connect(this.ctx.destination);
  }

  // 琴・尺八風の旋律
  playKoto(freq, time, duration, volume = 1) {
    if (!this.ctx) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    
    osc1.type = 'triangle';
    osc1.frequency.value = freq;
    osc2.type = 'sine';
    osc2.frequency.value = freq * 2;
    
    filter.type = 'lowpass';
    filter.frequency.value = freq * 4;
    filter.Q.value = 2;
    
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.4 * volume, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.15 * volume, time + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    
    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.value = 0.3;
    
    osc1.connect(gain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(gain);
    gain.connect(filter);
    filter.connect(this.masterGain);
    
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.1);
    osc2.stop(time + duration + 0.1);
  }

  // 太鼓（ドンッ系の低音打撃音）
  playTaiko(time, volume = 1, pitch = 60) {
    if (!this.ctx) return;
    // 低周波トーン部分
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch * 2, time);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.5, time + 0.15);
    
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.7 * volume, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
    
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.35);
    
    // ノイズ部分（アタック感）
    const bufferSize = this.ctx.sampleRate * 0.1;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 200;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.4 * volume, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
    
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(time);
  }

  // 締太鼓（カッ系の高音打撃音）
  playShimedaiko(time, volume = 1) {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.05;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1500;
    filter.Q.value = 3;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.5 * volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(time);
  }

  // ベース（低音持続）
  playBass(freq, time, duration) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    filter.type = 'lowpass';
    filter.frequency.value = 250;
    filter.Q.value = 1;
    
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.18, time + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    
    osc.connect(gain);
    gain.connect(filter);
    filter.connect(this.masterGain);
    
    osc.start(time);
    osc.stop(time + duration + 0.1);
  }

  scheduler() {
    if (!this.isPlaying) return;
    const lookAhead = 0.15;
    const beatDuration = 0.32; // BPM ~187 (16分音符想定で速め・煽る感じ)
    
    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      const beat = this.currentBeat;
      const inBar = beat % 16; // 16分音符 × 16 = 1小節
      const pattern = this.melodyPatterns[this.currentPattern];
      
      // ===== 太鼓パターン (煽る感じのドンドコ) =====
      // 大太鼓: 1拍目と3拍目（4分音符の表）= inBar 0, 8
      if (inBar === 0) this.playTaiko(this.nextNoteTime, 1.0, 55);
      if (inBar === 8) this.playTaiko(this.nextNoteTime, 0.85, 55);
      // 追い込み: 2拍目裏、4拍目裏に低音
      if (inBar === 6) this.playTaiko(this.nextNoteTime, 0.6, 65);
      if (inBar === 14) this.playTaiko(this.nextNoteTime, 0.7, 65);
      // 16ビートのキック感（細かい刻み・ランダム性あり）
      if (inBar === 10 || inBar === 11) this.playTaiko(this.nextNoteTime, 0.45, 70);
      
      // 締太鼓: 8分音符の裏拍 = inBar 2, 6, 10, 14（カッカッカッカッ）
      if (inBar % 4 === 2) this.playShimedaiko(this.nextNoteTime, 0.75);
      // さらに16分の細かい刻み（小節後半で煽る）
      if (inBar === 13 || inBar === 15) this.playShimedaiko(this.nextNoteTime, 0.55);
      
      // ===== 旋律 =====
      const idx = pattern[inBar];
      if (idx >= 0 && idx < this.scale.length) {
        const vol = inBar % 4 === 0 ? 1.0 : 0.65;
        this.playKoto(this.scale[idx], this.nextNoteTime, beatDuration * 3, vol);
      }
      
      // ===== ベース (1拍目で低音持続) =====
      if (inBar === 0) {
        const bassIdx = Math.floor(beat / 16) % this.bassNotes.length;
        this.playBass(this.bassNotes[bassIdx], this.nextNoteTime, beatDuration * 14);
      }
      // ベース刻み（8分裏で短く）
      if (inBar === 8) {
        const bassIdx = Math.floor(beat / 16) % this.bassNotes.length;
        this.playBass(this.bassNotes[bassIdx] * 1.5, this.nextNoteTime, beatDuration * 6);
      }
      
      this.nextNoteTime += beatDuration;
      this.currentBeat++;
      
      // パターン切替（2小節ごと）
      if (this.currentBeat % 32 === 0) {
        this.currentPattern = (this.currentPattern + 1) % this.melodyPatterns.length;
      }
    }
    
    this.scheduleId = setTimeout(() => this.scheduler(), 25);
  }

  // 王手SE: 鋭い太鼓連打 + 余韻
  playCheckSE() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // ドンドンッ
    this.playTaiko(t, 1.5, 50);
    this.playTaiko(t + 0.12, 1.4, 55);
    this.playTaiko(t + 0.22, 1.6, 45);
    // 締太鼓のロール
    for (let i = 0; i < 6; i++) {
      this.playShimedaiko(t + 0.3 + i * 0.04, 1.0);
    }
    // 余韻のシンバル風
    if (this.ctx) {
      const bufferSize = this.ctx.sampleRate * 0.8;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 4000;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.3, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(t);
    }
  }

  async start() {
    await this.init();
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.currentBeat = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
    this.masterGain.gain.linearRampToValueAtTime(0.22, this.ctx.currentTime + 1.2);
    this.scheduler();
  }

  stop() {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.scheduleId) {
      clearTimeout(this.scheduleId);
      this.scheduleId = null;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, this.ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.4);
    }
  }
}

// 王手の音声合成（SpeechSynthesis）
const speakOute = () => {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance('王手！');
    u.lang = 'ja-JP';
    u.rate = 1.05;
    u.pitch = 0.85;
    u.volume = 1.0;
    // 日本語の声を選択
    const voices = window.speechSynthesis.getVoices();
    const ja = voices.find(v => v.lang === 'ja-JP') || voices.find(v => v.lang.startsWith('ja'));
    if (ja) u.voice = ja;
    window.speechSynthesis.speak(u);
  } catch (e) {
    // 失敗しても無視
  }
};

// ========== UI ==========
const Piece = ({ piece, isSelected, isLastMove, flipped, isCheckedKing }) => {
  if (!piece) return null;
  const def = PIECE_TYPES[piece.type];
  const label = piece.promoted ? def.promotedName : def.name;
  const shouldRotate = (piece.owner === 'gote') !== flipped;
  
  return (
    <div className={`relative flex items-center justify-center w-full h-full transition-all duration-200 ${isSelected ? 'scale-110' : ''}`}
      style={{ transform: shouldRotate ? 'rotate(180deg)' : 'none' }}>
      <div className={`flex items-center justify-center font-bold select-none ${piece.promoted ? 'text-red-700' : 'text-stone-900'}`}
        style={{
          width: '88%', height: '88%',
          background: 'linear-gradient(135deg, #f5deb3 0%, #d4a574 100%)',
          clipPath: 'polygon(50% 0%, 85% 18%, 100% 100%, 0% 100%, 15% 18%)',
          fontSize: 'clamp(0.7rem, 2.5vw, 1.4rem)',
          fontFamily: '"Noto Serif JP", serif',
          boxShadow: isSelected ? '0 0 0 3px #dc2626, 0 4px 8px rgba(0,0,0,0.3)' 
            : isCheckedKing ? '0 0 0 3px #fbbf24, 0 0 12px rgba(251, 191, 36, 0.8)'
            : '0 2px 4px rgba(0,0,0,0.25)',
          animation: isCheckedKing ? 'checkPulse 0.8s ease-in-out infinite' : 'none',
        }}>
        {label}
      </div>
      {isLastMove && (
        <div className="absolute inset-0 pointer-events-none" style={{ boxShadow: 'inset 0 0 0 2px rgba(220, 38, 38, 0.6)' }} />
      )}
    </div>
  );
};

const SoundToggle = ({ muted, onToggle }) => (
  <button onClick={onToggle}
    className="flex items-center gap-1 px-3 py-1 text-xs text-amber-100 border border-amber-700/50 rounded hover:bg-amber-900/30 transition">
    {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
    <span>{muted ? '消音' : 'BGM'}</span>
  </button>
);

const SetupScreen = ({ onStart, muted, onToggleMute }) => {
  const [difficulty, setDifficulty] = useState(null);
  const [playerSide, setPlayerSide] = useState(null);
  const canStart = difficulty && playerSide;

  const difficulties = [
    { id: 'beginner', label: '初心者', desc: 'ランダム寄りの手を指します' },
    { id: 'intermediate', label: '中級者', desc: '2手先を読みます' },
    { id: 'advanced', label: '上級者', desc: '3手先を読みます (思考に少し時間がかかります)' },
  ];

  return (
    <div className="min-h-screen w-full p-4 flex flex-col items-center justify-center" style={{
      background: 'radial-gradient(ellipse at top, #2a1810 0%, #0f0807 100%)',
      fontFamily: '"Noto Serif JP", "Yu Mincho", serif',
    }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@400;700;900&family=Shippori+Mincho:wght@600;800&display=swap');`}</style>
      
      <div className="w-full max-w-md relative">
        <div className="absolute top-0 right-0">
          <SoundToggle muted={muted} onToggle={onToggleMute} />
        </div>

        <div className="text-center mb-8">
          <h1 className="text-5xl font-black text-amber-100 tracking-[0.3em]" style={{ fontFamily: '"Shippori Mincho", serif' }}>将 棋</h1>
          <div className="h-px bg-gradient-to-r from-transparent via-amber-700 to-transparent my-3" />
          <p className="text-xs text-amber-200/60 tracking-widest">対局開始の準備</p>
        </div>

        <div className="mb-6">
          <h2 className="text-amber-100 text-sm tracking-widest mb-3 flex items-center gap-2">
            <Cpu size={14} /> 相手の強さ
          </h2>
          <div className="space-y-2">
            {difficulties.map(d => (
              <button key={d.id} onClick={() => setDifficulty(d.id)}
                className={`w-full p-4 rounded-lg text-left transition-all border-2 ${
                  difficulty === d.id ? 'border-amber-400 scale-[1.02]' : 'border-amber-900/40 hover:border-amber-700'
                }`}
                style={{ background: difficulty === d.id ? 'rgba(180,83,9,0.4)' : 'rgba(40,25,15,0.6)' }}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-amber-50 font-bold text-lg">{d.label}</div>
                    <div className="text-amber-200/50 text-xs mt-1">{d.desc}</div>
                  </div>
                  {difficulty === d.id && <div className="w-3 h-3 rounded-full bg-amber-400 flex-shrink-0 ml-2" />}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="mb-8">
          <h2 className="text-amber-100 text-sm tracking-widest mb-3 flex items-center gap-2">
            <User size={14} /> 手番選択
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setPlayerSide('sente')}
              className={`p-4 rounded-lg transition-all border-2 ${
                playerSide === 'sente' ? 'border-amber-400 scale-[1.02]' : 'border-amber-900/40 hover:border-amber-700'
              }`}
              style={{ background: playerSide === 'sente' ? 'rgba(180,83,9,0.4)' : 'rgba(40,25,15,0.6)' }}>
              <div className="text-2xl mb-1">☗</div>
              <div className="text-amber-50 font-bold">先手</div>
              <div className="text-amber-200/50 text-xs">あなたが先</div>
            </button>
            <button onClick={() => setPlayerSide('gote')}
              className={`p-4 rounded-lg transition-all border-2 ${
                playerSide === 'gote' ? 'border-amber-400 scale-[1.02]' : 'border-amber-900/40 hover:border-amber-700'
              }`}
              style={{ background: playerSide === 'gote' ? 'rgba(180,83,9,0.4)' : 'rgba(40,25,15,0.6)' }}>
              <div className="text-2xl mb-1">☖</div>
              <div className="text-amber-50 font-bold">後手</div>
              <div className="text-amber-200/50 text-xs">CPUが先</div>
            </button>
          </div>
        </div>

        <button onClick={() => canStart && onStart(difficulty, playerSide)}
          disabled={!canStart}
          className={`w-full py-4 rounded-lg font-black text-lg tracking-[0.3em] transition-all ${
            canStart ? 'bg-gradient-to-r from-amber-600 to-amber-700 text-stone-900 hover:from-amber-500 hover:to-amber-600 shadow-lg' : 'bg-stone-800 text-stone-600 cursor-not-allowed'
          }`}>
          対 局 開 始
        </button>
      </div>
    </div>
  );
};

// 王手バナー
const CheckBanner = ({ show }) => {
  if (!show) return null;
  return (
    <div className="fixed inset-0 pointer-events-none z-40 flex items-center justify-center">
      <div className="relative" style={{ animation: 'checkBanner 1.6s ease-out forwards' }}>
        {/* 背景の赤い閃光 */}
        <div className="absolute inset-0 -m-20 rounded-full" style={{
          background: 'radial-gradient(circle, rgba(220,38,38,0.5) 0%, transparent 70%)',
          animation: 'flashGlow 1.6s ease-out forwards',
        }} />
        <div className="relative px-12 py-6 text-center">
          <div className="text-9xl font-black tracking-[0.2em]" style={{
            fontFamily: '"Shippori Mincho", serif',
            background: 'linear-gradient(180deg, #fbbf24 0%, #dc2626 60%, #7f1d1d 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            textShadow: '0 0 40px rgba(220,38,38,0.8)',
            filter: 'drop-shadow(0 0 20px rgba(251,191,36,0.6))',
          }}>
            王手
          </div>
          <div className="text-3xl font-black text-amber-300 tracking-widest mt-2" style={{
            fontFamily: '"Shippori Mincho", serif',
            textShadow: '0 0 20px rgba(220,38,38,1), 0 4px 8px rgba(0,0,0,0.8)',
          }}>
            ！
          </div>
        </div>
      </div>
    </div>
  );
};

export default function Shogi() {
  const [phase, setPhase] = useState('setup');
  const [difficulty, setDifficulty] = useState('beginner');
  const [playerSide, setPlayerSide] = useState('sente');
  const aiSide = playerSide === 'sente' ? 'gote' : 'sente';

  const [board, setBoard] = useState(createInitialBoard);
  const [currentPlayer, setCurrentPlayer] = useState('sente');
  const [selected, setSelected] = useState(null);
  const [hands, setHands] = useState({ sente: [], gote: [] });
  const [lastMove, setLastMove] = useState(null);
  const [promotionPrompt, setPromotionPrompt] = useState(null);
  const [gameOver, setGameOver] = useState(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [checkBanner, setCheckBanner] = useState(false);
  const [checkedKingPos, setCheckedKingPos] = useState(null);
  
  const bgmRef = useRef(null);
  const userInteractedRef = useRef(false);
  const checkTimerRef = useRef(null);

  const flipped = playerSide === 'gote';

  useEffect(() => {
    if (!bgmRef.current) bgmRef.current = new JapaneseBGM();
    // SpeechSynthesis voice の事前読み込み
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.getVoices();
    }
    return () => {
      if (bgmRef.current) bgmRef.current.stop();
      if (checkTimerRef.current) clearTimeout(checkTimerRef.current);
    };
  }, []);

  const ensureBgm = useCallback(async () => {
    if (muted) return;
    if (!bgmRef.current) return;
    if (!userInteractedRef.current) {
      userInteractedRef.current = true;
    }
    await bgmRef.current.start();
  }, [muted]);

  useEffect(() => {
    if (muted) {
      bgmRef.current?.stop();
    } else if (userInteractedRef.current && phase === 'play' && !gameOver) {
      bgmRef.current?.start();
    } else if (userInteractedRef.current && phase === 'setup') {
      bgmRef.current?.start();
    }
  }, [muted, phase, gameOver]);

  useEffect(() => {
    if (gameOver) {
      bgmRef.current?.stop();
    }
  }, [gameOver]);

  const toggleMute = () => {
    setMuted(m => !m);
    if (!userInteractedRef.current) userInteractedRef.current = true;
  };

  const startGame = (diff, side) => {
    setDifficulty(diff);
    setPlayerSide(side);
    setBoard(createInitialBoard());
    setCurrentPlayer('sente');
    setSelected(null);
    setHands({ sente: [], gote: [] });
    setLastMove(null);
    setPromotionPrompt(null);
    setGameOver(null);
    setCheckBanner(false);
    setCheckedKingPos(null);
    setPhase('play');
    ensureBgm();
  };

  const validMoves = useMemo(() => {
    if (!selected) return [];
    if (selected.type === 'board') {
      const piece = board[selected.row][selected.col];
      if (!piece) return [];
      return getPieceMoves(piece, selected.row, selected.col, board);
    }
    return getDropMoves(selected.piece, selected.owner, board);
  }, [selected, board]);

  const isValidMoveTarget = (r, c) => validMoves.some(([mr, mc]) => mr === r && mc === c);

  // 王手検知 & 演出
  const triggerCheck = useCallback((kingOwner, newBoard) => {
    // 王の位置を探す
    let pos = null;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const p = newBoard[r][c];
        if (p && p.type === 'K' && p.owner === kingOwner) pos = [r, c];
      }
    }
    setCheckedKingPos(pos);
    setCheckBanner(true);
    if (!muted) {
      bgmRef.current?.playCheckSE();
      // バナー表示の少し後に音声（声と効果音が被らないよう）
      setTimeout(() => speakOute(), 200);
    }
    if (checkTimerRef.current) clearTimeout(checkTimerRef.current);
    checkTimerRef.current = setTimeout(() => setCheckBanner(false), 1600);
  }, [muted]);

  const performMove = useCallback((move, byOwner) => {
    const { board: nb, hands: nh, kingCaptured } = applyMove(board, hands, byOwner, move);
    setBoard(nb);
    setHands(nh);
    setLastMove({ from: move.kind === 'move' ? move.from : null, to: move.to });
    if (kingCaptured) {
      setGameOver(byOwner);
      setCheckedKingPos(null);
    } else {
      const opponent = byOwner === 'sente' ? 'gote' : 'sente';
      // 王手か判定
      if (isInCheck(nb, opponent)) {
        triggerCheck(opponent, nb);
      } else {
        setCheckedKingPos(null);
      }
      setCurrentPlayer(opponent);
    }
    setSelected(null);
    setPromotionPrompt(null);
  }, [board, hands, triggerCheck]);

  useEffect(() => {
    if (phase !== 'play' || gameOver || currentPlayer !== aiSide) return;
    setAiThinking(true);
    const timer = setTimeout(() => {
      const move = chooseAIMove(board, hands, aiSide, difficulty);
      if (move) performMove(move, aiSide);
      setAiThinking(false);
    }, 600);
    return () => { clearTimeout(timer); setAiThinking(false); };
  }, [currentPlayer, phase, gameOver, aiSide, board, hands, difficulty, performMove]);

  const handleSquareClick = (r, c) => {
    if (gameOver || aiThinking || currentPlayer !== playerSide) return;
    ensureBgm();
    const piece = board[r][c];

    if (selected) {
      if (selected.type === 'board') {
        if (selected.row === r && selected.col === c) { setSelected(null); return; }
        if (isValidMoveTarget(r, c)) {
          const movingPiece = board[selected.row][selected.col];
          const def = PIECE_TYPES[movingPiece.type];
          const canPromoteNow = def.canPromote && !movingPiece.promoted &&
            (inPromotionZone(selected.row, movingPiece.owner) || inPromotionZone(r, movingPiece.owner));
          if (mustPromote(movingPiece, r)) {
            performMove({ kind: 'move', from: [selected.row, selected.col], to: [r, c], promote: true }, playerSide);
          } else if (canPromoteNow) {
            setPromotionPrompt({ from: [selected.row, selected.col], to: [r, c] });
          } else {
            performMove({ kind: 'move', from: [selected.row, selected.col], to: [r, c], promote: false }, playerSide);
          }
          return;
        }
      } else if (selected.type === 'hand') {
        if (isValidMoveTarget(r, c)) {
          performMove({ kind: 'drop', piece: selected.piece, to: [r, c] }, playerSide);
          return;
        }
      }
    }
    if (piece && piece.owner === playerSide) {
      setSelected({ type: 'board', row: r, col: c });
    } else {
      setSelected(null);
    }
  };

  const handleHandClick = (owner, pieceType) => {
    if (gameOver || aiThinking) return;
    if (owner !== playerSide || currentPlayer !== playerSide) return;
    ensureBgm();
    if (selected && selected.type === 'hand' && selected.piece === pieceType && selected.owner === owner) {
      setSelected(null);
    } else {
      setSelected({ type: 'hand', piece: pieceType, owner });
    }
  };

  const renderHand = (owner) => {
    const counts = {};
    hands[owner].forEach(p => { counts[p] = (counts[p] || 0) + 1; });
    const order = ['R', 'B', 'G', 'S', 'N', 'L', 'P'];
    const pieces = order.filter(t => counts[t]);
    const isPlayer = owner === playerSide;
    const label = isPlayer ? 'あなた' : 'CPU';
    const mark = owner === 'sente' ? '☗' : '☖';
    const shouldRotateLabel = !isPlayer;
    
    return (
      <div className={`flex flex-wrap gap-2 p-3 rounded-lg min-h-[60px] items-center ${
        currentPlayer === owner ? 'bg-amber-100/50 ring-2 ring-red-700/40' : 'bg-stone-200/30'
      }`}>
        <span className="text-xs font-serif text-stone-700 mr-1 tracking-widest">
          {mark} {label}{owner === aiSide && aiThinking ? ' 思考中…' : ''}
        </span>
        {pieces.length === 0 && <span className="text-xs text-stone-400 italic">なし</span>}
        {pieces.map(t => {
          const isSel = selected && selected.type === 'hand' && selected.piece === t && selected.owner === owner;
          const canClick = isPlayer && currentPlayer === playerSide && !aiThinking;
          return (
            <button key={t} onClick={() => handleHandClick(owner, t)}
              disabled={!canClick}
              className={`relative w-10 h-11 flex items-center justify-center transition-all ${
                isSel ? 'scale-110 -translate-y-1' : canClick ? 'hover:scale-105' : ''
              }`}
              style={{
                background: 'linear-gradient(135deg, #f5deb3 0%, #d4a574 100%)',
                clipPath: 'polygon(50% 0%, 85% 18%, 100% 100%, 0% 100%, 15% 18%)',
                transform: `${isSel ? 'translateY(-4px) scale(1.1)' : ''} ${shouldRotateLabel ? 'rotate(180deg)' : ''}`,
                boxShadow: isSel ? '0 0 0 2px #dc2626, 0 4px 8px rgba(0,0,0,0.3)' : '0 2px 4px rgba(0,0,0,0.25)',
                fontFamily: '"Noto Serif JP", serif',
                opacity: canClick ? 1 : 0.85,
              }}>
              <span className="font-bold text-stone-900">{PIECE_TYPES[t].name}</span>
              {counts[t] > 1 && (
                <span className="absolute -top-1 -right-1 bg-red-700 text-white text-[10px] rounded-full w-5 h-5 flex items-center justify-center font-bold"
                  style={{ transform: shouldRotateLabel ? 'rotate(180deg)' : 'none' }}>
                  {counts[t]}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  if (phase === 'setup') {
    return <SetupScreen onStart={startGame} muted={muted} onToggleMute={toggleMute} />;
  }

  const displayBoard = flipped ? [...board].reverse().map(row => [...row].reverse()) : board;
  const toRealCoord = (dr, dc) => flipped ? [8 - dr, 8 - dc] : [dr, dc];

  const turnLabel = gameOver
    ? `${gameOver === playerSide ? 'あなた' : 'CPU'}の勝ち`
    : currentPlayer === playerSide ? 'あなたの番' : 'CPUの番';

  return (
    <div className="min-h-screen w-full p-4 flex flex-col items-center" style={{
      background: 'radial-gradient(ellipse at top, #2a1810 0%, #0f0807 100%)',
      fontFamily: '"Noto Serif JP", "Yu Mincho", serif',
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@400;700;900&family=Shippori+Mincho:wght@600;800&display=swap');
        @keyframes checkBanner {
          0% { transform: scale(0.3) rotate(-8deg); opacity: 0; }
          15% { transform: scale(1.3) rotate(2deg); opacity: 1; }
          25% { transform: scale(1) rotate(0); opacity: 1; }
          75% { transform: scale(1) rotate(0); opacity: 1; }
          100% { transform: scale(1.1) rotate(0); opacity: 0; }
        }
        @keyframes flashGlow {
          0% { opacity: 0; transform: scale(0.5); }
          20% { opacity: 1; transform: scale(1.2); }
          100% { opacity: 0; transform: scale(1.5); }
        }
        @keyframes checkPulse {
          0%, 100% { filter: brightness(1); }
          50% { filter: brightness(1.3) drop-shadow(0 0 8px #fbbf24); }
        }
      `}</style>

      <div className="w-full max-w-2xl">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 text-center">
            <h1 className="text-3xl font-black text-amber-100 tracking-[0.3em]" style={{ fontFamily: '"Shippori Mincho", serif' }}>将 棋</h1>
            <p className="text-[10px] text-amber-200/50 tracking-widest mt-1">
              vs {difficulty === 'beginner' ? '初心者' : difficulty === 'intermediate' ? '中級者' : '上級者'} · あなたは{playerSide === 'sente' ? '先手' : '後手'}
            </p>
          </div>
          <SoundToggle muted={muted} onToggle={toggleMute} />
        </div>

        {renderHand(aiSide)}

        <div className="flex items-center justify-between my-3 px-2">
          <div className="text-amber-100/80 text-sm flex items-center gap-2">
            {aiThinking && <Loader size={14} className="animate-spin" />}
            {gameOver ? (
              <span className="flex items-center gap-2 text-yellow-300 font-bold">
                <Crown size={16} />{turnLabel}！
              </span>
            ) : (
              <span>手番: <span className="font-bold text-amber-50">{turnLabel}</span></span>
            )}
          </div>
          <button onClick={() => { bgmRef.current?.stop(); setPhase('setup'); }}
            className="flex items-center gap-1 px-3 py-1 text-xs text-amber-100 border border-amber-700/50 rounded hover:bg-amber-900/30 transition">
            <RotateCcw size={12} /> 投了
          </button>
        </div>

        <div className="relative p-3 rounded-lg shadow-2xl" style={{
          background: 'linear-gradient(135deg, #8b6914 0%, #654321 100%)',
        }}>
          <div className="grid grid-cols-9 gap-0 border-2 border-stone-900" style={{
            background: 'linear-gradient(135deg, #e8c896 0%, #d4a868 100%)',
          }}>
            {displayBoard.map((row, dr) =>
              row.map((piece, dc) => {
                const [r, c] = toRealCoord(dr, dc);
                const isValid = isValidMoveTarget(r, c);
                const isSel = selected && selected.type === 'board' && selected.row === r && selected.col === c;
                const isLast = lastMove && lastMove.to[0] === r && lastMove.to[1] === c;
                const isCheckedKing = checkedKingPos && checkedKingPos[0] === r && checkedKingPos[1] === c;
                return (
                  <button key={`${dr}-${dc}`} onClick={() => handleSquareClick(r, c)}
                    className="relative aspect-square border border-stone-900/40 flex items-center justify-center transition-colors"
                    style={{
                      background: isSel ? 'rgba(220, 38, 38, 0.2)' 
                        : isCheckedKing ? 'rgba(251, 191, 36, 0.25)'
                        : isValid ? 'rgba(34, 139, 34, 0.25)' : 'transparent',
                    }}>
                    <Piece piece={piece} isSelected={isSel} isLastMove={isLast} flipped={flipped} isCheckedKing={isCheckedKing} />
                    {isValid && !piece && <div className="absolute w-3 h-3 rounded-full bg-green-700/60" />}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-3">{renderHand(playerSide)}</div>

        <div className="mt-4 text-center text-amber-200/40 text-xs">
          駒をタップして移動先を選択 · 持ち駒をタップして打つ
        </div>
      </div>

      <CheckBanner show={checkBanner} />

      {promotionPrompt && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="rounded-lg p-6 max-w-xs w-full shadow-2xl border-2 border-amber-700"
            style={{ background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)' }}>
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle className="text-red-700" size={20} />
              <h3 className="font-bold text-stone-900 text-lg">成りますか？</h3>
            </div>
            <div className="flex gap-2">
              <button onClick={() => performMove({ kind: 'move', from: promotionPrompt.from, to: promotionPrompt.to, promote: true }, playerSide)}
                className="flex-1 py-2 bg-red-700 text-white rounded font-bold hover:bg-red-800 transition">成る</button>
              <button onClick={() => performMove({ kind: 'move', from: promotionPrompt.from, to: promotionPrompt.to, promote: false }, playerSide)}
                className="flex-1 py-2 bg-stone-300 text-stone-900 rounded font-bold hover:bg-stone-400 transition">成らず</button>
            </div>
          </div>
        </div>
      )}

      {gameOver && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-amber-900 to-stone-900 rounded-lg p-8 max-w-sm w-full shadow-2xl border-2 border-amber-500 text-center">
            <Crown className="mx-auto text-yellow-400 mb-3" size={48} />
            <h2 className="text-2xl font-black text-amber-100 mb-2 tracking-widest">
              {gameOver === playerSide ? '勝 利' : '敗 北'}
            </h2>
            <p className="text-amber-200/70 text-sm mb-5">
              {gameOver === playerSide ? 'お見事です' : 'また挑戦してください'}
            </p>
            <div className="space-y-2">
              <button onClick={() => startGame(difficulty, playerSide)}
                className="w-full py-3 bg-amber-600 hover:bg-amber-500 text-stone-900 rounded font-bold transition">
                同じ条件でもう一度
              </button>
              <button onClick={() => { bgmRef.current?.stop(); setPhase('setup'); }}
                className="w-full py-2 bg-stone-700 hover:bg-stone-600 text-amber-100 rounded text-sm transition">
                条件を変える
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
