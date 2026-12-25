// Banco da lista da equipe (Supabase). A chave é a pública, feita para ficar no navegador:
// sozinha ela não lê nada, porque o banco só responde a quem tem o código da equipe.
globalThis.F = globalThis.F || {};
F.BANCO = null;
