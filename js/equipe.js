// Lista de clientes da equipe. O convite leva um código sorteado neste navegador.
// Dele saem duas coisas: a senha de acesso ao banco e a chave que cifra os dados.
// O banco guarda só texto cifrado, e quem não tem o convite não lê nem altera a lista.
globalThis.F = globalThis.F || {};
(() => {
  const txt = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); };
  const deB64 = t => Uint8Array.from(atob(t), x => x.charCodeAt(0));
  const resumo = t => crypto.subtle.digest('SHA-256', txt.encode(t));
  F.sortearCodigo = () => b64(crypto.getRandomValues(new Uint8Array(18))).replace(/\+/g, '-').replace(/\//g, '_');
  F.codigoValido = t => /^[\w-]{24}$/.test(t);
  F.cofre = async codigo => {
    const chave = await crypto.subtle.importKey('raw', await resumo('freguesia:chave:' + codigo), 'AES-GCM', false, ['encrypt', 'decrypt']);
    return {
      acesso: hex(await resumo('freguesia:acesso:' + codigo)),
      nome: async id => hex(await resumo(`freguesia:item:${codigo}:${id}`)).slice(0, 40),
      fechar: async v => { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, txt.encode(JSON.stringify(v)))); },
      abrir: async t => { const [iv, d] = t.split('.').map(deB64); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, chave, d))); }
    };
  };

  // guarda: { ler, gravar } do navegador. valorDe(id) devolve o item atual. aoReceber(lista) entrega o que veio dos outros.
  F.criarEquipe = ({ guarda, valorDe, aoReceber, aoMudar = () => {} }) => {
    let eu = guarda.ler('equipe', null), cofre = null, rodando = null, denovo = false, situacao = '';
    const fila = new Set(guarda.ler('equipe-fila', []));
    const salvaFila = () => guarda.gravar('equipe-fila', [...fila]);
    const chamar = async (nome, corpo) => {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
      try {
        const r = await fetch(`${F.BANCO.url}/rest/v1/rpc/${nome}`, { method: 'POST', signal: c.signal, headers: { apikey: F.BANCO.chave, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
        if (!r.ok) { const e = new Error('resposta ' + r.status); e.motivo = (await r.json().catch(() => ({}))).message || ''; throw e; }
        return r.status === 204 ? null : r.json();
      } finally { clearTimeout(t); }
    };
    const muda = s => { if (s !== situacao) { situacao = s; aoMudar(s); } };
    const passada = async () => {
      const codigo = eu.codigo; cofre ||= await F.cofre(codigo);
      const ids = [...fila];
      for (let i = 0; i < ids.length; i += 50) {
        const parte = ids.slice(i, i + 50), mandados = [], itens = [];
        for (const id of parte) {
          const v = valorDe(id); if (!v) { fila.delete(id); continue; }
          itens.push({ chave: await cofre.nome(id), dado: await cofre.fechar({ id, v }), mexido: v.mexido }); mandados.push([id, v.mexido]);
        }
        if (itens.length) await chamar('freguesia_salvar', { p_acesso: cofre.acesso, p_itens: itens });
        if (eu?.codigo !== codigo) return;
        for (const [id, m] of mandados) if (valorDe(id)?.mexido === m) fila.delete(id);   // mudou no meio do envio: vai de novo
        salvaFila();
      }
      for (;;) {
        const ls = await chamar('freguesia_puxar', { p_acesso: cofre.acesso, p_desde: eu.versao || 0 });
        if (eu?.codigo !== codigo) return;
        if (!ls.length) break;
        const novos = [];
        for (const l of ls) { try { novos.push(await cofre.abrir(l.dado)); } catch { /* item ilegível não derruba os outros */ } }
        aoReceber(novos);
        eu.versao = Math.max(...ls.map(l => +l.versao)); guarda.gravar('equipe', eu);
        if (ls.length < 500) break;
      }
    };
    const sincronizar = () => {
      if (!eu || !F.BANCO) return Promise.resolve();
      if (rodando) { denovo = true; return rodando; }
      return rodando = passada().then(() => muda('em-dia'), () => muda('sem-conexao')).finally(() => { rodando = null; if (denovo) { denovo = false; sincronizar(); } });
    };
    const usar = codigo => { eu = { codigo, versao: 0 }; cofre = null; fila.clear(); guarda.gravar('equipe', eu); salvaFila(); };
    return {
      get ativa() { return !!eu && !!F.BANCO; }, get codigo() { return eu?.codigo || ''; }, get situacao() { return situacao; }, get pendentes() { return fila.size; },
      sincronizar,
      criar: async () => { const codigo = F.sortearCodigo(); await chamar('freguesia_criar', { p_acesso: (await F.cofre(codigo)).acesso }); usar(codigo); },
      entrar: async codigo => { if (!F.codigoValido(codigo)) throw new Error('codigo'); await chamar('freguesia_puxar', { p_acesso: (await F.cofre(codigo)).acesso, p_desde: 0 }); usar(codigo); },
      sair: () => { eu = null; cofre = null; situacao = ''; fila.clear(); guarda.gravar('equipe', null); salvaFila(); },
      mandar: ids => { if (!eu) return; ids.forEach(i => fila.add(i)); salvaFila(); sincronizar(); }
    };
  };
})();
