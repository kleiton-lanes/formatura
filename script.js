// Esta configuração precisa vir depois do script do Tailwind no index.html.
// Ela adiciona fontes e cores que são usadas pelas classes utilitárias da página.
tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        serif: ["Playfair Display", "Georgia", "serif"],
        script: ["Great Vibes", "cursive"],
      },
      colors: {
        obsidian: "#0f1217",
        graphite: "#161b22",
        azure: "#3b82f6",
        "azure-light": "#93c5fd",
        "azure-dark": "#1d4ed8",
      },
    },
  },
};

// O arquivo é carregado no <head>; aguarde o HTML para buscar elementos e registrar eventos.
document.addEventListener("DOMContentLoaded", () => {
  // Cole aqui a URL do Web App publicado no Google Apps Script.
  // Use a URL do Web App publicado, não o link de compartilhamento da planilha.
  const APPS_SCRIPT_URL = "";

  const form = document.getElementById("rsvp-form");
  const mainNameInput = document.getElementById("main-name");
  const mainNameError = document.getElementById("main-name-error");
  const companionsContainer = document.getElementById("companions-container");
  const addCompanionButton = document.getElementById("add-companion-btn");
  const totalCount = document.getElementById("total-count");
  const feedback = document.getElementById("form-feedback");
  const submitButton = document.getElementById("submit-btn");
  const confirmationCard = document.getElementById("confirmation-card");
  const confirmationSummary = document.getElementById("confirmation-summary");
  const newRsvpButton = document.getElementById("new-rsvp-btn");

  let companionIndex = 0;

  /**
   * Atualiza o contador com o nome principal e todos os campos de acompanhante.
   * Campos vazios ainda contam no contador; nomes vazios são ignorados no envio.
   */
  function updateTotalCount() {
    const companionFields = companionsContainer.querySelectorAll(
      'input[name="companionName"]',
    );
    const total = companionFields.length + 1;

    totalCount.textContent = total === 1 ? "1 pessoa" : `${total} pessoas`;
  }

  /**
   * Cria um campo de acompanhante, adiciona o botão para removê-lo
   * e atualiza o total exibido no formulário.
   */
  function addCompanionField() {
    companionIndex += 1;

    const row = document.createElement("div");
    row.className = "flex items-center gap-2.5";

    const input = document.createElement("input");
    input.type = "text";
    input.name = "companionName";
    input.placeholder = `Nome completo do acompanhante ${companionIndex}`;
    input.className =
      "flex-1 px-4 py-3 rounded-xl bg-obsidian border border-slate-700 focus:border-sky-400 focus:ring-2 focus:ring-sky-400/25 text-white placeholder-zinc-500 outline-none transition";

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.setAttribute(
      "aria-label",
      `Remover acompanhante ${companionIndex}`,
    );
    removeButton.className =
      "px-3.5 py-3 rounded-xl border border-rose-400/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 text-sm font-medium transition cursor-pointer shrink-0";
    removeButton.textContent = "Remover";

    removeButton.addEventListener("click", () => {
      row.remove();
      updateTotalCount();
    });

    row.append(input, removeButton);
    companionsContainer.appendChild(row);
    input.focus();
    updateTotalCount();
  }

  /**
   * Mostra uma mensagem de erro geral abaixo do formulário.
   * O alerta é ocultado novamente quando o usuário inicia outro envio.
   */
  function showFeedback(message) {
    feedback.textContent = message;
    feedback.className =
      "rounded-2xl px-4 py-3 text-sm border border-rose-400/40 bg-rose-500/15 text-rose-200";
    feedback.classList.remove("hidden");
  }

  function hideFeedback() {
    feedback.classList.add("hidden");
    feedback.textContent = "";
  }

  /**
   * Retorna somente os nomes preenchidos para evitar enviar acompanhantes vazios.
   */
  function getCompanionNames() {
    const companionFields = companionsContainer.querySelectorAll(
      'input[name="companionName"]',
    );

    return Array.from(companionFields)
      .map((input) => input.value.trim())
      .filter(Boolean);
  }

  /**
   * Monta o resumo exibido após a confirmação, incluindo a quantidade de pessoas.
   */
  function createConfirmationMessage(mainName, companions, totalPeople) {
    const companionDescription =
      companions.length > 0
        ? ` com ${companions.length} acompanhante(s) (${companions.join(", ")})`
        : " sem acompanhantes";
    const peopleLabel = totalPeople === 1 ? "pessoa" : "pessoas";

    return `${mainName}${companionDescription} — total de ${totalPeople} ${peopleLabel} registrado(s).`;
  }

  /**
   * Aceita somente o endereço de implantação Web App do Apps Script.
   * O link de compartilhamento da planilha não recebe requisições POST.
   */
  function isValidAppsScriptUrl(value) {
    try {
      const url = new URL(value);
      return (
        url.origin === "https://script.google.com" &&
        /^\/macros\/s\/[^/]+\/exec$/.test(url.pathname)
      );
    } catch {
      return false;
    }
  }

  addCompanionButton.addEventListener("click", addCompanionField);

  // Remove o aviso de campo obrigatório assim que o usuário digita o nome.
  mainNameInput.addEventListener("input", () => {
    if (!mainNameInput.value.trim()) {
      return;
    }

    mainNameError.classList.add("hidden");
    mainNameInput.classList.remove("border-rose-400");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideFeedback();

    const mainName = mainNameInput.value.trim();
    if (!mainName) {
      mainNameError.classList.remove("hidden");
      mainNameInput.classList.add("border-rose-400");
      mainNameInput.focus();
      return;
    }

    if (!isValidAppsScriptUrl(APPS_SCRIPT_URL)) {
      showFeedback(
        "O endereço do Web App do Apps Script não está configurado. Cole a URL de implantação terminada em /exec no arquivo script.js.",
      );
      return;
    }

    const companions = getCompanionNames();
    const totalPeople = companions.length + 1;
    const payload = {
      dataEnvio: new Date().toISOString(),
      nomePrincipal: mainName,
      acompanhantes: companions,
      totalPessoas: totalPeople,
    };

    // Evita envios duplicados e informa visualmente que a requisição está em andamento.
    submitButton.disabled = true;
    const originalButtonText = submitButton.textContent;
    submitButton.textContent = "Enviando...";

    try {
      // O Apps Script não libera a resposta ao navegador neste modo; o envio fica opaco.
      await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });

      confirmationSummary.textContent = createConfirmationMessage(
        mainName,
        companions,
        totalPeople,
      );
      form.classList.add("hidden");
      confirmationCard.classList.remove("hidden");
    } catch (error) {
      showFeedback(
        "Não foi possível enviar sua confirmação agora. Tente novamente em instantes.",
      );
    } finally {
      // O botão é reativado tanto após sucesso quanto após erro.
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
    }
  });

  // Limpa os dados e retorna ao formulário para registrar outra confirmação.
  newRsvpButton.addEventListener("click", () => {
    form.reset();
    companionsContainer.innerHTML = "";
    companionIndex = 0;
    updateTotalCount();
    hideFeedback();
    confirmationCard.classList.add("hidden");
    form.classList.remove("hidden");
    mainNameInput.focus();
  });

  // O envio começa sempre com uma pessoa (o convidado principal).
  updateTotalCount();
});
