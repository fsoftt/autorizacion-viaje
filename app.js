(function () {
  "use strict";
  var CFG = window.CONFIG;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $("pad"), pad;
  var state = { file: null, payload: null, busy: false };

  $("evento").textContent = "Viaje a " + CFG.DESTINO + " el " + CFG.FECHA_VIAJE + " con la " + CFG.BANDA + ".";

  var DECL = [
    "Declaro que soy el acudiente del (la) menor, que los datos suministrados son verídicos y que firmo esta autorización bajo mi responsabilidad.",
    "Entiendo que la falsificación de firmas o la falsedad en documentos constituye un delito conforme al Código Penal colombiano (Ley 599 de 2000) y acarrea responsabilidad penal.",
    "Autorizo el tratamiento de mis datos personales y los del (la) menor, conforme a la Ley 1581 de 2012, únicamente para gestionar esta autorización de viaje."
  ];

  function resizeCanvas() {
    var data = pad && !pad.isEmpty() ? pad.toData() : null;
    var ratio = Math.max(window.devicePixelRatio || 1, 1);
    canvas.width = canvas.offsetWidth * ratio;
    canvas.height = canvas.offsetHeight * ratio;
    canvas.getContext("2d").scale(ratio, ratio);
    pad.clear();
    if (data) pad.fromData(data);
  }
  pad = new SignaturePad(canvas, { backgroundColor: "rgb(255,255,255)", penColor: "rgb(0,0,0)" });
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  $("borrar").addEventListener("click", function () { pad.clear(); });

  function setStatus(msg, cls) { var e = $("estado"); e.textContent = msg; e.className = cls || ""; }

  function validate() {
    var errs = {};
    var v = function (id) { return $(id).value.trim(); };
    if (v("acudiente").length < 3) errs.acudiente = "Ingrese el nombre completo.";
    if (!/^\d{5,11}$/.test(v("cedula"))) errs.cedula = "Solo números, entre 5 y 11 dígitos.";
    if (!/^3\d{9}$/.test(v("telefono"))) errs.telefono = "Celular colombiano de 10 dígitos que empiece por 3.";
    if (v("menor").length < 3) errs.menor = "Ingrese el nombre completo del menor.";
    if (!v("tipoDoc")) errs.tipoDoc = "Seleccione el tipo de documento.";
    if (v("numDoc").length < 3) errs.numDoc = "Ingrese el número de documento.";
    if (pad.isEmpty()) errs.pad = "La firma es obligatoria.";
    if (!($("d1").checked && $("d2").checked && $("d3").checked)) errs.decl = "Debe aceptar las tres declaraciones.";
    document.querySelectorAll(".err").forEach(function (e) { e.textContent = errs[e.dataset["for"]] || ""; });
    var first = Object.keys(errs)[0];
    if (first) {
      var t = first === "decl" ? $("d1") : $(first);
      t.focus();
    }
    return !first;
  }

  function bogota(d) {
    var p = {};
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
      .formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    var iso = p.year + "-" + p.month + "-" + p.day + "T" + p.hour + ":" + p.minute + ":" + p.second + "-05:00";
    var legible = new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", dateStyle: "long", timeStyle: "medium" }).format(d) + " (hora de Colombia)";
    return { iso: iso, legible: legible, stamp: p.year + p.month + p.day + "-" + p.hour + p.minute };
  }

  // Student name as typed (accents and spaces kept), minus characters invalid in file names.
  function nombreArchivo(s) {
    var limpio = s.normalize("NFC").replace(/[\\/:*?"<>|\x00-\x1f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
    return (limpio || "menor") + ".pdf";
  }

  async function sha256(text) {
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }

  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.from(b, function (x) { return x.toString(16).padStart(2, "0"); }).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  }

  function buildPdf(d) {
    var jsPDF = window.jspdf.jsPDF;
    var doc = new jsPDF({ unit: "mm", format: "a4" });
    var W = 210, M = 22, TW = W - 2 * M, y = 24;
    doc.setFont("helvetica", "bold"); doc.setFontSize(14);
    var title = doc.splitTextToSize("AUTORIZACIÓN DEL ACUDIENTE PARA VIAJE DE MENOR DE EDAD", TW);
    doc.text(title, W / 2, y, { align: "center" }); y += title.length * 7 + 8;

    doc.setFont("helvetica", "normal"); doc.setFontSize(11.5);
    var paras = [
      "Yo, " + d.acudiente + ", identificado(a) con cédula de ciudadanía No. " + d.cedula + ", en calidad de acudiente del (la) menor " + d.menor + ", identificado(a) con " + d.tipoDoc + " No. " + d.numDoc + ", autorizo su participación en el viaje al municipio de " + CFG.DESTINO + " el día " + CFG.FECHA_VIAJE + ".",
      "El desplazamiento se realizará en presentación de la " + CFG.BANDA + ", con el fin de participar en las actividades programadas por la organización del evento.",
      "Para constancia, firmo la presente autorización."
    ];
    paras.forEach(function (p) {
      var l = doc.splitTextToSize(p, TW);
      doc.text(l, M, y); y += l.length * 5.8 + 5;
    });
    y += 4;
    [["Nombre del acudiente", d.acudiente], ["Cédula de ciudadanía", d.cedula], ["Teléfono de contacto", d.telefono]].forEach(function (r) {
      doc.setFont("helvetica", "bold"); doc.text(r[0] + ":", M, y);
      doc.setFont("helvetica", "normal");
      var l = doc.splitTextToSize(r[1], TW - 55);
      doc.text(l, M + 55, y); y += 7 * l.length;
    });
    y += 2;
    doc.setFont("helvetica", "bold"); doc.text("Firma:", M, y); y += 2;
    var sw = 70, sh = 28;
    doc.addImage(d.sigPng, "PNG", M, y, sw, sh); y += sh;
    doc.setLineWidth(0.3); doc.line(M, y, M + 80, y); y += 5;
    doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.text(d.acudiente, M, y); y += 12;

    doc.setDrawColor(150); doc.line(M, y, W - M, y); y += 6;
    doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.text("Constancia de firma electrónica", M, y); y += 5.5;
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5);
    var lines = ["Fecha y hora de firma: " + d.t.legible + " | " + d.t.iso, "Identificador único: " + d.id];
    DECL.forEach(function (t, i) { lines.push("Declaración " + (i + 1) + " - Aceptado: " + t); });
    lines.push("SHA-256 de la imagen de la firma: " + d.hash);
    lines.forEach(function (t) {
      var l = doc.splitTextToSize(t, TW);
      doc.text(l, M, y); y += l.length * 4 + 1.5;
    });
    return doc.output("blob");
  }

  function blobToBase64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(",")[1]); };
      r.onerror = function () { rej(r.error); };
      r.readAsDataURL(blob);
    });
  }

  async function upload() {
    if (!CFG.APPS_SCRIPT_URL) {
      setStatus("PDF generado. Aviso: almacenamiento no configurado, el documento no se guardó en Drive. Descárguelo o compártalo.", "warn");
      return false;
    }
    setStatus("Subiendo autorización…");
    try {
      var r = await fetch(CFG.APPS_SCRIPT_URL, { method: "POST", body: JSON.stringify(state.payload), headers: { "Content-Type": "text/plain;charset=utf-8" } });
      var j = await r.json();
      if (!j || !j.ok) throw new Error((j && j.error) || "Respuesta inválida");
      setStatus("Autorización guardada correctamente. Ahora puede compartirla por WhatsApp.", "ok");
      $("reintentar").hidden = true;
      return true;
    } catch (e) {
      setStatus("No se pudo guardar la autorización (" + e.message + "). Puede reintentar, descargar o compartir el PDF.", "error");
      $("reintentar").hidden = false;
      return false;
    }
  }

  $("form").addEventListener("submit", async function (ev) {
    ev.preventDefault();
    if (state.busy || !validate()) return;
    state.busy = true; $("enviar").disabled = true;
    setStatus("Generando PDF…");
    try {
      var v = function (id) { return $(id).value.trim(); };
      var t = bogota(new Date());
      var sigPng = pad.toDataURL("image/png");
      var d = { acudiente: v("acudiente"), cedula: v("cedula"), telefono: v("telefono"), menor: v("menor"), tipoDoc: v("tipoDoc"), numDoc: v("numDoc"), sigPng: sigPng, t: t, id: uuid(), hash: await sha256(sigPng) };
      var blob = buildPdf(d);
      var filename = nombreArchivo(d.menor);
      state.file = new File([blob], filename, { type: "application/pdf" });
      state.payload = { filename: filename, pdfBase64: await blobToBase64(blob),
        meta: { acudiente: d.acudiente, cedula: d.cedula, menor: d.menor, docMenor: d.tipoDoc + " " + d.numDoc, telefono: d.telefono, fecha: t.iso, id: d.id } };
      $("resultado").hidden = false;
      await upload();
      $("resultado").scrollIntoView({ behavior: "smooth" });
    } catch (e) {
      setStatus("Error al generar el PDF: " + e.message, "error");
      $("enviar").disabled = false;
    } finally { state.busy = false; }
  });

  $("reintentar").addEventListener("click", async function () {
    $("reintentar").disabled = true; await upload(); $("reintentar").disabled = false;
  });

  function download() {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(state.file); a.download = state.file.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
  }
  $("descargar").addEventListener("click", download);

  $("whatsapp").addEventListener("click", async function () {
    var title = "Autorización de viaje", text = "Adjunto la autorización firmada para el viaje a " + CFG.DESTINO + " el " + CFG.FECHA_VIAJE + ".";
    if (navigator.canShare && navigator.canShare({ files: [state.file] })) {
      try { await navigator.share({ files: [state.file], title: title, text: text }); return; }
      catch (e) { if (e.name === "AbortError") return; }
    }
    download();
    window.open("https://wa.me/?text=" + encodeURIComponent(text + " (Adjunte el PDF descargado: " + state.file.name + ")"), "_blank", "noopener");
  });

  $("nueva").addEventListener("click", function () {
    $("form").reset(); pad.clear(); resizeCanvas();
    state.file = null; state.payload = null;
    $("resultado").hidden = true; $("reintentar").hidden = true;
    $("enviar").disabled = false; setStatus("");
    document.querySelectorAll(".err").forEach(function (e) { e.textContent = ""; });
    window.scrollTo({ top: 0 });
  });
})();
