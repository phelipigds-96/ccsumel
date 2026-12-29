/**
 * Google Apps Script — Integração Logística Sumel -> Google Agenda (agenda única)
 *
 * COMO CONFIGURAR (5 minutos):
 * 1. Acesse https://script.google.com/ com a conta Google dona da agenda.
 * 2. Clique em "Novo projeto", apague o código inicial e cole TODO este arquivo.
 * 3. (Opcional) Se quiser usar uma agenda específica em vez da principal,
 *    cole o ID dela em CALENDAR_ID abaixo (Configurações da agenda -> Integrar agenda).
 * 4. (Opcional) Se quiser proteger com senha, preencha SHARED_SECRET abaixo
 *    e coloque o mesmo valor na tela "Configurar Google Agenda" dentro do portal.
 * 5. Clique em "Implantar" -> "Nova implantação":
 *    - Tipo: App da Web
 *    - Executar como: Eu
 *    - Quem pode acessar: Qualquer pessoa
 * 6. Autorize o acesso ao Google Agenda e copie a URL terminada em /exec.
 * 7. Cole essa URL na tela de Logística -> botão "Google Agenda" dentro do portal.
 */

var CALENDAR_ID = ""; // Deixe vazio para usar a agenda principal da conta
var SHARED_SECRET = ""; // Opcional: se preencher, informe o mesmo valor no portal
var TIMEZONE_OFFSET = "-03:00"; // Horário de Brasília

function getTargetCalendar() {
  if (CALENDAR_ID && CALENDAR_ID.trim() !== "") {
    var cal = CalendarApp.getCalendarById(CALENDAR_ID.trim());
    if (cal) return cal;
  }
  return CalendarApp.getDefaultCalendar();
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

var UNIDADE_LABELS = {
  CD: "Depósito",
  F1: "Esteio",
  F2: "Sapucaia",
  F3: "São Leopoldo",
};

function getUnidadeLabel(code) {
  return UNIDADE_LABELS[code] || code || "Depósito";
}

function buildTitle(data) {
  var prefix = "[" + getUnidadeLabel(data.unidade) + "] ";
  var recusado = data.status_recebimento === "recusado";
  var statusTag = recusado ? "[RECUSADO] " : "";
  var alert = !recusado && data.tem_ocorrencia ? "⚠ " : "";
  return alert + statusTag + prefix + "NF " + (data.numero_nf || "-") + " — " + (data.fornecedor_nome || "Fornecedor");
}

function buildDescription(data) {
  var situacao = data.status_recebimento === "recusado" ? "RECUSADO" : "Recebimento";
  var lines = [
    "Situação: " + situacao,
    "Filial: " + getUnidadeLabel(data.unidade),
    "Nº Nota Fiscal: " + (data.numero_nf || "-"),
    "Fornecedor: " + (data.fornecedor_nome || "-"),
    "Volumes: " + (data.quantidade_volumes || "-"),
    "Conferente: " + (data.conferente_nome || "-"),
    "Horário: " + (data.hora_inicio || "-") + " às " + (data.hora_fim || "-"),
    "Ocorrência: " + (data.tem_ocorrencia ? "Sim — " + (data.ocorrencia_descricao || "") : "Sem ocorrência"),
  ];
  if (data.observacao) {
    lines.push("Observação: " + data.observacao);
  }
  if (data.created_by_name) {
    lines.push("Registrado por: " + data.created_by_name);
  }
  return lines.join("\n");
}

function parseDateTime(dateStr, timeStr) {
  var t = String(timeStr || "08:00").slice(0, 5);
  return new Date(dateStr + "T" + t + ":00" + TIMEZONE_OFFSET);
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    var body = JSON.parse(raw);

    if (SHARED_SECRET && body.secret !== SHARED_SECRET) {
      return jsonResponse({ ok: false, error: "Token inválido." });
    }

    var action = body.action || "create";
    var cal = getTargetCalendar();

    if (action === "delete") {
      var deleted = false;
      if (body.eventId) {
        var toDelete = cal.getEventById(body.eventId);
        if (!toDelete) {
          // Fallback caso o evento tenha sido criado na agenda principal antes de configurar CALENDAR_ID
          var defaultCal = CalendarApp.getDefaultCalendar();
          if (defaultCal && defaultCal.getId() !== cal.getId()) {
            toDelete = defaultCal.getEventById(body.eventId);
          }
        }
        if (toDelete) {
          toDelete.deleteEvent();
          deleted = true;
        }
      }
      return jsonResponse({ ok: true, deleted: deleted, eventId: body.eventId || null });
    }

    var data = body.data || body;
    var title = buildTitle(data);
    var description = buildDescription(data);
    var startTime = parseDateTime(data.data_recebimento, data.hora_inicio);
    var endTime = parseDateTime(data.data_recebimento, data.hora_fim);

    if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
      return jsonResponse({ ok: false, error: "Data ou hora inválida." });
    }
    if (endTime <= startTime) {
      endTime = new Date(startTime.getTime() + 30 * 60 * 1000);
    }

    var locationMap = {
      CD: "Depósito Sumel",
      F1: "Sumel Esteio",
      F2: "Sumel Sapucaia",
      F3: "Sumel São Leopoldo",
    };
    var location = locationMap[data.unidade] || data.unidade || "";

    if (action === "update" && body.eventId) {
      var existing = cal.getEventById(body.eventId);
      if (existing) {
        existing.setTitle(title);
        existing.setTime(startTime, endTime);
        existing.setDescription(description);
        existing.setLocation(location);
        if (data.status_recebimento === "recusado" || data.tem_ocorrencia) {
          existing.setColor(CalendarApp.EventColor.RED);
        }
        return jsonResponse({ ok: true, eventId: existing.getId() });
      }
    }

    var created = cal.createEvent(title, startTime, endTime, {
      description: description,
      location: location,
    });
    if (data.status_recebimento === "recusado" || data.tem_ocorrencia) {
      created.setColor(CalendarApp.EventColor.RED);
    }

    return jsonResponse({ ok: true, eventId: created.getId() });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doGet() {
  return jsonResponse({ ok: true, service: "Sumel Logística — Google Agenda Webhook" });
}
