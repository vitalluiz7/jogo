# Aventura Matemática — O Reino Encantado

Jogo educativo infantil em 3D, em português do Brasil, para crianças de 8 a 12 anos. É um PWA responsivo e instalável, com funcionamento offline após o primeiro carregamento em uma hospedagem compatível.

## O que o jogo inclui

- Mundo 3D explorável com floresta mágica, rio, ponte, casas, cogumelos, montanhas, arco-íris, personagens e castelo.
- Personagem animado que anda, corre, pula, acena a varinha e comemora.
- Cinco fases com dificuldade progressiva:
  1. **Floresta Encantada** — adição até 30.
  2. **Rio das Pontes** — subtração até 50.
  3. **Vila dos Cogumelos** — adição e subtração até 80.
  4. **Montanha dos Cristais** — multiplicação até 9 × 9.
  5. **Castelo Real** — desafio final misto.
- Cinco cristais matemáticos por fase, histórias contextualizadas, quatro alternativas, dicas e feedback animado.
- Moedas colecionáveis, estrelas por fase, bônus, medalhas e tela de vitória.
- Menu inicial com botão **Jogar**, mapa de fases, pausa, minimapa e objetivo na tela.
- Controles por teclado e mouse no computador; joystick virtual e botões no celular/tablet.
- Música de fundo e efeitos sonoros sintetizados no navegador, sem arquivos de áudio externos.
- Progresso salvo automaticamente no aparelho com `localStorage`.
- Manifesto PWA, Service Worker e ícones de instalação.

## Controles

### Computador

- **WASD ou setas:** mover
- **Shift:** correr
- **Espaço:** pular
- **E ou Enter:** conversar / resolver desafio
- **1, 2, 3, 4:** escolher uma resposta
- **Arrastar o mouse:** girar a câmera
- **Roda do mouse:** aproximar ou afastar a câmera
- **Esc:** pausar ou fechar painéis

### Celular e tablet

- **Joystick virtual:** mover
- **Botão ✨:** conversar / resolver desafio
- **Botão ⬆️:** pular
- **Arrastar na tela do mundo:** girar a câmera

## Como publicar

Envie **todo o conteúdo desta pasta** para uma hospedagem de sites estáticos, mantendo a estrutura de arquivos. Funciona em serviços como Netlify, Vercel, Cloudflare Pages, GitHub Pages, Firebase Hosting ou qualquer servidor web comum.

Para instalação como PWA e funcionamento offline, o jogo precisa ser servido por **HTTPS** (ou `localhost` durante testes), pois os navegadores exigem um contexto seguro para Service Workers.

Exemplo para testar localmente com Python:

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`.

> Abrir o `index.html` diretamente pelo gerenciador de arquivos pode funcionar em alguns navegadores, mas a instalação PWA e o modo offline exigem HTTPS ou localhost.

## Estrutura

```text
.
├── index.html
├── manifest.webmanifest
├── sw.js
├── css/
│   └── styles.css
├── js/
│   └── game.js
├── vendor/
│   └── three.min.js
└── icons/
    ├── icon-192.png
    ├── icon-512.png
    ├── icon-maskable-512.png
    └── apple-touch-icon.png
```

## Tecnologia

- HTML, CSS e JavaScript
- Three.js para o mundo 3D
- Web Audio API para música e efeitos
- Service Worker + Web App Manifest para PWA/offline
- `localStorage` para salvar o progresso no aparelho

O Three.js é distribuído sob a licença MIT. Consulte `THIRD_PARTY_LICENSES.md`.
