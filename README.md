# Meu Treino

App de treino da Alana, feito em Next.js + TypeScript e instalável no iPhone (PWA).

## O que tem (Etapa 1)

- Ficha de segunda a sexta já cadastrada, com mobilidade, exercícios, descanso e cardio, tudo editável na aba **Meus treinos**
- Tela de treino com tabela de séries: coluna "Antes" (o que você fez da última vez), carga, reps e ✓
- Marcou a série, o descanso começa sozinho. Quando acaba, o app apita e a próxima série já fica destacada
- Dá pra adicionar ou tirar séries, e cada exercício tem observações e regulagem do aparelho
- GIF animado de cada exercício e mobilidade (ExerciseDB). O app procura o GIF uma vez só e guarda apenas o ID. Se vier errado, toque no GIF e escolha outro
- Dá pra usar uma imagem ou GIF da galeria do celular: fica guardada no aparelho e funciona offline (selo verde)
- GIFs do ExerciseDB precisam de internet (selo de nuvem). Sem GIF ou sem internet, aparecem 2 fotos do movimento alternando (Free Exercise DB, já vêm no app e funcionam offline). Se não tiver nem isso, aparecem as instruções em texto, que dá pra editar
- Cardio em tela cheia com cronômetro grande
- Avaliação pós-treino (energia, disposição, dificuldade, satisfação) e resumo do treino
- Calendário de constância, sequência de dias e meta do mês com prêmio (ex: 18 treinos = roupa nova)
- Funciona offline (menos os GIFs do ExerciseDB, que não podem ser guardados pelos termos de uso deles)

## Rodar no Mac

```bash
npm install
npm run dev
```

## Colocar no ar e instalar no iPhone

1. Sobe pro GitHub e faz o deploy na Vercel
2. Abre o link no **Safari** → Compartilhar → **Adicionar à Tela de Início**
3. Abre o app pelo ícone com internet na primeira vez, pra ele baixar a lista de GIFs

## Créditos

GIFs dos exercícios: [ExerciseDB](https://exercisedb.dev) (API grátis V1). Pelos termos de uso, os dados e mídias da API não são armazenados pelo app: só o ID do exercício escolhido fica salvo.

Fotos dos exercícios: [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (domínio público).

## Mapa muscular
- Corpo feminino (frente e costas) da biblioteca [js-rich-body-highlighter](https://github.com/crmapache/js-rich-body-highlighter), licença MIT. As imagens ficam em `public/corpo/` pra funcionar offline.
- A biblioteca não tem adutores: a região foi marcada em `lib/mapaMuscular.ts`, por cima da própria ilustração, e recortada do quadríceps.

## Ilustrações dos exercícios
- `public/demonstracoes/` (posição inicial e final), ligadas à ficha por `lib/demonstracoes.json` (vem do `indice.json`). Funcionam sem internet.
