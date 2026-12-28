// Acesso ao banco. A chave abaixo e publica por natureza: quem protege os dados e o login + regras do banco.
{
  const cli = supabase.createClient('https://qfuybcxfqxcuuukpzfcz.supabase.co', 'sb_publishable_xn7Y1MdozCXKRHrZ8R3zTg__wda-0aJ');
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  const aqui = location.origin + location.pathname;
  globalThis.Banco = {
    aoMudar: (f) => cli.auth.onAuthStateChange((ev, s) => setTimeout(() => f(ev, s), 0)),
    entrar: async (email, password) => ok(await cli.auth.signInWithPassword({ email, password })),
    criar: async (email, password) => ok(await cli.auth.signUp({ email, password, options: { emailRedirectTo: aqui } })),
    esqueci: async (email) => ok(await cli.auth.resetPasswordForEmail(email, { redirectTo: aqui })),
    novaSenha: async (password) => ok(await cli.auth.updateUser({ password })),
    sair: () => cli.auth.signOut(),
    async todos(tabela, ordem) {
      const tudo = [];
      for (let i = 0; ; i += 1000) {
        const l = ok(await ordem.split(',').reduce((q, c) => q.order(c), cli.from(tabela).select('*')).range(i, i + 999));
        tudo.push(...l);
        if (l.length < 1000) return tudo;
      }
    },
    gravar: async (tabela, linhas) => ok(await cli.from(tabela).upsert(linhas).select()),
    apagar: async (tabela, filtro) => ok(await cli.from(tabela).delete().match(filtro)),
    rpc: async (nome, args) => ok(await cli.rpc(nome, args)),
  };
}
