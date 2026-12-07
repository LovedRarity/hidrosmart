/* VIEW — Leitura e atualização dos elementos DOM da calculadora unificada, infográfico e previsão */
class CalculadoraView {
  constructor() {
    this.formatoMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
    this.formatoM3 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
    this.formatoLitros = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

    // Formulário principal unificado
    this.form = document.getElementById('form-conta');
    this.botaoLimpar = document.getElementById('botao-limpar');
    this.divErro = document.getElementById('mensagem-erro');

    // Campos de entrada do formulário principal
    this.inputLeituraAnterior = document.getElementById('leitura-anterior');
    this.inputLeituraAtual = document.getElementById('leitura-atual');
    this.inputTaxaFixa = document.getElementById('taxa-fixa');
    this.inputData = document.getElementById('data-consumo');
    this.inputHorario = document.getElementById('horario-consumo');
    this.inputTarifaAgua = document.getElementById('tarifa-agua');
    this.inputPercentualEsgoto = document.getElementById('percentual-esgoto');

    // Painel de resultado do cálculo atual
    this.divResultado = document.getElementById('resultado');
    this.resConsumo = document.getElementById('res-consumo');
    this.resDataHora = document.getElementById('res-data-hora');
    this.resAgua = document.getElementById('res-agua');
    this.resEsgoto = document.getElementById('res-esgoto');
    this.resTaxa = document.getElementById('res-taxa');
    this.resTotal = document.getElementById('res-total');

    // Painéis de previsão, infográfico e histórico
    this.containerPrevisao = document.getElementById('previsao-conteudo');
    this.containerInfografico = document.getElementById('infografico-conteudo');
    this.listaRegistros = document.getElementById('lista-registros');
    this.botaoLimparRegistros = document.getElementById('botao-limpar-registros');
  }

  /* ===================== ENTRADAS E CONTROLES DO FORMULÁRIO ===================== */

  preencherTarifasFixas({ tarifaAgua, percentualEsgoto }) {
    if (this.inputTarifaAgua) this.inputTarifaAgua.value = tarifaAgua.toFixed(2);
    if (this.inputPercentualEsgoto) this.inputPercentualEsgoto.value = percentualEsgoto;
  }

  preencherDataHoraAtual() {
    if (!this.inputData || !this.inputHorario) return;
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, '0');
    const dia = String(agora.getDate()).padStart(2, '0');
    const horas = String(agora.getHours()).padStart(2, '0');
    const minutos = String(agora.getMinutes()).padStart(2, '0');

    this.inputData.value = `${ano}-${mes}-${dia}`;
    this.inputHorario.value = `${horas}:${minutos}`;
  }

  obterEntradas() {
    return {
      leituraAnterior: this.inputLeituraAnterior.value === '' ? NaN : parseFloat(this.inputLeituraAnterior.value),
      leituraAtual: this.inputLeituraAtual.value === '' ? NaN : parseFloat(this.inputLeituraAtual.value),
      taxaFixa: this.inputTaxaFixa.value === '' ? 0 : parseFloat(this.inputTaxaFixa.value),
      data: this.inputData ? this.inputData.value : '',
      horario: this.inputHorario ? this.inputHorario.value : ''
    };
  }

  mostrarErro(mensagem) {
    this.ocultarResultado();
    this.divErro.textContent = mensagem;
    this.divErro.style.display = 'block';
  }

  ocultarErro() {
    this.divErro.style.display = 'none';
  }

  mostrarResultado(dados) {
    this.ocultarErro();
    const consumoLitros = this.formatoLitros.format(dados.consumo * 1000);
    this.resConsumo.textContent = `${this.formatoM3.format(dados.consumo)} m³ (${consumoLitros} L)`;

    if (this.resDataHora) {
      this.resDataHora.textContent = `${this._formatarDataBR(dados.data)} às ${dados.horario}`;
    }

    this.resAgua.textContent = this.formatoMoeda.format(dados.valorAgua);
    this.resEsgoto.textContent = `${this.formatoMoeda.format(dados.valorEsgoto)} (${this.formatoM3.format(dados.percentualEsgoto)}% da água)`;
    this.resTaxa.textContent = this.formatoMoeda.format(dados.taxaFixa);
    this.resTotal.textContent = this.formatoMoeda.format(dados.total);
    this.divResultado.classList.add('visivel');
  }

  ocultarResultado() {
    this.divResultado.classList.remove('visivel');
  }

  prepararNovoLancamento(ultimaLeituraAtual) {
    if (ultimaLeituraAtual !== undefined && !Number.isNaN(ultimaLeituraAtual)) {
      this.inputLeituraAnterior.value = ultimaLeituraAtual;
    }
    this.inputLeituraAtual.value = '';
    this.preencherDataHoraAtual();
  }

  limparFormulario(tarifasFixas) {
    this.form.reset();
    this.preencherTarifasFixas(tarifasFixas);
    this.preencherDataHoraAtual();
    this.ocultarResultado();
    this.ocultarErro();
  }

  /* ===================== FORMATAÇÃO AUXILIAR ===================== */

  _formatarDataBR(dataISO) {
    const [ano, mes, dia] = dataISO.split('-');
    return `${dia}/${mes}/${ano}`;
  }

  _formatarMesAnoBR(anoMesISO) {
    const [ano, mes] = anoMesISO.split('-');
    return `${mes}/${ano}`;
  }

  /* ===================== RENDERIZAÇÃO DO INFOGRÁFICO ===================== */

  renderizarInfografico(dados) {
    if (!this.containerInfografico) return;

    if (dados.vazio) {
      this.containerInfografico.innerHTML =
        '<p class="texto-suave">Nenhum registro cadastrado ainda. Calcule um consumo acima para visualizar o horário de pico e o gráfico das diárias.</p>';
      return;
    }

    const barrasHTML = dados.diarias
      .map((dia) => {
        const dataFormatada = this._formatarDataBR(dia.data);
        const m3Fmt = this.formatoM3.format(dia.valorDiariaM3);
        const litrosFmt = this.formatoLitros.format(dia.valorDiariaLitros);
        const detalheRegistros =
          dia.quantidadeRegistros > 1 ? ` (${dia.quantidadeRegistros} registros somados)` : '';

        return `
          <div class="barra-item">
            <div class="barra-topo">
              <strong>${dataFormatada}${detalheRegistros}</strong>
              <span>${m3Fmt} m³ (${litrosFmt} L)</span>
            </div>
            <div class="barra-trilha">
              <div class="barra-preenchimento" style="width: ${dia.percentualBarra}%"></div>
            </div>
          </div>
        `;
      })
      .join('');

    this.containerInfografico.innerHTML = `
      <div class="destaque-pico">
        <span class="pico-icone">⏰</span>
        <div>
          <span class="pico-rotulo">Horário de pico de consumo</span>
          <strong class="pico-valor">${dados.horarioPico.faixa}</strong>
          <small>${this.formatoM3.format(dados.horarioPico.volumeM3)} m³ (${this.formatoLitros.format(dados.horarioPico.volumeLitros)} L) — ${dados.horarioPico.percentualDoTotal}% do total registrado</small>
        </div>
      </div>

      <h3 class="subtitulo-bloco">Total gasto por dia (diárias somadas)</h3>
      <div class="grafico-barras">
        ${barrasHTML}
      </div>
    `;
  }

  /* ===================== RENDERIZAÇÃO DA PREVISÃO MENSAL ===================== */

  renderizarPrevisao(previsao) {
    if (!this.containerPrevisao) return;

    if (previsao.vazio) {
      this.containerPrevisao.innerHTML =
        '<p class="texto-suave">A previsão mensal será calculada automaticamente após o primeiro registro na calculadora.</p>';
      return;
    }

    const mesReferencia = this._formatarMesAnoBR(previsao.anoMes);

    this.containerPrevisao.innerHTML = `
      <p class="texto-suave">Baseado na soma de <strong>${previsao.qtdDiasRegistrados} diária(s)</strong> no mês <strong>${mesReferencia}</strong> (total acumulado de ${this.formatoM3.format(previsao.somaDasDiariasM3)} m³):</p>

      <div class="cards-previsao">
        <div class="card-metrica">
          <span class="metrica-rotulo">Média das diárias</span>
          <strong class="metrica-valor">${this.formatoM3.format(previsao.mediaDiariaM3)} m³/dia</strong>
          <small>${this.formatoLitros.format(previsao.mediaDiariaLitros)} litros por dia</small>
        </div>

        <div class="card-metrica">
          <span class="metrica-rotulo">Previsão para o mês (${previsao.diasNoMes} dias)</span>
          <strong class="metrica-valor">${this.formatoM3.format(previsao.previsaoMensalM3)} m³</strong>
          <small>${this.formatoLitros.format(previsao.previsaoMensalLitros)} litros projetados</small>
        </div>

        <div class="card-metrica card-metrica-destaque">
          <span class="metrica-rotulo">Valor estimado no fim do mês</span>
          <strong class="metrica-valor">${this.formatoMoeda.format(previsao.valorPrevistoTotal)}</strong>
          <small>Água: ${this.formatoMoeda.format(previsao.valorPrevistoAgua)} + Esgoto: ${this.formatoMoeda.format(previsao.valorPrevistoEsgoto)}</small>
        </div>
      </div>
    `;
  }

  /* ===================== RENDERIZAÇÃO DO HISTÓRICO ===================== */

  renderizarHistorico(registros) {
    if (!this.listaRegistros) return;

    if (registros.length === 0) {
      this.listaRegistros.innerHTML = '<p class="texto-suave">Nenhum lançamento registrado.</p>';
      return;
    }

    this.listaRegistros.innerHTML = registros
      .map((reg) => {
        const dataFmt = this._formatarDataBR(reg.data);
        const m3Fmt = this.formatoM3.format(reg.consumoM3);
        const litrosFmt = this.formatoLitros.format(reg.consumoM3 * 1000);

        return `
          <div class="linha registro-item">
            <div>
              <strong>${dataFmt} às ${reg.horario}</strong>
              <span class="registro-volume"> — ${m3Fmt} m³ (${litrosFmt} L)</span>
            </div>
            <button type="button" class="botao-remover" data-id="${reg.id}" title="Remover registro">Excluir</button>
          </div>
        `;
      })
      .join('');
  }
}