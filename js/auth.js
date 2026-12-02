/* =========================================================
   ESTUDO VIRTUAL — contas de usuário

   Funciona de dois jeitos:

   1) MODO SUPABASE — quando js/config.js tem as chaves.
      Contas de verdade, num Postgres hospedado. A mesma conta
      funciona em qualquer navegador e qualquer aparelho.

   2) MODO LOCAL — quando as chaves estão vazias.
      Tudo fica no localStorage deste navegador. Serve para o
      site não ficar quebrado antes da configuração, mas a
      conta não sai daqui.

   As duas pontas expõem a MESMA API, então o resto do site
   (conta.js, conteudos.js) não precisa saber qual está ativa.
   ========================================================= */

(function () {
  'use strict';

  const cfg = window.EV_CONFIG || {};
  const temChaves = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);
  const temBiblioteca = !!(window.supabase && window.supabase.createClient);

  const usarSupabase = temChaves && temBiblioteca;
  const MODO = usarSupabase ? 'supabase' : 'local';

  if (temChaves && !temBiblioteca) {
    console.warn('[Estudo Virtual] As chaves do Supabase estão preenchidas, mas a biblioteca não carregou. Caindo para o modo local.');
  }

  let cliente = null;
  if (usarSupabase) {
    cliente = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  }

  /* Usuário em memória: { id, nome, email, foto, criadoEm }.
     Guardar em cache deixa usuarioAtual() síncrono, o que
     simplifica muito quem consome. */
  let atual = null;

  const normalizarEmail = (e) => String(e || '').trim().toLowerCase();

  /* =======================================================
     VALIDAÇÕES (iguais nos dois modos)
     ======================================================= */
  function validarCadastro(nome, email, senha) {
    if (String(nome).trim().length < 2) return 'Escreva seu nome completo.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Esse e-mail não parece válido.';
    if (String(senha).length < 6) return 'A senha precisa ter pelo menos 6 caracteres.';
    return null;
  }

  /* =======================================================
     MODO LOCAL
     ======================================================= */
  const local = (function () {
    const CHAVE_USUARIOS = 'ev_usuarios';
    const CHAVE_SESSAO   = 'ev_sessao';

    function ler() {
      try { return JSON.parse(localStorage.getItem(CHAVE_USUARIOS)) || []; }
      catch (e) { return []; }
    }

    function gravar(lista) {
      try { localStorage.setItem(CHAVE_USUARIOS, JSON.stringify(lista)); return true; }
      catch (e) { return false; }
    }

    function gerarSal() {
      const b = new Uint8Array(16);
      if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(b);
      else for (let i = 0; i < b.length; i++) b[i] = Math.floor(Math.random() * 256);
      return Array.from(b).map(x => x.toString(16).padStart(2, '0')).join('');
    }

    async function hashear(senha, sal) {
      const texto = sal + '::' + senha;

      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      }

      // Sem crypto.subtle (site aberto por file://). Não é criptografia.
      let h = 0;
      for (let i = 0; i < texto.length; i++) { h = ((h << 5) - h) + texto.charCodeAt(i); h |= 0; }
      return 'simples:' + Math.abs(h).toString(16);
    }

    function paraPublico(u) {
      return { id: u.id, nome: u.nome, email: u.email, foto: u.foto, criadoEm: u.criadoEm };
    }

    return {
      async iniciar() {
        try {
          const id = localStorage.getItem(CHAVE_SESSAO);
          const u = id && ler().find(x => x.id === id);
          atual = u ? paraPublico(u) : null;
        } catch (e) { atual = null; }
      },

      async cadastrar(nome, email, senha) {
        const usuarios = ler();
        if (usuarios.some(u => u.email === email)) {
          return { ok: false, erro: 'Já existe uma conta com esse e-mail.' };
        }

        const sal = gerarSal();
        usuarios.push({
          id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
          nome: nome.trim(), email, sal,
          hash: await hashear(senha, sal),
          foto: null,
          criadoEm: new Date().toISOString()
        });

        if (!gravar(usuarios)) return { ok: false, erro: 'O armazenamento do navegador está cheio.' };
        return { ok: true, precisaConfirmar: false };
      },

      async entrar(email, senha) {
        const u = ler().find(x => x.email === email);

        /* Aqui dá para separar os dois casos, e vale a pena:
           dizer só "e-mail ou senha incorretos" faz a pessoa
           tentar a senha várias vezes sem descobrir que nem
           tem conta ainda. No modo local isso não expõe nada:
           a lista de contas já está visível no localStorage. */
        if (!u) {
          return {
            ok: false,
            semConta: true,
            erro: 'Não encontramos nenhuma conta com esse e-mail.'
          };
        }

        if (await hashear(senha, u.sal) !== u.hash) {
          return { ok: false, erro: 'Senha incorreta. Tente de novo.' };
        }

        try { localStorage.setItem(CHAVE_SESSAO, u.id); }
        catch (e) { return { ok: false, erro: 'Não foi possível iniciar a sessão.' }; }

        atual = paraPublico(u);
        return { ok: true };
      },

      async sair() {
        try { localStorage.removeItem(CHAVE_SESSAO); } catch (e) {}
        atual = null;
      },

      async salvarPerfil(mudancas) {
        if (!atual) return { ok: false, erro: 'Ninguém está logado.' };

        const usuarios = ler();
        const i = usuarios.findIndex(u => u.id === atual.id);
        if (i < 0) return { ok: false, erro: 'Conta não encontrada.' };

        if (typeof mudancas.nome === 'string') usuarios[i].nome = mudancas.nome.trim();
        if ('foto' in mudancas) usuarios[i].foto = mudancas.foto;

        if (!gravar(usuarios)) return { ok: false, erro: 'Não foi possível salvar. Tente uma foto menor.' };

        atual = paraPublico(usuarios[i]);
        return { ok: true };
      },

      async listarHistorico() {
        try { return JSON.parse(localStorage.getItem('ev_hist_' + atual.id)) || []; }
        catch (e) { return []; }
      },

      async registrarVisita(cenario, materia) {
        if (!atual) return false;
        try {
          const chave = 'ev_hist_' + atual.id;
          const lista = JSON.parse(localStorage.getItem(chave)) || [];
          lista.unshift({ cenario, materia, data: new Date().toISOString() });
          localStorage.setItem(chave, JSON.stringify(lista.slice(0, 60)));
          return true;
        } catch (e) { return false; }
      },

      async listarProgresso() {
        try { return JSON.parse(localStorage.getItem('ev_prog_' + atual.id)) || []; }
        catch (e) { return []; }
      },

      async marcarModulo(n, feito) {
        if (!atual) return { ok: false, erro: 'Ninguém está logado.' };
        try {
          const chave = 'ev_prog_' + atual.id;
          let lista = JSON.parse(localStorage.getItem(chave)) || [];

          if (feito) {
            if (lista.indexOf(n) < 0) lista.push(n);
          } else {
            lista = lista.filter(x => x !== n);
          }

          lista.sort((a, b) => a - b);
          localStorage.setItem(chave, JSON.stringify(lista));
          return { ok: true, progresso: lista };
        } catch (e) {
          return { ok: false, erro: 'Não foi possível salvar o progresso.' };
        }
      }
    };
  })();

  /* =======================================================
     MODO SUPABASE
     ======================================================= */
  const remoto = {

    async carregarPerfil(user) {
      const { data } = await cliente
        .from('perfis')
        .select('nome, foto_url, criado_em')
        .eq('id', user.id)
        .maybeSingle();

      atual = {
        id: user.id,
        email: user.email,
        // Se o gatilho ainda não rodou, usa o nome do cadastro
        nome: (data && data.nome) || (user.user_metadata || {}).nome || user.email.split('@')[0],
        foto: (data && data.foto_url) || null,
        criadoEm: (data && data.criado_em) || user.created_at
      };
    },

    async iniciar() {
      const { data } = await cliente.auth.getSession();

      if (data && data.session && data.session.user) {
        await remoto.carregarPerfil(data.session.user);
      } else {
        atual = null;
      }

      // Mantém o cache em dia se a sessão expirar ou mudar em outra aba
      cliente.auth.onAuthStateChange(async (evento, sessao) => {
        if (evento === 'SIGNED_OUT' || !sessao) { atual = null; montarBotaoConta(); return; }
        if (evento === 'SIGNED_IN' || evento === 'TOKEN_REFRESHED') {
          await remoto.carregarPerfil(sessao.user);
          montarBotaoConta();
        }
      });
    },

    async cadastrar(nome, email, senha) {
      const { data, error } = await cliente.auth.signUp({
        email, password: senha,
        options: { data: { nome: nome.trim() } }
      });

      if (error) return { ok: false, erro: traduzirErro(error) };

      // Sem sessão = o Supabase está exigindo confirmação por e-mail
      const precisaConfirmar = !data.session;
      return { ok: true, precisaConfirmar };
    },

    async entrar(email, senha) {
      const { data, error } = await cliente.auth.signInWithPassword({ email, password: senha });

      if (error) {
        /* O Supabase devolve a mesma mensagem para senha errada e
           para conta inexistente, de propósito, e não há como
           consultar isso pelo cliente. Então oferecemos o cadastro
           junto com o erro, cobrindo os dois casos. */
        const credenciais = String(error.message || '')
          .toLowerCase().includes('invalid login credentials');

        return { ok: false, erro: traduzirErro(error), semConta: credenciais };
      }

      await remoto.carregarPerfil(data.user);
      return { ok: true };
    },

    async sair() {
      await cliente.auth.signOut();
      atual = null;
    },

    async salvarPerfil(mudancas) {
      if (!atual) return { ok: false, erro: 'Ninguém está logado.' };

      const linha = { id: atual.id };
      if (typeof mudancas.nome === 'string') linha.nome = mudancas.nome.trim();
      if ('foto' in mudancas) linha.foto_url = mudancas.foto;

      // upsert cobre o caso de o gatilho não ter criado o perfil
      if (!linha.nome) linha.nome = atual.nome;

      const { error } = await cliente.from('perfis').upsert(linha);
      if (error) return { ok: false, erro: traduzirErro(error) };

      if (linha.nome) atual.nome = linha.nome;
      if ('foto_url' in linha) atual.foto = linha.foto_url;

      return { ok: true };
    },

    async listarHistorico() {
      const { data, error } = await cliente
        .from('visitas')
        .select('cenario, materia, visitado_em')
        .order('visitado_em', { ascending: false })
        .limit(60);

      if (error || !data) return [];
      return data.map(v => ({ cenario: v.cenario, materia: v.materia, data: v.visitado_em }));
    },

    async registrarVisita(cenario, materia) {
      if (!atual) return false;
      const { error } = await cliente
        .from('visitas')
        .insert({ usuario_id: atual.id, cenario, materia });
      return !error;
    },

    async listarProgresso() {
      const { data, error } = await cliente
        .from('progresso')
        .select('modulo')
        .order('modulo', { ascending: true });

      if (error || !data) return [];
      return data.map(p => p.modulo);
    },

    async marcarModulo(n, feito) {
      if (!atual) return { ok: false, erro: 'Ninguém está logado.' };

      const resposta = feito
        ? await cliente.from('progresso')
            .upsert({ usuario_id: atual.id, modulo: n }, { onConflict: 'usuario_id,modulo' })
        : await cliente.from('progresso')
            .delete()
            .eq('usuario_id', atual.id)
            .eq('modulo', n);

      if (resposta.error) return { ok: false, erro: traduzirErro(resposta.error) };

      return { ok: true, progresso: await remoto.listarProgresso() };
    },

    /* Envia a foto para o Storage e devolve a URL pública */
    async enviarFoto(blob) {
      if (!atual) return { ok: false, erro: 'Ninguém está logado.' };

      // A pasta precisa ser o id do usuário: é assim que a política de
      // segurança sabe que o arquivo é dele.
      const caminho = atual.id + '/avatar.jpg';

      const { error } = await cliente.storage
        .from('avatares')
        .upload(caminho, blob, { upsert: true, contentType: 'image/jpeg' });

      if (error) return { ok: false, erro: traduzirErro(error) };

      const { data } = cliente.storage.from('avatares').getPublicUrl(caminho);

      // A query force o navegador a buscar a versão nova
      return { ok: true, url: data.publicUrl + '?v=' + Date.now() };
    }
  };

  /* Mensagens do Supabase vêm em inglês */
  function traduzirErro(error) {
    const m = String((error && error.message) || '').toLowerCase();

    if (m.includes('invalid login credentials')) {
      return 'E-mail ou senha incorretos. Se você ainda não tem conta, crie uma:';
    }
    if (m.includes('already registered') || m.includes('already been registered')) return 'Já existe uma conta com esse e-mail.';
    if (m.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar. Veja a caixa de entrada.';
    if (m.includes('password should be')) return 'A senha precisa ter pelo menos 6 caracteres.';
    if (m.includes('rate limit') || m.includes('too many')) return 'Muitas tentativas. Espere um pouco e tente de novo.';
    if (m.includes('failed to fetch') || m.includes('networkerror')) return 'Sem conexão com o servidor. Verifique sua internet.';
    if (m.includes('row-level security') || m.includes('violates')) return 'O banco recusou a operação. Confira se o SQL de supabase.sql foi rodado.';

    return (error && error.message) || 'Algo deu errado. Tente de novo.';
  }

  const driver = usarSupabase ? remoto : local;

  /* =======================================================
     API PÚBLICA
     ======================================================= */

  async function cadastrar(nome, email, senha) {
    email = normalizarEmail(email);
    const erro = validarCadastro(nome, email, senha);
    if (erro) return { ok: false, erro };
    return driver.cadastrar(nome, email, senha);
  }

  async function entrar(email, senha) {
    email = normalizarEmail(email);
    if (!email || !senha) return { ok: false, erro: 'Preencha o e-mail e a senha.' };
    return driver.entrar(email, senha);
  }

  async function sair() {
    await driver.sair();
    montarBotaoConta();
  }

  const usuarioAtual = () => atual;

  async function atualizarNome(nome) {
    if (String(nome).trim().length < 2) {
      return { ok: false, erro: 'O nome precisa ter pelo menos 2 letras.' };
    }
    const r = await driver.salvarPerfil({ nome });
    if (r.ok) montarBotaoConta();
    return r;
  }

  async function atualizarFoto(arquivo) {
    let preparada;

    try {
      preparada = await prepararFoto(arquivo, 256);
    } catch (e) {
      return { ok: false, erro: e.message };
    }

    let valor;

    if (usarSupabase) {
      const envio = await remoto.enviarFoto(preparada.blob);
      if (!envio.ok) return envio;
      valor = envio.url;
    } else {
      valor = preparada.dataUrl;
    }

    const r = await driver.salvarPerfil({ foto: valor });
    if (r.ok) montarBotaoConta();
    return r;
  }

  async function removerFoto() {
    const r = await driver.salvarPerfil({ foto: null });
    if (r.ok) montarBotaoConta();
    return r;
  }

  const listarHistorico = () => (atual ? driver.listarHistorico() : Promise.resolve([]));
  const listarProgresso = () => (atual ? driver.listarProgresso() : Promise.resolve([]));

  async function marcarModulo(n, feito) {
    if (!atual) return { ok: false, erro: 'Entre na sua conta para salvar o progresso.' };
    return driver.marcarModulo(Number(n), !!feito);
  }

  async function registrarVisita(cenario, materia) {
    if (!atual) return false;
    return driver.registrarVisita(cenario, materia);
  }

  function resumoHistorico(lista) {
    const h = Array.isArray(lista) ? lista : [];
    return {
      acessos: h.length,
      cenarios: new Set(h.map(v => v.cenario)).size,
      materias: new Set(h.map(v => v.materia)).size
    };
  }

  /* ---------------------------------------------------
     Botão de conta no cabeçalho
     --------------------------------------------------- */
  function montarBotaoConta() {
    const botao = document.getElementById('btnConta');
    if (!botao) return;

    if (!atual) {
      botao.href = 'login.html';
      botao.textContent = 'Entrar';
      botao.classList.remove('logado');
      return;
    }

    const primeiro = String(atual.nome).split(' ')[0];

    botao.href = 'perfil.html';
    botao.classList.add('logado');
    botao.innerHTML =
      (atual.foto
        ? '<img src="' + atual.foto + '" alt="" class="conta-foto">'
        : '<span class="conta-inicial">' + primeiro.charAt(0).toUpperCase() + '</span>') +
      '<span class="conta-nome"></span>';

    // textContent evita injeção de HTML pelo nome que a pessoa digitou
    botao.querySelector('.conta-nome').textContent = primeiro;
  }

  /* ---------------------------------------------------
     Prepara a foto: recorta quadrado e reduz.
     Sem isso a foto de um celular tem vários MB.
     --------------------------------------------------- */
  function prepararFoto(arquivo, ladoMax) {
    ladoMax = ladoMax || 256;

    return new Promise((resolve, reject) => {
      if (!arquivo || !String(arquivo.type).startsWith('image/')) {
        reject(new Error('Escolha um arquivo de imagem.'));
        return;
      }

      const leitor = new FileReader();
      leitor.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));

      leitor.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Esse arquivo não é uma imagem válida.'));

        img.onload = () => {
          const lado = Math.min(img.width, img.height);
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = ladoMax;

          canvas.getContext('2d').drawImage(
            img,
            (img.width - lado) / 2, (img.height - lado) / 2, lado, lado,
            0, 0, ladoMax, ladoMax
          );

          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);

          canvas.toBlob(
            (blob) => resolve({ blob, dataUrl }),
            'image/jpeg', 0.82
          );
        };

        img.src = leitor.result;
      };

      leitor.readAsDataURL(arquivo);
    });
  }

  /* ---------------------------------------------------
     Inicialização
     Quem consome espera por EV.auth.pronto antes de
     chamar usuarioAtual().
     --------------------------------------------------- */
  const pronto = (async () => {
    try {
      await driver.iniciar();
    } catch (e) {
      console.warn('[Estudo Virtual] Falha ao carregar a sessão:', e);
      atual = null;
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', montarBotaoConta);
    } else {
      montarBotaoConta();
    }

    return atual;
  })();

  window.EV = window.EV || {};
  window.EV.auth = {
    pronto,
    modo: () => MODO,
    cadastrar, entrar, sair, usuarioAtual,
    atualizarNome, atualizarFoto, removerFoto,
    listarHistorico, registrarVisita, resumoHistorico,
    listarProgresso, marcarModulo,
    montarBotaoConta, prepararFoto
  };
})();
