type AuthAction = 'register' | 'login' | 'reset';

/** Translate provider errors into guidance without suggesting an unavailable login method. */
export function friendlyAuthError(error: unknown, action: AuthAction): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const message = raw.toLowerCase();

  if (/over_email_send_rate_limit|email rate limit|rate limit.*email|email.*rate limit/.test(message)) {
    return 'O serviço de e-mail atingiu o limite temporário de envios. Aguarde antes de tentar novamente; o app não deve repetir o envio em sequência. O administrador precisa configurar um servidor SMTP próprio no Supabase para atender mais cadastros.';
  }
  if (message.includes('email_address_not_authorized')) {
    return 'O remetente de testes do Supabase não está autorizado a enviar para este endereço. O administrador precisa configurar SMTP próprio em Authentication > SMTP Settings.';
  }
  if (/user already registered|already been registered|already exists/.test(message)) {
    return action === 'register'
      ? 'Este e-mail já possui uma conta. Entre com sua senha ou use “Esqueci a senha”.'
      : 'Confira o e-mail e a senha. Se ainda não conseguir entrar, use “Esqueci a senha”.';
  }
  if (message.includes('invalid login credentials')) return 'E-mail ou senha incorretos. Confira os dados e tente novamente.';
  if (message.includes('unsupported provider')) return 'O login Google ainda não está habilitado no projeto Supabase. Use e-mail e senha enquanto o administrador configura o provedor.';
  if (message.includes('failed to fetch') || message.includes('network request failed')) return 'Sem conexão com o servidor. Verifique a internet e tente novamente.';
  if (action === 'reset' && /rate|limit|too many requests/.test(message)) {
    return 'O envio de recuperação está temporariamente limitado. Aguarde antes de solicitar outro link.';
  }
  return raw || 'Não foi possível concluir esta etapa. Tente novamente.';
}
