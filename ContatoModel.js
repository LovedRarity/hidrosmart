/* MODEL — Validação e dados do formulário de contato */
class ContatoModel {
  validarMensagem({ nome, email, mensagem }) {
    if (!nome.trim() || !email.trim() || !mensagem.trim()) return { valido: false, erro: 'Preencha todos os campos antes de enviar.' };
    const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!emailValido) return { valido: false, erro: 'Informe um endereço de e-mail válido.' };
    return { valido: true, dados: { nome: nome.trim(), email: email.trim(), mensagem: mensagem.trim() } };
  }
}
