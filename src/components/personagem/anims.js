// Configuração das animações do personagem pixel art.
// Cada animação é uma sprite sheet horizontal em /public/personagem/<nome>.png
// (uma tira com N quadros de 160x160). Quem desenha é o motor.js, que cria as
// passagens entre os quadros; aqui só descrevemos cada tira.
import * as gesto from "./gestos";

const BASE = import.meta.env.BASE_URL || "/";
const url = (nome) => `${BASE}personagem/${nome}.png`;

// seq      = ordem em que os quadros tocam (repetir o número segura a pose)
// fps      = quadros por segundo | loop = repete ou toca 1x
// mistura  = fração de cada quadro gasta virando o próximo (1 = nunca para)
// topo     = linha da tira (0 a 159) onde começa o cabelo, quadro a quadro
// base     = linha onde acabam os pés (só no pulo; no resto eles estão no chão)
// cabeca   = centro da cabeça na horizontal, se não for o meio do quadro
// passos   = a velocidade acompanha o passeio
// espelhar = desenha virado pro outro lado
//
// `topo` alinha a cabeça entre um desenho e outro: é a primeira linha do quadro
// com uns 24 pixels pintados (assim os risquinhos de susto e raiva não contam).
// Se trocar um PNG, meça de novo, senão a cabeça "pula" na passagem.
export const ANIMS = {
  // --- estados de fundo (ficam em loop) ---
  idle: {
    src: url("idle"), seq: [0, 1, 2, 3], fps: 2.5, mistura: 1, loop: true,
    topo: [45, 45, 45, 45], gesto: gesto.respirar,
  },
  think: {
    src: url("think"), seq: [0, 1, 2, 3], fps: 3, mistura: 1, loop: true,
    topo: [47, 48, 47, 48], gesto: gesto.pensar,
  },
  // o quadro 0 veio sem a tela do notebook: usar faria ele piscar
  typing: {
    src: url("typing"), seq: [1, 2, 3, 2], fps: 7, mistura: 0.6, loop: true,
    topo: [78, 77, 78, 81], cabeca: 71, gesto: gesto.trabalhar,
  },
  // o quadro 3 tem um monitor de outro tamanho
  computer: {
    src: url("computer"), seq: [0, 2, 1, 2], fps: 5, mistura: 0.7, loop: true,
    topo: [73, 73, 73, 73], cabeca: 74, gesto: gesto.trabalhar,
  },

  // --- locomoção ---
  // Pra esquerda é a mesma tira espelhada: nas tiras "Left" havia um quadro
  // olhando pro lado errado e pés cortados.
  // Passada: pé toca o chão (5 e 2), apoia (0), pernas se cruzam (4).
  walkRight: {
    src: url("walkRight"), seq: [5, 0, 4, 2, 0, 4], fps: 11, mistura: 0.6, loop: true,
    topo: [45, 45, 45, 45, 46, 46], passos: true, gesto: gesto.andar,
  },
  runRight: {
    src: url("runRight"), seq: [0, 1, 2, 4, 3, 5], fps: 12, mistura: 0.6, loop: true,
    topo: [44, 45, 46, 47, 45, 44], passos: true, gesto: gesto.correr,
  },

  // --- reações de tiro único ---
  jump: {
    src: url("jump"), seq: [0, 0, 1, 2, 2, 2, 3, 3, 4, 4], fps: 12, mistura: 0.7, loop: false,
    topo: [61, 58, 37, 47, 60], base: [154, 152, 140, 145, 154], gesto: gesto.pular,
  },
  crouch: {
    src: url("crouch"), seq: [0, 1, 2, 3, 3, 3, 2, 1, 0], fps: 7, mistura: 0.8, loop: false,
    topo: [66, 75, 79, 78], gesto: gesto.respirar,
  },
  lying: {
    src: url("lying"), seq: [0, 1, 2, 2, 3, 3, 3, 2, 1, 0], fps: 4, mistura: 0.8, loop: false,
    topo: [94, 95, 99, 104], cabeca: 72, gesto: gesto.cochilar,
  },
  wave: {
    src: url("wave"), seq: [0, 1, 2, 3, 2, 1, 0, 1, 2, 1], fps: 7, mistura: 0.7, loop: false,
    topo: [45, 46, 45, 44], gesto: gesto.acenar,
  },
  happy: {
    src: url("happy"), seq: [0, 1, 2, 3, 3, 2, 3, 3, 2, 1, 0], fps: 8, mistura: 0.7, loop: false,
    topo: [48, 51, 50, 47], gesto: gesto.comemorar,
  },
  sad: {
    src: url("sad"), seq: [0, 1, 2, 3, 3, 3, 3, 2, 1, 0], fps: 5, mistura: 0.8, loop: false,
    topo: [50, 54, 55, 54], gesto: gesto.murchar,
  },
  angry: {
    src: url("angry"), seq: [0, 1, 2, 3, 3, 3, 3, 3, 2, 1, 0], fps: 8, mistura: 0.7, loop: false,
    topo: [52, 53, 55, 55], gesto: gesto.bufar,
  },
  surprise: {
    src: url("surprise"), seq: [0, 1, 1, 1, 1, 0], fps: 7, mistura: 0.5, loop: false,
    topo: [61, 62], gesto: gesto.assustar,
  },
  coffee: {
    src: url("coffee"), seq: [0, 2, 3, 3, 3, 3, 2, 0], fps: 4, mistura: 0.7, loop: false,
    topo: [45, 43, 45, 45], gesto: gesto.bebericar,
  },
};
ANIMS.walkLeft = { ...ANIMS.walkRight, espelhar: true };
ANIMS.runLeft = { ...ANIMS.runRight, espelhar: true };

// Quanto dura uma animação de tiro único, em ms.
export const duracaoMs = (nome) => {
  const a = ANIMS[nome];
  return (a.seq.length / a.fps) * 1000;
};

// Reações curtas que o personagem solta sozinho enquanto está parado.
export const VARIACOES = ["wave", "coffee", "crouch", "lying", "happy"];

// Cada tira é baixada uma vez só e reaproveitada.
const imagens = new Map();
export function imagemDe(src) {
  let img = imagens.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    imagens.set(src, img);
  }
  return img;
}

// Pré-carrega todas as tiras pra troca de animação não esperar download.
export function precarregarSprites() {
  Object.values(ANIMS).forEach((a) => imagemDe(a.src));
}
