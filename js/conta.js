/* =========================================================
   ESTUDO VIRTUAL — telas de conta
   Liga os formulários de cadastro e login e monta o perfil.
   Funciona igual nos dois modos (Supabase ou local).
   ========================================================= */

document.addEventListener('DOMContentLoaded', async () => {

  const auth = (window.EV || {}).auth;
  if (!auth) return;

  // Espera a sessão carregar antes de desenhar qualquer coisa
  await auth.pronto;

  /* `acao` vira um link dentro do aviso. Montado com DOM em vez de
     innerHTML porque o e-mail digitado entra na URL. */
  const mostrarAviso = (el, texto, tipo, acao) => {
    if (!el) return;

    el.textContent = texto || '';

    if (texto && acao) {
      const link = document.createElement('a');
      link.href = acao.href;
      link.textContent = acao.texto;
      link.className = 'aviso-link';
      el.appendChild(document.createTextNode(' '));
      el.appendChild(link);
    }

    el.classList.toggle('erro', tipo !== 'ok');
    el.classList.toggle('visivel', !!texto);
  };

  const formatarData = (iso) =>
    new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });

  const formatarDataHora = (iso) => {
    const d = new Date(iso);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
           ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  const escapar = (t) => String(t).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Aviso de modo local, para não parecer que salvou no servidor */
  document.querySelectorAll('[data-modo-local]').forEach(el => {
    el.hidden = auth.modo() !== 'local';
  });

  /* =======================================================
     CADASTRO
     ======================================================= */
  const formCadastro = document.getElementById('formCadastro');

  if (formCadastro) {
    const aviso = document.getElementById('avisoCadastro');
    const botao = formCadastro.querySelector('button[type="submit"]');

    // Veio do login sem conta: já traz o e-mail e pula para o nome
    const emailVindoDoLogin = new URLSearchParams(location.search).get('email');

    if (emailVindoDoLogin) {
      document.getElementById('email').value = emailVindoDoLogin;
      document.getElementById('fullname').focus();
    }

    formCadastro.addEventListener('submit', async (e) => {
      e.preventDefault();

      const nome = document.getElementById('fullname').value;
      const email = document.getElementById('email').value;
      const senha = document.getElementById('password').value;

      botao.disabled = true;
      botao.classList.add('carregando');
      mostrarAviso(aviso, '');

      const r = await auth.cadastrar(nome, email, senha);

      if (!r.ok) {
        mostrarAviso(aviso, r.erro, 'erro');
        botao.disabled = false;
        botao.classList.remove('carregando');
        return;
      }

      const destino = 'login.html?novo=1&email=' + encodeURIComponent(email.trim().toLowerCase());

      if (r.precisaConfirmar) {
        // O Supabase está com "Confirm email" ligado
        mostrarAviso(aviso,
          'Conta criada. Confirme o e-mail que enviamos antes de entrar.', 'ok');
        botao.disabled = false;
        botao.classList.remove('carregando');
        setTimeout(() => { location.href = destino; }, 3200);
        return;
      }

      location.href = destino;
    });
  }

  /* =======================================================
     LOGIN
     ======================================================= */
  const formLogin = document.getElementById('formLogin');

  if (formLogin) {
    const aviso = document.getElementById('avisoLogin');
    const botao = formLogin.querySelector('button[type="submit"]');
    const params = new URLSearchParams(location.search);

    if (params.get('novo') === '1') {
      const faixa = document.getElementById('avisoNovaConta');
      if (faixa) faixa.hidden = false;
    }

    const emailPreenchido = params.get('email');
    if (emailPreenchido) {
      document.getElementById('email').value = emailPreenchido;
      document.getElementById('password').focus();
    }

    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();

      const email = document.getElementById('email').value;

      botao.disabled = true;
      botao.classList.add('carregando');
      mostrarAviso(aviso, '');

      const r = await auth.entrar(email, document.getElementById('password').value);

      if (!r.ok) {
        // Sem conta: oferece o cadastro já com o e-mail digitado
        const acao = r.semConta
          ? {
              href: 'cadastro.html?email=' + encodeURIComponent(email.trim().toLowerCase()),
              texto: 'Criar conta com este e-mail'
            }
          : null;

        mostrarAviso(aviso, r.erro, 'erro', acao);
        botao.disabled = false;
        botao.classList.remove('carregando');
        return;
      }

      location.href = 'perfil.html';
    });
  }

  /* =======================================================
     PERFIL
     ======================================================= */
  const telaPerfil = document.getElementById('telaPerfil');

  if (telaPerfil) {
    let usuario = auth.usuarioAtual();

    // Página protegida
    if (!usuario) {
      location.replace('login.html');
      return;
    }

    const elFoto    = document.getElementById('perfilFoto');
    const elNome    = document.getElementById('perfilNome');
    const elEmail   = document.getElementById('perfilEmail');
    const elDesde   = document.getElementById('perfilDesde');
    const elHist    = document.getElementById('listaHistorico');
    const avisoFoto = document.getElementById('avisoFoto');
    const avisoNome = document.getElementById('avisoNome');

    function pintarCabecalho() {
      usuario = auth.usuarioAtual();

      elNome.value = usuario.nome;
      elEmail.textContent = usuario.email;
      elDesde.textContent = formatarData(usuario.criadoEm);

      if (usuario.foto) {
        const img = new Image();
        img.src = usuario.foto;
        img.alt = 'Foto de ' + usuario.nome;
        elFoto.innerHTML = '';
        elFoto.appendChild(img);
      } else {
        elFoto.innerHTML = '<span></span>';
        elFoto.querySelector('span').textContent = usuario.nome.charAt(0).toUpperCase();
      }
    }

    async function pintarHistorico() {
      elHist.innerHTML = '<li class="hist-carregando">Carregando histórico…</li>';

      const lista = await auth.listarHistorico();
      const r = auth.resumoHistorico(lista);

      document.getElementById('statCenarios').textContent = r.cenarios;
      document.getElementById('statAcessos').textContent  = r.acessos;
      document.getElementById('statMaterias').textContent = r.materias;

      if (!lista.length) {
        elHist.innerHTML =
          '<li class="hist-vazio">Você ainda não entrou em nenhum cenário. ' +
          '<a href="index.html#conteudos">Abra a porta de História</a> para começar.</li>';
        return;
      }

      elHist.innerHTML = lista.map(v =>
        '<li class="hist-item">' +
          '<span class="hist-icone"><i class="fa-solid fa-door-open"></i></span>' +
          '<span class="hist-texto">' +
            '<strong>' + escapar(v.cenario) + '</strong>' +
            '<small>' + escapar(v.materia) + '</small>' +
          '</span>' +
          '<time>' + formatarDataHora(v.data) + '</time>' +
        '</li>'
      ).join('');
    }

    pintarCabecalho();
    pintarHistorico();

    /* --- Salvar nome --- */
    const formNome = document.getElementById('formNome');
    const botaoNome = formNome.querySelector('button[type="submit"]');

    formNome.addEventListener('submit', async (e) => {
      e.preventDefault();

      botaoNome.disabled = true;
      const r = await auth.atualizarNome(elNome.value);
      botaoNome.disabled = false;

      if (!r.ok) { mostrarAviso(avisoNome, r.erro, 'erro'); return; }

      pintarCabecalho();
      mostrarAviso(avisoNome, 'Nome atualizado.', 'ok');
      setTimeout(() => mostrarAviso(avisoNome, ''), 2600);
    });

    /* --- Trocar foto --- */
    const inputFoto = document.getElementById('inputFoto');

    inputFoto.addEventListener('change', async () => {
      const arquivo = inputFoto.files && inputFoto.files[0];
      if (!arquivo) return;

      mostrarAviso(avisoFoto, 'Enviando foto…', 'ok');

      const r = await auth.atualizarFoto(arquivo);
      inputFoto.value = '';

      if (!r.ok) { mostrarAviso(avisoFoto, r.erro, 'erro'); return; }

      pintarCabecalho();
      mostrarAviso(avisoFoto, 'Foto atualizada.', 'ok');
      setTimeout(() => mostrarAviso(avisoFoto, ''), 2600);
    });

    /* --- Remover foto --- */
    document.getElementById('btnRemoverFoto').addEventListener('click', async () => {
      const r = await auth.removerFoto();
      if (r.ok) pintarCabecalho();
      else mostrarAviso(avisoFoto, r.erro, 'erro');
    });

    /* --- Sair --- */
    document.getElementById('btnSair').addEventListener('click', async () => {
      await auth.sair();
      location.href = 'index.html';
    });
  }
});
