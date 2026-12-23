// Движок тренажёра: шаги, редактор, терминал-эмулятор, компиляция через Wandbox.
// Без библиотек — только чистый JavaScript, чтобы студентам было читать исходники.

var state = {
  stepIndex: 0,
  files: {},        // имя файла -> текст (редактируемые копии)
  activeFile: null, // текущая вкладка редактора
  variant: 0,       // выбранный вариант для шага-экзамена
  busy: false,      // идёт компиляция/запуск
  history: [],      // история команд терминала
  historyPos: -1,
  done: {}          // id шага -> true (пройденные шаги)
};

// ---------- элементы страницы ----------
var stepListEl = document.getElementById("step-list");
var stepTitleEl = document.getElementById("step-title");
var stepTheoryEl = document.getElementById("step-theory");
var tabsEl = document.getElementById("file-tabs");
var editorEl = document.getElementById("editor");
var terminalEl = document.getElementById("terminal");
var termInputEl = document.getElementById("term-input");
var variantSectionEl = document.getElementById("variant-section");
var variantSelectEl = document.getElementById("variant-select");
var diplomaEl = document.getElementById("diploma");
var progressTextEl = document.getElementById("progress-text");
var progressFillEl = document.getElementById("progress-fill");

// ---------- утилиты ----------

function currentStep() {
  return STEPS[state.stepIndex];
}

// Данные и ожидаемый ответ с учётом выбранного варианта (шаг-экзамен)
function currentData() {
  var step = currentStep();
  if (step.variants) return step.variants[state.variant].data;
  return step.data;
}

function currentExpected() {
  var step = currentStep();
  if (step.variants) return step.variants[state.variant].expected;
  return step.expected;
}

// Сравнение вывода с образцом: пробелы и переносы не важны
function normalize(s) {
  return String(s).trim().split(/\s+/).filter(Boolean).join(" ");
}

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// ---------- подсветка синтаксиса C в теории ----------

// Ключевые слова (NULL и служебные имена тоже считаем ключевыми по контракту)
var C_KEYWORDS = {
  "int": true, "char": true, "float": true, "double": true, "void": true,
  "if": true, "else": true, "for": true, "while": true, "do": true,
  "return": true, "break": true, "continue": true, "switch": true, "case": true,
  "default": true, "struct": true, "sizeof": true, "const": true, "static": true,
  "unsigned": true, "long": true, "short": true, "include": true, "define": true,
  "NULL": true, "printf": true, "scanf": true, "malloc": true, "calloc": true,
  "realloc": true, "free": true, "fopen": true, "fclose": true, "fread": true,
  "fwrite": true, "fputs": true, "fscanf": true, "fprintf": true
};

// Мастер-регулярка токенизатора. Приоритет альтернатив важен:
// 1) комментарии // и /* */, 2) строки и символы, 3) директивы #...,
// 4) числа, 5) идентификаторы. Флаг m нужен для ^ в директивах.
var C_TOKEN_RE = new RegExp(
  "(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)" +
  "|(\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])*')" +
  "|(^[\\t ]*#[^\\n]*)" +
  "|(\\b\\d+(?:\\.\\d+)?\\b)" +
  "|([A-Za-z_][A-Za-z0-9_]*)",
  "gm"
);

// Размечает C-код внутри <pre>(<code>) в root: токены -> span с классами
// tok-cm / tok-str / tok-pre / tok-num / tok-kw / tok-fn.
// Guard обязателен: в smoke-тестах DOM — заглушка без querySelectorAll.
function highlightTheory(root) {
  if (!root || typeof root.querySelectorAll !== "function") return;
  var pres = root.querySelectorAll("pre code");
  if (!pres || pres.length === 0) pres = root.querySelectorAll("pre");
  for (var i = 0; i < pres.length; i++) {
    var el = pres[i];
    var src = el.textContent || "";
    var out = "";
    var last = 0;
    C_TOKEN_RE.lastIndex = 0;
    var m;
    while ((m = C_TOKEN_RE.exec(src)) !== null) {
      if (m[0].length === 0) { C_TOKEN_RE.lastIndex++; continue; } // защита от зацикливания
      if (m.index > last) out += escapeHtml(src.slice(last, m.index));
      var tok = m[0];
      var cls = null;
      if (m[1]) cls = "tok-cm";
      else if (m[2]) cls = "tok-str";
      else if (m[3]) cls = "tok-pre";
      else if (m[4]) cls = "tok-num";
      else if (m[5]) {
        if (C_KEYWORDS[tok]) {
          cls = "tok-kw";
        } else if (/^\s*\(/.test(src.slice(m.index + tok.length))) {
          cls = "tok-fn"; // идентификатор перед ( — вызов функции
        }
      }
      out += cls ? '<span class="' + cls + '">' + escapeHtml(tok) + "</span>" : escapeHtml(tok);
      last = m.index + tok.length;
    }
    if (last < src.length) out += escapeHtml(src.slice(last));
    el.innerHTML = out;
  }
}

// ---------- сохранение прогресса ----------

function saveProgress() {
  localStorage.setItem("cprep-done", JSON.stringify(state.done));
}

function loadProgress() {
  try {
    state.done = JSON.parse(localStorage.getItem("cprep-done") || "{}") || {};
  } catch (e) {
    state.done = {};
  }
}

// ---------- сохранение кода по шагам (переживает перезагрузку страницы) ----------

function loadCodeStore() {
  try {
    return JSON.parse(localStorage.getItem("cprep-code") || "{}") || {};
  } catch (e) {
    return {};
  }
}

function saveCode() {
  var store = loadCodeStore();
  store[currentStep().id] = { files: state.files };
  localStorage.setItem("cprep-code", JSON.stringify(store));
}

// ---------- сайдбар с шагами ----------

function renderSidebar() {
  stepListEl.innerHTML = "";
  STEPS.forEach(function (step, i) {
    var li = document.createElement("li");
    var btn = document.createElement("button");
    btn.className = "step-btn";
    if (i === state.stepIndex) btn.classList.add("active");

    // бейдж: номер шага из заголовка «Шаг N. ...», для экзамена — эмодзи
    var mNum = /^Шаг\s+(\d+)\.\s*/.exec(step.title);
    var cleanName = step.title.replace(/^Шаг\s+\d+\.\s*/, "");
    var examPassed = state.done["exam-0"] && state.done["exam-1"];
    var badgeText, isDone;
    if (step.id === "exam") {
      // экзамен сдан, когда засчитаны оба варианта
      badgeText = examPassed ? "✅" : "🎓";
      isDone = !!examPassed;
    } else if (mNum) {
      badgeText = mNum[1];
      isDone = !!state.done[step.id];
    } else {
      badgeText = "•";
      isDone = !!state.done[step.id];
    }
    btn.innerHTML =
      '<span class="step-badge' + (isDone ? " done" : "") + '">' + badgeText + "</span>" +
      '<span class="step-name">' + escapeHtml(cleanName) + "</span>";
    btn.onclick = function () { loadStep(i); };
    li.appendChild(btn);
    stepListEl.appendChild(li);
  });

  var examDone = state.done["exam-0"] && state.done["exam-1"];
  diplomaEl.classList.toggle("hidden", !examDone);

  // полоса прогресса: экзамен засчитывается только когда решены оба варианта
  var doneCount = 0;
  STEPS.forEach(function (step) {
    if (step.id === "exam") {
      if (examDone) doneCount++;
    } else if (state.done[step.id]) {
      doneCount++;
    }
  });
  progressTextEl.textContent = doneCount + " / " + STEPS.length;
  progressFillEl.style.width = Math.round(doneCount / STEPS.length * 100) + "%";
}

// ---------- загрузка шага ----------

function loadStep(i) {
  state.stepIndex = i;
  var step = currentStep();

  // код этого шага: сохраняемый текст ученика, иначе стартовый
  var saved = loadCodeStore()[step.id];
  state.files = {};
  if (saved && saved.files && typeof saved.files === "object") {
    for (var sName in saved.files) {
      state.files[sName] = saved.files[sName];
    }
  }
  if (Object.keys(state.files).length === 0) {
    for (var name in step.files) state.files[name] = step.files[name];
  }
  state.activeFile = Object.keys(state.files)[0];

  stepTitleEl.textContent = step.title;
  stepTheoryEl.innerHTML = step.theory;
  highlightTheory(stepTheoryEl);

  // выпадающий список вариантов (только у экзамена)
  if (step.variants) {
    variantSectionEl.classList.remove("hidden");
    variantSelectEl.innerHTML = "";
    step.variants.forEach(function (v, idx) {
      var opt = document.createElement("option");
      opt.value = idx;
      opt.textContent = v.name;
      variantSelectEl.appendChild(opt);
    });
    variantSelectEl.value = state.variant;
  } else {
    variantSectionEl.classList.add("hidden");
  }

  renderTabs();
  renderEditor();
  renderSidebar();

  // приветствие в терминале
  terminalEl.innerHTML = "";
  printLine("── Эмулятор ПК ──────────────────────────────", "sys");
  printLine("Файлы в папке: " + Object.keys(state.files).join(", ") +
    (currentData() ? ", data.txt" : ""), "sys");
  printLine("Введи 'help', чтобы увидеть команды.", "sys");
}

// ---------- редактор ----------

function renderTabs() {
  tabsEl.innerHTML = "";
  Object.keys(state.files).forEach(function (name) {
    var tab = document.createElement("button");
    tab.className = "tab";
    if (name === state.activeFile) tab.classList.add("active");
    tab.textContent = name;
    tab.onclick = function () {
      // сохраняем текущий текст перед переключением
      state.files[state.activeFile] = editorEl.value;
      state.activeFile = name;
      renderTabs();
      renderEditor();
      saveCode();
    };
    tabsEl.appendChild(tab);
  });
}

function renderEditor() {
  editorEl.value = state.files[state.activeFile] || "";
}

// сохранение по мере печати (state.files хранит актуальный текст)
editorEl.addEventListener("input", function () {
  state.files[state.activeFile] = editorEl.value;
  saveCode();
});

// горячие клавиши редактора: Tab — отступ, Ctrl+Enter — запуск программы
editorEl.addEventListener("keydown", function (e) {
  if (e.key === "Tab") {
    e.preventDefault();
    var start = editorEl.selectionStart;
    var end = editorEl.selectionEnd;
    var v = editorEl.value;
    editorEl.value = v.slice(0, start) + "    " + v.slice(end);
    editorEl.selectionStart = editorEl.selectionEnd = start + 4;
    state.files[state.activeFile] = editorEl.value;
    saveCode();
  } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    runAndShow(true, false);
  }
});

document.getElementById("reset-btn").onclick = function () {
  var step = currentStep();
  if (!confirm("Сбросить все файлы к стартовому коду шага?")) return;
  state.files = {};
  for (var name in step.files) state.files[name] = step.files[name];
  var store = loadCodeStore();
  delete store[step.id];
  localStorage.setItem("cprep-code", JSON.stringify(store));
  renderTabs();
  renderEditor();
  printLine("Файлы сброшены к стартовому коду.", "sys");
};

variantSelectEl.onchange = function () {
  state.variant = Number(variantSelectEl.value);
  printLine("Выбран вариант: " + currentStep().variants[state.variant].name, "sys");
};

// ---------- терминал: вывод ----------

function printLine(text, cls) {
  var div = document.createElement("div");
  div.className = "term-line-out " + (cls || "");
  div.textContent = text;
  terminalEl.appendChild(div);
  terminalEl.scrollTop = terminalEl.scrollHeight;
}

function printBlock(text, cls) {
  // многострочный вывод (ошибки компилятора и т.п.)
  text.split("\n").forEach(function (line) { printLine(line, cls); });
}

// ---------- компиляция и запуск через Wandbox ----------

// Собирает единый код: все .c файлы + служебная обёртка.
// Обёртка: 1) записывает data.txt на диск, 2) вызывает main пользователя.
function buildCode() {
  var parts = [];
  parts.push("/* --- код пользователя --- */");

  var fileNames = Object.keys(state.files);
  // подставляем заголовочные файлы на место #include "..."
  fileNames.forEach(function (name) {
    if (!name.endsWith(".c")) return;
    var text = state.files[name];
    text = text.replace(/#[ \t]*include[ \t]*"([^"]+)"/g, function (m, header) {
      return state.files[header] !== undefined ? state.files[header] : m;
    });
    parts.push("/* " + name + " */\n" + text);
  });

  parts.push("/* --- служебная обёртка эмулятора --- */");
  parts.push("#undef main");
  parts.push("#include <stdio.h>");
  if (currentData()) {
    parts.push("static const char *EMU_DATA = " + JSON.stringify(currentData()) + ";");
    // настоящая точка входа: записывает data.txt и вызывает main пользователя
    parts.push(
      "int main(void) {" +
      "FILE *f = fopen(\"data.txt\", \"w\");" +
      "if (!f) return 2;" +
      "fputs(EMU_DATA, f);" +
      "fclose(f);" +
      "return user_main();" +
      "}"
    );
  } else {
    parts.push("int main(void) { return user_main(); }");
  }
  var code = "#define main user_main\n" + parts.join("\n");
  return code;
}

async function compileAndRun() {
  var body = {
    compiler: "gcc-head-c",
    code: buildCode(),
    stdin: "",
    save: false,
    "compiler-option": ["--std=c11", "-Wall"]
  };
  // Wandbox occasionally returns 504 — make 3 attempts
  var lastErr;
  for (var attempt = 0; attempt < 3; attempt++) {
    try {
      var res = await fetch("https://wandbox.org/api/compile.json", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } catch (e) {
      lastErr = e;
      if (attempt < 2) await new Promise(function (r) { setTimeout(r, 4000); });
    }
  }
  throw lastErr;
}

// ---------- команды терминала ----------

var COMMANDS = {
  help: function () {
    printBlock(
      "Команды эмулятора:\n" +
      "  ls              — список файлов в папке\n" +
      "  cat <файл>      — показать файл (например: cat data.txt)\n" +
      "  nano <файл>     — открыть файл в редакторе (вкладки выше)\n" +
      "  make            — скомпилировать проект (gcc *.c -o app)\n" +
      "  ./app           — запустить собранную программу\n" +
      "  check           — собрать, запустить и отправить ответ чекеру\n" +
      "  hint            — подсказка к заданию шага\n" +
      "  clear           — очистить экран терминала\n" +
      "\n" +
      "Горячие клавиши в редакторе:\n" +
      "  Tab             — отступ (4 пробела)\n" +
      "  Ctrl+Enter      — собрать и запустить программу",
      "sys");
  },

  ls: function () {
    var names = Object.keys(state.files);
    if (currentData()) names.push("data.txt");
    printLine(names.join("   "), "out");
  },

  cat: function (args) {
    var name = args[0];
    if (!name) { printLine("Укажи файл: cat main.c", "err"); return; }
    if (name === "data.txt") {
      if (!currentData()) { printLine("data.txt: нет данных на этом шаге", "err"); return; }
      printBlock(currentData(), "out");
      return;
    }
    if (state.files[name] === undefined) {
      printLine("nano: файл '" + name + "' не найден", "err");
      return;
    }
    printBlock(state.files[name], "out");
  },

  nano: function (args) {
    var name = args[0];
    if (!name) { printLine("Укажи файл: nano main.c", "err"); return; }
    if (state.files[name] === undefined) {
      // создаём новый файл (для шага с многофайловым проектом)
      state.files[name] = "";
      saveCode();
      printLine("Создан новый файл: " + name, "sys");
    }
    state.files[state.activeFile] = editorEl.value;
    state.activeFile = name;
    renderTabs();
    renderEditor();
    printLine("Файл " + name + " открыт в редакторе (вкладки выше).", "sys");
  },

  make: function () { return runAndShow(false); },
  gcc: function () { return runAndShow(false); },

  app: function () { return runAndShow(true); },

  check: function () { return runAndShow(true, true); },

  hint: function () {
    printLine("💡 " + currentStep().hint, "sys");
  },

  clear: function () {
    terminalEl.innerHTML = "";
  }
};

// Компиляция (+ запуск) и вывод результата в терминал
async function runAndShow(runProgram, doCheck) {
  if (state.busy) { printLine("Подожди: предыдущая команда ещё выполняется…", "err"); return; }

  // сохраняем текст из редактора
  state.files[state.activeFile] = editorEl.value;
  saveCode();

  state.busy = true;
  termInputEl.disabled = true;
  printLine(runProgram ? "$ ./app" : "$ make", "cmd");
  printLine("⏳ Компиляция… (обычно 2–5 секунд)", "sys");

  var result;
  try {
    result = await compileAndRun();
  } catch (e) {
    printLine("❌ Ошибка сети: " + e.message, "err");
    printLine("Проверь интернет и попробуй ещё раз.", "sys");
    state.busy = false;
    termInputEl.disabled = false;
    return;
  }

  // 1. ошибки компиляции
  if (result.compiler_error && result.compiler_error.trim() !== "") {
    printLine("❌ ОШИБКА КОМПИЛЯЦИИ:", "err");
    printBlock(result.compiler_error.trim(), "err");
    if (result.compiler_output && result.compiler_output.trim()) {
      printBlock(result.compiler_output.trim(), "warn");
    }
    finish(runProgram, doCheck, false);
    return;
  }

  // предупреждения компилятора показываем, но не считаем ошибкой
  if (result.compiler_output && result.compiler_output.trim()) {
    printBlock(result.compiler_output.trim(), "warn");
  }

  if (!runProgram) {
    printLine("✅ Компиляция успешна. Создан исполняемый файл: app", "ok");
    printLine("Запусти программу командой: ./app", "sys");
    finish(runProgram, doCheck, true);
    return;
  }

  // 2. запуск программы
  printLine("── запуск ─────────────────────────────────", "sys");
  if (result.program_output) {
    printBlock(result.program_output.replace(/\n$/, ""), "out");
  } else {
    printLine("(программа ничего не вывела)", "out");
  }
  printLine("── код возврата: " + (result.status === "0" ? "0 (успех)" : result.status) + " ───────────", "sys");

  if (result.message && result.message.trim()) {
    printLine("⚠ " + result.message.trim(), "warn");
  }

  finish(runProgram, doCheck, result.status === "0", result);
}

// Завершение команды: если это check — сравниваем с образцом
function finish(ranProgram, doCheck, compiledOk, result) {
  state.busy = false;
  termInputEl.disabled = false;
  termInputEl.focus();

  if (!doCheck || !compiledOk || !ranProgram) return;

  var step = currentStep();

  // проверка обязательных элементов решения (поля require / requireFiles у шага)
  var code = buildCode();
  if (step.requireFiles) {
    var missing = step.requireFiles.filter(function (f) {
      return state.files[f] === undefined || state.files[f].trim() === "";
    });
    if (missing.length > 0) {
      printLine("❌ Чекер: нет файлов (или они пустые): " + missing.join(", "), "err");
      return;
    }
  }
  if (step.require) {
    var notFound = step.require.filter(function (s) { return code.indexOf(s) === -1; });
    if (notFound.length > 0) {
      printLine("❌ Чекер: в коде не найдено: " + notFound.join(", "), "err");
      return;
    }
  }

  var expected = normalize(currentExpected());
  var actual = normalize(result.program_output);

  if (actual === expected) {
    printLine("✅ ЧЕКЕР: ответ верный!", "ok");
    // отметка о прохождении
    if (step.id === "exam") {
      state.done["exam-" + state.variant] = true;
    } else {
      state.done[step.id] = true;
    }
    saveProgress();
    renderSidebar();

    if (step.id === "exam" && state.done["exam-0"] && state.done["exam-1"]) {
      printLine("🎓 ЭКЗАМЕН СДАН: решены оба варианта! Курс пройден.", "ok");
    } else if (step.id === "exam") {
      printLine("Переключи вариант сверху и реши вторую задачу.", "sys");
    } else if (state.stepIndex < STEPS.length - 1) {
      printLine("Шаг пройден! Переходи к следующему шагу в меню слева.", "sys");
    }
  } else {
    printLine("❌ ЧЕКЕР: ответ не совпал.", "err");
    printLine("   Ожидалось: " + expected, "err");
    printLine("   Твой вывод: " + (actual === "" ? "(пусто)" : actual), "err");
    printLine("Совет: введи 'hint'.", "sys");
  }
}

// ---------- ввод команд ----------

termInputEl.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    var line = termInputEl.value.trim();
    termInputEl.value = "";
    if (line === "") return;

    state.history.push(line);
    state.historyPos = state.history.length;

    printLine("student@pc:~$ " + line, "cmd");

    var parts = line.split(/\s+/);
    var cmd = parts[0];

    // ./app и app — одна команда
    if (cmd === "./app" || cmd === "app") cmd = "app";
    // make / gcc / build — одна команда
    if (cmd === "build") cmd = "make";

    if (COMMANDS[cmd]) {
      var r = COMMANDS[cmd](parts.slice(1));
      // команды make/app/check асинхронные — busy снимет сам finish
      if (r && typeof r.catch === "function") r.catch(function (e) {
        printLine("❌ Неожиданная ошибка: " + e.message, "err");
        state.busy = false;
        termInputEl.disabled = false;
      });
    } else {
      printLine("Команда не найдена: " + cmd + ". Введи 'help'.", "err");
    }
  } else if (e.key === "ArrowUp") {
    if (state.historyPos > 0) {
      state.historyPos--;
      termInputEl.value = state.history[state.historyPos];
    }
    e.preventDefault();
  } else if (e.key === "ArrowDown") {
    if (state.historyPos < state.history.length - 1) {
      state.historyPos++;
      termInputEl.value = state.history[state.historyPos];
    } else {
      state.historyPos = state.history.length;
      termInputEl.value = "";
    }
    e.preventDefault();
  }
});

// ---------- старт ----------

loadProgress();
loadStep(0);
termInputEl.focus();
