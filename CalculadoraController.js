/* CONTROLLER — Intermediação unificada entre CalculadoraView e CalculadoraModel */
class CalculadoraController {
  constructor(model, view) {
    this.model = model;
    this.view = view;
    this.iniciar();
  }

  iniciar() {
    this.view.preencherTarifasFixas(this.model.obterTarifasFixas());
    this.view.preencherDataHoraAtual();
    this.atualizarPainelConsumo();

    if (this.view.form) {
      this.view.form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.processarCalculoERegistro();
      });
    }

    if (this.view.botaoLimpar) {
      this.view.botaoLimpar.addEventListener('click', () => {
        this.view.limparFormulario(this.model.obterTarifasFixas());
      });
    }

    if (this.view.botaoLimparRegistros) {
      this.view.botaoLimparRegistros.addEventListener('click', () => {
        this.limparTodosRegistros();
      });
    }

    if (this.view.listaRegistros) {
      this.view.listaRegistros.addEventListener('click', (e) => {
        const botaoRemover = e.target.closest('.botao-remover');
        if (!botaoRemover) return;

        const { id } = botaoRemover.dataset;
        if (id) {
          this.removerRegistro(id);
        }
      });
    }
  }

  /* ===================== FLUXO UNIFICADO DE CÁLCULO E REGISTRO ===================== */

  processarCalculoERegistro() {
    const entradas = this.view.obterEntradas();
    const resultado = this.model.calcularERegistrar(entradas);

    if (!resultado.valido) {
      this.view.mostrarErro(resultado.erro);
      return;
    }

    this.view.mostrarResultado(resultado.dados);
    this.view.prepararNovoLancamento(resultado.dados.leituraAtual);
    this.atualizarPainelConsumo();
  }

  /* ===================== GERENCIAMENTO DO HISTÓRICO E PAINÉIS ===================== */

  removerRegistro(id) {
    this.model.removerRegistro(id);
    this.atualizarPainelConsumo();
  }

  limparTodosRegistros() {
    this.model.limparRegistros();
    this.atualizarPainelConsumo();
  }

  atualizarPainelConsumo() {
    const dadosInfografico = this.model.gerarDadosInfografico();
    const previsaoMensal = this.model.calcularPrevisaoMensal();
    const registros = this.model.carregarRegistros();

    this.view.renderizarInfografico(dadosInfografico);
    this.view.renderizarPrevisao(previsaoMensal);
    this.view.renderizarHistorico(registros);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new CalculadoraController(new CalculadoraModel(), new CalculadoraView());
});