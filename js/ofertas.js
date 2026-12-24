// O que dá para vender, faixa de preço e como negociar.
// "pesquisa" = faixa publicada em guia de preços (links em Ajustes). "estimativa" = calculada por horas de trabalho.
globalThis.F = globalThis.F || {};

F.OFERTAS = {
  site: {
    nome: 'Site profissional', curto: 'um site', faixa: [1500, 5000], mensal: [60, 170], base: 'pesquisa', prazo: '1 a 3 semanas',
    entrega: 'Site de até 5 páginas com serviços, fotos, mapa, horário e botão de WhatsApp.',
    beneficio: 'quem procura no Google encontra as informações certas e chama direto no WhatsApp',
    objecao: 'Já tenho Instagram, não preciso de site.',
    resposta: 'O Instagram mostra o dia a dia. O site responde quem está pesquisando agora: onde fica, o que faz, quanto custa e como chamar. Um leva para o outro.',
    entrada: 'uma página única com contato, mapa e fotos', entradaFaixa: [500, 1000]
  },
  cardapio: {
    nome: 'Cardápio digital com pedido no WhatsApp', curto: 'um cardápio digital', faixa: [500, 1800], mensal: [50, 150], base: 'estimativa', prazo: '3 a 7 dias',
    entrega: 'Cardápio no celular com fotos, preços fáceis de trocar, QR code para as mesas e pedido montado para o WhatsApp.',
    beneficio: 'o pedido chega pronto, sem ficar mandando foto de cardápio e respondendo preço',
    objecao: 'Já estou no aplicativo de entrega.',
    resposta: 'Pode continuar lá. O cardápio próprio atende quem já conhece a casa e pede direto, sem passar pela comissão do aplicativo.',
    entrada: 'o cardápio com QR code, sem pedido', entradaFaixa: [250, 500]
  },
  agenda: {
    nome: 'Agendamento online com lembrete', curto: 'um agendamento online', faixa: [800, 2800], mensal: [60, 180], base: 'estimativa', prazo: '1 a 2 semanas',
    entrega: 'Link de agenda com serviços, profissionais e horários livres, mais lembrete antes do atendimento.',
    beneficio: 'o cliente marca sozinho, até fora do horário, e o lembrete ajuda a diminuir as faltas',
    objecao: 'Meus clientes preferem marcar por mensagem.',
    resposta: 'Eles continuam mandando mensagem. A diferença é que você responde com um link, e quem quiser marca sem esperar. Dá para testar só com um profissional.',
    entrada: 'a agenda de um único profissional', entradaFaixa: [400, 800]
  },
  whatsapp: {
    nome: 'Atendimento automático no WhatsApp', curto: 'um atendimento automático no WhatsApp', faixa: [3000, 7000], mensal: [150, 400], base: 'pesquisa', prazo: '2 a 4 semanas',
    entrega: 'Respostas para as dúvidas mais comuns, triagem do pedido e passagem para uma pessoa quando precisar.',
    beneficio: 'ninguém fica sem resposta na hora de movimento ou à noite',
    objecao: 'Não quero robô falando com meu cliente.',
    resposta: 'Ele só responde o repetido, como horário, endereço e preço. Assim que a conversa sai disso, passa para você, e você define onde ele para.',
    entrada: 'o WhatsApp Business organizado com catálogo e respostas rápidas', entradaFaixa: [250, 600]
  },
  loja: {
    nome: 'Loja virtual', curto: 'uma loja virtual', faixa: [7000, 20000], mensal: [150, 500], base: 'pesquisa', prazo: '3 a 6 semanas',
    entrega: 'Loja com produtos, pagamento, frete e retirada no balcão.',
    beneficio: 'a loja vende para quem não passa na porta e também depois que fecha',
    objecao: 'É muito caro para começar.',
    resposta: 'Dá para começar com um catálogo dos produtos que mais saem e fechar a venda pelo WhatsApp. Se vender, a gente passa para a loja completa.',
    entrada: 'um catálogo com os 30 produtos que mais vendem', entradaFaixa: [800, 1800]
  },
  catalogo: {
    nome: 'Catálogo online com WhatsApp', curto: 'um catálogo online', faixa: [800, 2500], mensal: [50, 150], base: 'estimativa', prazo: '1 a 2 semanas',
    entrega: 'Vitrine de produtos com foto, preço e botão que abre a conversa já com o item escolhido.',
    beneficio: 'o cliente chega sabendo o que quer, e a equipe para de mandar foto por foto',
    objecao: 'Não tenho tempo de cadastrar produto.',
    resposta: 'O primeiro cadastro fica comigo. Você manda as fotos e os preços, e eu deixo pronto para vocês só trocarem o que mudar.',
    entrada: 'um catálogo com 15 produtos', entradaFaixa: [400, 700]
  },
  reservas: {
    nome: 'Site com reserva direta', curto: 'um site com reserva direta', faixa: [2500, 7000], mensal: [100, 300], base: 'estimativa', prazo: '2 a 4 semanas',
    entrega: 'Site com quartos, fotos, disponibilidade e pedido de reserva sem intermediário.',
    beneficio: 'parte das reservas passa a vir direto, sem a comissão das plataformas',
    objecao: 'As plataformas já enchem a casa.',
    resposta: 'Ótimo, continue nelas. O site serve para quem já achou o nome lá e pesquisa antes de fechar, e para o hóspede que volta.',
    entrada: 'uma página com quartos, fotos e botão de WhatsApp', entradaFaixa: [700, 1500]
  },
  painel: {
    nome: 'Painel de vendas e estoque', curto: 'um painel de vendas', faixa: [1000, 3000], mensal: [80, 250], base: 'pesquisa', prazo: '1 a 2 semanas',
    entrega: 'Painel ligado à planilha ou ao sistema atual, com vendas do dia, produtos parados e o que mais dá margem.',
    beneficio: 'dá para decidir compra e promoção olhando número, sem fechar conta no fim do mês',
    objecao: 'Meu sistema já tira relatório.',
    resposta: 'Então o trabalho fica menor. Eu pego esse relatório e deixo em uma tela só, com as três perguntas que você mais faz.',
    entrada: 'uma análise única dos últimos três meses', entradaFaixa: [300, 700]
  },
  ordem: {
    nome: 'Controle de orçamentos e ordens de serviço', curto: 'um controle de ordens de serviço', faixa: [2500, 7500], mensal: [100, 300], base: 'estimativa', prazo: '2 a 4 semanas',
    entrega: 'Cadastro do serviço, orçamento para aprovar pelo celular e aviso ao cliente quando muda de etapa.',
    beneficio: 'o cliente aprova e acompanha pelo celular, e a equipe para de atender ligação perguntando se ficou pronto',
    objecao: 'Sempre usei papel e funciona.',
    resposta: 'Vamos deixar o papel e testar só o aviso de "ficou pronto" por duas semanas. Se não ajudar, você não segue.',
    entrada: 'uma planilha de ordens com mensagem pronta para o cliente', entradaFaixa: [350, 800]
  },
  mensalidade: {
    nome: 'Controle de alunos e mensalidades', curto: 'um controle de mensalidades', faixa: [2000, 6500], mensal: [100, 300], base: 'estimativa', prazo: '2 a 4 semanas',
    entrega: 'Lista de alunos, vencimentos, cobrança com lembrete e aviso de quem parou de aparecer.',
    beneficio: 'a cobrança sai na data e dá para chamar o aluno antes de ele cancelar',
    objecao: 'Já uso um sistema.',
    resposta: 'Qual parte ainda fica na mão? Posso cuidar só dela, como os lembretes de vencimento, sem trocar o sistema.',
    entrada: 'lembretes de vencimento a partir da planilha atual', entradaFaixa: [400, 900]
  },
  google: {
    nome: 'Perfil da empresa no Google bem montado', curto: 'o perfil no Google arrumado', faixa: [250, 700], mensal: [80, 200], base: 'estimativa', prazo: '2 a 5 dias',
    entrega: 'Perfil com horário, fotos, serviços, link de contato e um jeito simples de pedir avaliações.',
    beneficio: 'quem procura por perto vê horário, fotos e telefone certos',
    objecao: 'Isso eu mesmo faço.',
    resposta: 'Dá para fazer, sim. O que eu entrego é pronto em poucos dias, com fotos, textos e um modelo de mensagem para pedir avaliação.',
    entrada: 'a revisão do perfil que já existe', entradaFaixa: [120, 250]
  }
};

F.EXPERIENCIA = {
  inicio: { nome: 'Estou começando', fator: 0.65 },
  meio: { nome: 'Já entreguei alguns projetos', fator: 1 },
  forte: { nome: 'Tenho portfólio forte', fator: 1.4 }
};

F.FONTES_PRECO = [
  ['Método Viral: quanto cobra um freelancer para criar um site em 2026', 'https://metodoviral.com/blog/desenvolvimento-sites/quanto-cobra-um-freelancer-para-criar-um-site-2026/', 'site, página única, loja virtual, valor da hora e manutenção'],
  ['Freela sem Crise: chatbot com IA', 'https://www.freelasemcrise.com.br/quanto-cobrar/chatbot-ia', 'atendimento automático no WhatsApp'],
  ['Freela sem Crise: dashboard', 'https://www.freelasemcrise.com.br/quanto-cobrar/criar-dashboard-bi', 'painel de vendas']
];
