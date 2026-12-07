/* CONTROLLER — Intermediação entre ContatoView e ContatoModel */
class ContatoController {
  constructor(model, view) { this.model = model; this.view = view; this.iniciar(); }
  iniciar() {
    this.view.form.addEventListener('submit', (e) => { e.preventDefault(); this.enviarMensagem(); });
  }
  enviarMensagem() {
    const validacao = this.model.validarMensagem(this.view.obterDadosFormulario());
    if (!validacao.valido) { this.view.mostrarErro(validacao.erro); return; }
    this.view.mostrarSucesso();
  }
}
document.addEventListener('DOMContentLoaded', () => {
  new ContatoController(new ContatoModel(), new ContatoView());
});
