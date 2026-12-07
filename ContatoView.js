/* VIEW — Leitura e atualização dos elementos DOM de contato */
class ContatoView {
  constructor() {
    this.form = document.getElementById('form-contato');
    this.inputNome = document.getElementById('nome');
    this.inputEmail = document.getElementById('email');
    this.inputMensagem = document.getElementById('mensagem');
    this.divErro = document.getElementById('erro-contato');
    this.msgSucesso = document.getElementById('msg-sucesso');
  }
  obterDadosFormulario() { return { nome: this.inputNome.value, email: this.inputEmail.value, mensagem: this.inputMensagem.value }; }
  mostrarErro(mensagem) { this.msgSucesso.style.display = 'none'; this.divErro.textContent = mensagem; this.divErro.style.display = 'block'; }
  mostrarSucesso() { this.divErro.style.display = 'none'; this.msgSucesso.style.display = 'block'; this.form.reset(); }
}
