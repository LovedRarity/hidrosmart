/* MODEL — Cálculo da conta, registro unificado de consumo, infográfico e previsão mensal */
class CalculadoraModel {
  constructor() {
    this.TARIFA_AGUA_FIXA = 5.20;
    this.PERCENTUAL_ESGOTO_FIXO = 80;
    this.CHAVE_STORAGE = 'hidrosmart_registros_consumo';
  }

  obterTarifasFixas() {
    return {
      tarifaAgua: this.TARIFA_AGUA_FIXA,
      percentualEsgoto: this.PERCENTUAL_ESGOTO_FIXO
    };
  }

  _calcularCustos(consumoM3, taxaFixa = 0) {
    const valorAgua = consumoM3 * this.TARIFA_AGUA_FIXA;
    const valorEsgoto = valorAgua * (this.PERCENTUAL_ESGOTO_FIXO / 100);
    return {
      valorAgua,
      valorEsgoto,
      percentualEsgoto: this.PERCENTUAL_ESGOTO_FIXO,
      taxaFixa,
      total: valorAgua + valorEsgoto + taxaFixa
    };
  }

  /* ===================== CÁLCULO + REGISTRO UNIFICADO ===================== */

  calcularERegistrar({ leituraAnterior, leituraAtual, taxaFixa, data, horario }) {
    if (Number.isNaN(leituraAtual)) {
      return { valido: false, erro: 'Informe a leitura atual ou a quantidade consumida (m³).' };
    }

    const anterior = Number.isNaN(leituraAnterior) ? 0 : leituraAnterior;
    const taxa = Number.isNaN(taxaFixa) ? 0 : taxaFixa;

    if (anterior < 0 || leituraAtual < 0 || taxa < 0) {
      return { valido: false, erro: 'Os valores informados não podem ser negativos.' };
    }

    const consumo = leituraAtual - anterior;
    if (consumo <= 0) {
      return { valido: false, erro: 'O consumo (leitura atual − leitura anterior) deve ser maior que zero.' };
    }

    if (!data) {
      return { valido: false, erro: 'Informe a data do consumo.' };
    }

    if (!horario) {
      return { valido: false, erro: 'Informe o horário do consumo.' };
    }

    const custos = this._calcularCustos(consumo, taxa);
    this._adicionarRegistro({ consumoM3: consumo, data, horario });

    return {
      valido: true,
      dados: {
        leituraAnterior: anterior,
        leituraAtual,
        consumo,
        data,
        horario,
        ...custos
      }
    };
  }

  /* ===================== PERSISTÊNCIA DOS REGISTROS ===================== */

  carregarRegistros() {
    try {
      const bruto = localStorage.getItem(this.CHAVE_STORAGE);
      const lista = bruto ? JSON.parse(bruto) : [];
      return Array.isArray(lista) ? lista : [];
    } catch {
      return [];
    }
  }

  _salvarRegistros(registros) {
    localStorage.setItem(this.CHAVE_STORAGE, JSON.stringify(registros));
  }

  _adicionarRegistro({ consumoM3, data, horario }) {
    const registros = this.carregarRegistros();

    registros.push({
      id: Date.now().toString(),
      consumoM3,
      data,
      horario
    });

    registros.sort((a, b) => `${b.data}T${b.horario}`.localeCompare(`${a.data}T${a.horario}`));
    this._salvarRegistros(registros);
  }

  removerRegistro(id) {
    const filtrados = this.carregarRegistros().filter((item) => item.id !== id);
    this._salvarRegistros(filtrados);
  }

  limparRegistros() {
    localStorage.removeItem(this.CHAVE_STORAGE);
  }

  /* ===================== AGRUPAMENTO EM DIÁRIAS (SOMA POR DIA) ===================== */

  agruparDiarias(registros) {
    const mapaDiarias = {};

    registros.forEach((reg) => {
      if (!mapaDiarias[reg.data]) {
        mapaDiarias[reg.data] = {
          data: reg.data,
          valorDiariaM3: 0,
          quantidadeRegistros: 0
        };
      }
      mapaDiarias[reg.data].valorDiariaM3 += reg.consumoM3;
      mapaDiarias[reg.data].quantidadeRegistros += 1;
    });

    return Object.keys(mapaDiarias)
      .sort()
      .map((data) => ({
        data,
        valorDiariaM3: mapaDiarias[data].valorDiariaM3,
        valorDiariaLitros: mapaDiarias[data].valorDiariaM3 * 1000,
        quantidadeRegistros: mapaDiarias[data].quantidadeRegistros
      }));
  }

  /* ===================== INFOGRÁFICO (PICO + GASTO DIÁRIO) ===================== */

  gerarDadosInfografico() {
    const registros = this.carregarRegistros();
    if (registros.length === 0) {
      return { vazio: true, diarias: [], horarioPico: null, totalGeralM3: 0 };
    }

    const diariasAgrupadas = this.agruparDiarias(registros);
    const maiorDiariaM3 = Math.max(...diariasAgrupadas.map((d) => d.valorDiariaM3));
    const totalGeralM3 = diariasAgrupadas.reduce((acc, d) => acc + d.valorDiariaM3, 0);

    const diarias = diariasAgrupadas.map((dia) => ({
      ...dia,
      percentualBarra: maiorDiariaM3 > 0 ? Math.round((dia.valorDiariaM3 / maiorDiariaM3) * 100) : 0
    }));

    const mapaHoras = {};
    registros.forEach((reg) => {
      const hora = reg.horario.split(':')[0] || '00';
      mapaHoras[hora] = (mapaHoras[hora] || 0) + reg.consumoM3;
    });

    let horaPico = '00';
    let volumePicoM3 = 0;

    Object.entries(mapaHoras).forEach(([hora, volume]) => {
      if (volume > volumePicoM3) {
        volumePicoM3 = volume;
        horaPico = hora;
      }
    });

    return {
      vazio: false,
      diarias,
      totalGeralM3,
      horarioPico: {
        faixa: `${horaPico}:00 às ${horaPico}:59`,
        volumeM3: volumePicoM3,
        volumeLitros: volumePicoM3 * 1000,
        percentualDoTotal: totalGeralM3 > 0 ? Math.round((volumePicoM3 / totalGeralM3) * 100) : 0
      }
    };
  }

  /* ===================== PREVISÃO MENSAL (MÉDIA DAS DIÁRIAS × DIAS DO MÊS) ===================== */

  calcularPrevisaoMensal() {
    const registros = this.carregarRegistros();
    if (registros.length === 0) {
      return { vazio: true };
    }

    const anoMesRef = registros[0].data.slice(0, 7);
    const [ano, mes] = anoMesRef.split('-').map(Number);
    const diasNoMes = new Date(ano, mes, 0).getDate();

    const registrosDoMes = registros.filter((r) => r.data.startsWith(anoMesRef));
    const diariasDoMes = this.agruparDiarias(registrosDoMes);

    const somaDasDiariasM3 = diariasDoMes.reduce((acc, dia) => acc + dia.valorDiariaM3, 0);
    const qtdDiasRegistrados = diariasDoMes.length;
    const mediaDiariaM3 = somaDasDiariasM3 / qtdDiasRegistrados;

    const previsaoMensalM3 = mediaDiariaM3 * diasNoMes;
    const custosPrevistos = this._calcularCustos(previsaoMensalM3, 0);

    return {
      vazio: false,
      anoMes: anoMesRef,
      diasNoMes,
      qtdDiasRegistrados,
      somaDasDiariasM3,
      mediaDiariaM3,
      mediaDiariaLitros: mediaDiariaM3 * 1000,
      previsaoMensalM3,
      previsaoMensalLitros: previsaoMensalM3 * 1000,
      valorPrevistoTotal: custosPrevistos.total,
      valorPrevistoAgua: custosPrevistos.valorAgua,
      valorPrevistoEsgoto: custosPrevistos.valorEsgoto
    };
  }
}