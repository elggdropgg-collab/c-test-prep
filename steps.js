// Данные курса: теория, стартовый код, данные для задачи и ожидаемый ответ.
// Каждый шаг: title, theory (HTML), files (стартовые файлы),
// data (содержимое data.txt), expected (ожидаемый вывод), hint, require.

var DATA_V1 = "5 5\n0 8 5 -7 17\n2 6 7 -1 3\n-7 6 -9 2 3\n17 23 27 4 35\n1 2 7 4 37\n";
var DATA_V4 = "4 6\n5 2 4 2 6 9\n6 8 9 12 4 3\n8 7 5 15 9 13\n6 8 9 4 10 12\n";
// тот же вывод, но без первой строки с размерами (для шагов, где просят только матрицу)
var DATA_V1_MATRIX = "0 8 5 -7 17\n2 6 7 -1 3\n-7 6 -9 2 3\n17 23 27 4 35\n1 2 7 4 37\n";

// Готовые matrix.h / matrix.c (навык освоен на шаге 5) — выдаём как есть на
// шагах 6 и 8, чтобы ученик сосредоточился на алгоритме решения задачи.
var MATRIX_H_SRC =
  "#ifndef MATRIX_H\n#define MATRIX_H\n\n" +
  "int **read_matrix(const char *filename, int *rows, int *cols);\n" +
  "void free_matrix(int **a, int rows);\n\n" +
  "#endif\n";

var MATRIX_C_SRC =
  "#include <stdio.h>\n#include <stdlib.h>\n#include \"matrix.h\"\n\n" +
  "int **read_matrix(const char *filename, int *rows, int *cols) {\n" +
  "    FILE *f = fopen(filename, \"r\");\n" +
  "    if (f == NULL) return NULL;\n" +
  "    if (fscanf(f, \"%d %d\", rows, cols) != 2) { fclose(f); return NULL; }\n\n" +
  "    int **a = malloc(*rows * sizeof(int *));\n" +
  "    if (a == NULL) { fclose(f); return NULL; }\n" +
  "    for (int i = 0; i < *rows; i++) {\n" +
  "        a[i] = malloc(*cols * sizeof(int));\n" +
  "        if (a[i] == NULL) {\n" +
  "            for (int j = 0; j < i; j++) free(a[j]);\n" +
  "            free(a); fclose(f); return NULL;\n" +
  "        }\n" +
  "        for (int j = 0; j < *cols; j++)\n" +
  "            if (fscanf(f, \"%d\", &a[i][j]) != 1) {\n" +
  "                for (int k = 0; k <= i; k++) free(a[k]);\n" +
  "                free(a); fclose(f); return NULL;\n" +
  "            }\n" +
  "    }\n" +
  "    fclose(f);\n" +
  "    return a;\n" +
  "}\n\n" +
  "void free_matrix(int **a, int rows) {\n" +
  "    for (int i = 0; i < rows; i++) free(a[i]);\n" +
  "    free(a);\n" +
  "}\n";

var STEPS = [

  // ========== ШАГ 1 ==========
  {
    id: "hello",
    title: "Шаг 1. Первая программа и компиляция",
    theory:
      "<p>Программа на C — это обычный текстовый файл с расширением <code>.c</code>. " +
      "Компьютер его не понимает: нужен <b>компилятор</b> (gcc), который превращает код " +
      "в исполняемый файл. В терминале это выглядит так:</p>" +
      "<pre><code>gcc main.c -o app    &lt;- собрали программу\n./app               &lt;- запустили</code></pre>" +
      "<p>Минимальная программа на C всегда выглядит одинаково:</p>" +
      "<pre><code>#include &lt;stdio.h&gt;   // подключить ввод-вывод (printf)\n\nint main(void) {     // точка входа, с неё начинается выполнение\n    printf(\"Hello, C!\\n\");\n    return 0;         // 0 = программа завершилась без ошибок\n}</code></pre>" +
      "<p><b>Задание:</b> напиши программу, которая печатает строку <code>Hello, C!</code>. " +
      "Собери её командой <code>make</code> и отправь на проверку командой <code>check</code>.</p>",
    files: {
      "main.c":
        "#include <stdio.h>\n\n" +
        "int main(void) {\n" +
        "    // TODO: напечатай строку 'Hello, C!'\n" +
        "    return 0;\n" +
        "}\n"
    },
    data: null,
    expected: "Hello, C!",
    hint: "printf(\"Hello, C!\\n\");",
    require: []
  },

  // ========== ШАГ 2 ==========
  {
    id: "file-read",
    title: "Шаг 2. Чтение матрицы из файла",
    theory:
      "<p>По условию задачи элементы матрицы лежат в текстовом файле. Первая строка — " +
      "размеры (число строк и столбцов), дальше идут сами элементы. Файл уже лежит " +
      "в твоей папке как <code>data.txt</code> — посмотри его командой <code>cat data.txt</code>.</p>" +
      "<p>Три функции, которые нужно знать:</p>" +
      "<ul>" +
      "<li><code>FILE *f = fopen(\"data.txt\", \"r\")</code> — открыть файл на чтение. " +
      "Если файла нет, вернётся <code>NULL</code> — <b>проверка обязательна!</b></li>" +
      "<li><code>fscanf(f, \"%d %d\", &amp;n, &amp;m)</code> — прочитать числа. " +
      "Возвращает <b>число успешно прочитанных элементов</b>. Прочиталось не 2 — ошибка.</li>" +
      "<li><code>fclose(f)</code> — закрыть файл. Вызывается всегда, на каждом пути выхода.</li>" +
      "</ul>" +
      "<p><b>Задание:</b> открой <code>data.txt</code>, прочитай размеры <code>n</code> и <code>m</code>, " +
      "напечатай их, а затем все элементы по строкам (каждая строка — через <code>\\n</code>).</p>",
    files: {
      "main.c":
        "#include <stdio.h>\n\n" +
        "int main(void) {\n" +
        "    FILE *f = fopen(\"data.txt\", \"r\");\n" +
        "    if (f == NULL) return 1;\n\n" +
        "    int n, m;\n" +
        "    // TODO: прочитай n и m через fscanf\n\n" +
        "    // TODO: напечатай n и m\n\n" +
        "    // TODO: прочитай все n*m элементов и напечатай по строкам\n" +
        "    // совет: внешний цикл по строкам, внутренний по столбцам,\n" +
        "    // после каждой строки печатай '\\n'\n\n" +
        "    fclose(f);\n" +
        "    return 0;\n" +
        "}\n"
    },
    data: DATA_V1,
    expected: DATA_V1,
    hint: "fscanf(f, \"%d %d\", &n, &m) читает размеры. В двойном цикле: fscanf(f, \"%d\", &x), printf(\"%d \", x), а после внутреннего цикла — printf(\"\\n\").",
    require: ["fscanf", "fclose"]
  },

  // ========== ШАГ 3 ==========
  {
    id: "dyn-matrix",
    title: "Шаг 3. Динамическая матрица (int**)",
    theory:
      "<p>По примечаниям к задаче <b>статические массивы использовать нельзя</b>, " +
      "и матрицу нельзя представлять одним одномерным массивом. Значит, матрица должна " +
      "выделяться в памяти динамически. Правильная схема — массив указателей на строки:</p>" +
      "<pre><code>int **a = malloc(rows * sizeof(int *));  // массив строк\nfor (int i = 0; i &lt; rows; i++)\n    a[i] = malloc(cols * sizeof(int));  // каждая строка\n\na[i][j]  // элемент матрицы — как обычный двусерный доступ</code></pre>" +
      "<p>Освобождение — <b>в обратном порядке</b>: сначала каждая строка, потом массив указателей:</p>" +
      "<pre><code>for (int i = 0; i &lt; rows; i++)\n    free(a[i]);\nfree(a);</code></pre>" +
      "<p>Частая ошибка на тесте: <code>malloc(rows * cols * sizeof(int))</code> + " +
      "«псевдоматрица» <code>a[i][j]</code>. Это одномерный массив — так делать запрещено, " +
      "и указатели при этом содержат мусор (undefined behavior).</p>" +
      "<p><b>Задание:</b> напиши функцию <code>read_matrix(filename, &amp;rows, &amp;cols)</code>, " +
      "которая читает матрицу из файла и возвращает <code>int**</code>. В <code>main</code> " +
      "напечатай матрицу и освободи память.</p>" +
      "<p>Обрати внимание: функция возвращает только одно значение, поэтому размеры " +
      "передаются через указатели <code>int *rows, int *cols</code>.</p>",
    files: {
      "main.c":
        "#include <stdio.h>\n#include <stdlib.h>\n\n" +
        "// TODO: напиши функцию чтения матрицы из файла\n" +
        "// int **read_matrix(const char *filename, int *rows, int *cols)\n\n" +
        "int main(void) {\n" +
        "    int rows, cols;\n" +
        "    int **a = read_matrix(\"data.txt\", &rows, &cols);\n" +
        "    if (a == NULL) return 1;\n\n" +
        "    // TODO: напечатай матрицу по строкам\n\n" +
        "    // TODO: освободи память (строки, потом массив указателей)\n" +
        "    return 0;\n" +
        "}\n"
    },
    data: DATA_V1,
    expected: DATA_V1_MATRIX,
    hint: "Внутри read_matrix: fopen, fscanf размеров, malloc массива строк, в цикле malloc каждой строки и чтение элементов. Проверяй каждый malloc на NULL.",
    require: ["malloc", "free", "int **read_matrix"]
  },

  // ========== ШАГ 4 ==========
  {
    id: "free-mem",
    title: "Шаг 4. Ошибки и освобождение памяти",
    theory:
      "<p>В примечаниях к задаче сказано: <b>ошибки при работе с памятью — серьёзная ошибка</b>. " +
      "Что это значит на практике:</p>" +
      "<ul>" +
      "<li>Каждый <code>malloc</code> проверяется на <code>NULL</code>.</li>" +
      "<li>Если память выделить частично (например, 3 строки из 5) и произошла ошибка — " +
      "нужно освободить <b>всё уже выделенное</b> и вернуть <code>NULL</code>. " +
      "Иначе — утечка памяти.</li>" +
      "<li><code>fclose(f)</code> вызывается на каждом пути выхода из функции.</li>" +
      "<li>В <code>main</code> после использования матрица обязана быть освобождена.</li>" +
      "</ul>" +
      "<pre><code>// шаблон «чистой» функции чтения\nif (a[i] == NULL) {\n    for (int j = 0; j &lt; i; j++) free(a[j]); // освободить готовое\n    free(a);                                // освободить массив строк\n    fclose(f);\n    return NULL;                            // сообщить об ошибке\n}</code></pre>" +
      "<p><b>Задание:</b> возьми решение шага 3 и доведи его до «чистого» вида: " +
      "очистка при каждой ошибке + отдельная функция <code>free_matrix(a, rows)</code>, " +
      "которую вызываешь в <code>main</code>. Вывод программы не изменится — " +
      "чекер проверит, что программа всё ещё работает правильно.</p>",
    files: {
      "main.c":
        "#include <stdio.h>\n#include <stdlib.h>\n\n" +
        "int **read_matrix(const char *filename, int *rows, int *cols) {\n" +
        "    // TODO: перепиши «чисто»: проверка fopen, fscanf, каждого malloc,\n" +
        "    // очистка всего выделенного при любой ошибке\n" +
        "    return NULL;\n" +
        "}\n\n" +
        "// TODO: напиши функцию free_matrix(int **a, int rows)\n\n" +
        "int main(void) {\n" +
        "    int rows, cols;\n" +
        "    int **a = read_matrix(\"data.txt\", &rows, &cols);\n" +
        "    if (a == NULL) return 1;\n\n" +
        "    // TODO: напечатай матрицу по строкам\n\n" +
        "    // TODO: вызови free_matrix\n" +
        "    return 0;\n" +
        "}\n"
    },
    data: DATA_V1,
    expected: DATA_V1_MATRIX,
    hint: "При ошибке на i-й строке: освободи a[0..i-1], потом a, потом fclose, потом return NULL. free_matrix: цикл free(a[i]) + free(a).",
    require: ["free_matrix", "fclose"]
  },

  // ========== ШАГ 5 ==========
  {
    id: "multifile",
    title: "Шаг 5. Многофайловый проект",
    theory:
      "<p>По требованиям задача сдаётся <b>многофайловым проектом</b>. Идея простая:</p>" +
      "<ul>" +
      "<li><code>matrix.h</code> — <b>заголовочный файл</b>: только объявления функций " +
      "(прототипы), без кода. Здесь же — защита от двойного подключения (include guards).</li>" +
      "<li><code>matrix.c</code> — <b>реализация</b>: здесь <code>#include \"matrix.h\"</code> " +
      "и тела функций.</li>" +
      "<li><code>main.c</code> — точка входа: подключает <code>\"matrix.h\"</code> и вызывает функции.</li>" +
      "</ul>" +
      "<pre><code>// matrix.h\n#ifndef MATRIX_H\n#define MATRIX_H\n\nint **read_matrix(const char *filename, int *rows, int *cols);\nvoid free_matrix(int **a, int rows);\n\n#endif</code></pre>" +
      "<pre><code>// matrix.c\n#include &lt;stdio.h&gt;\n#include &lt;stdlib.h&gt;\n#include \"matrix.h\"\n\n// ... тела функций ...</code></pre>" +
      "<p>Зачем так делать: код разложен по полкам, его легче читать и проверять, " +
      "а <code>main.c</code> остаётся коротким и понятным.</p>" +
      "<p><b>Задание:</b> разнеси решение шага 4 по трём файлам. Файлы <code>matrix.h</code> " +
      "и <code>matrix.c</code> создай командой <code>nano matrix.h</code> (откроется вкладка " +
      "в редакторе). В терминале компилируй все .c файлы сразу: <code>make</code>.</p>",
    files: {
      "matrix.h":
        "#ifndef MATRIX_H\n#define MATRIX_H\n\n// TODO: объявления функций read_matrix и free_matrix\n\n#endif\n",
      "matrix.c":
        "#include <stdio.h>\n#include <stdlib.h>\n#include \"matrix.h\"\n\n" +
        "// TODO: тела функций read_matrix и free_matrix (из шага 4)\n",
      "main.c":
        "#include <stdio.h>\n#include \"matrix.h\"\n\n" +
        "int main(void) {\n" +
        "    int rows, cols;\n" +
        "    int **a = read_matrix(\"data.txt\", &rows, &cols);\n" +
        "    if (a == NULL) return 1;\n\n" +
        "    // TODO: напечатай матрицу\n\n" +
        "    free_matrix(a, rows);\n" +
        "    return 0;\n" +
        "}\n"
    },
    data: DATA_V1,
    expected: DATA_V1_MATRIX,
    hint: "matrix.h — только прототипы между #ifndef/#define/#endif. matrix.c — тела функций. В main.c нечего добавлять, кроме печати.",
    requireFiles: ["matrix.h", "matrix.c", "main.c"],
    require: ["#ifndef MATRIX_H", "#endif"]
  },

  // ========== ШАГ 6 (алгоритмическая подготовка к РК) ==========
  {
    id: "min-index",
    title: "Шаг 6. Минимум строки и его индекс",
    theory:
      "<p>Первый строительный блок задач расчётно-графической части — <b>поиск минимума " +
      "в строке матрицы вместе с его позицией</b>. Он нужен и для варианта «элементы " +
      "<b>перед минимумом</b>», и для варианта «<b>кратные</b> минимуму».</p>" +
      "<p>Классический паттерн — запоминаем не само значение, а его <b>индекс</b>:</p>" +
      "<pre><code>int kmin = 0;                     // индекс текущего минимума\nfor (int j = 1; j &lt; cols; j++)\n    if (a[i][j] &lt; a[i][kmin])\n        kmin = j;                 // нашли меньше — запоминаем позицию</code></pre>" +
      "<p>Два важных момента:</p>" +
      "<ul>" +
      "<li>Сравниваем <b>значения</b> (<code>a[i][j] &lt; a[i][kmin]</code>), а сохраняем <b>индекс</b>.</li>" +
      "<li>Начинаем с <code>kmin = 0</code> и <code>j = 1</code>: если начать j с нуля, " +
      "первое же сравнение будет «элемент меньше себя» — безвредно, но лишнее.</li>" +
      "</ul>" +
      "<p>Чтение матрицы уже живёт в <code>matrix.c</code> (навык с шага 5) — эти файлы " +
      "открыты на вкладках и трогать их не нужно.</p>" +
      "<p><b>Задание:</b> для каждой строки выведи три числа через пробел: номер строки, " +
      "её минимум, индекс минимума. Каждый результат — с новой строки " +
      "(формат <code>printf(\"%d %d %d\\n\", i, min, kmin);</code>).</p>",
    files: {
      "matrix.h": MATRIX_H_SRC,
      "matrix.c": MATRIX_C_SRC,
      "main.c":
        "#include <stdio.h>\n#include <stdlib.h>\n#include \"matrix.h\"\n\n" +
        "int main(void) {\n" +
        "    int rows, cols;\n" +
        "    int **a = read_matrix(\"data.txt\", &rows, &cols);\n" +
        "    if (a == NULL) return 1;\n\n" +
        "    // TODO: для каждой строки найди минимум и его индекс (kmin)\n" +
        "    // TODO: выведи: номер строки, минимум, индекс — через пробел\n\n" +
        "    free_matrix(a, rows);\n" +
        "    return 0;\n" +
        "}\n"
    },
    data: DATA_V1,
    expected: "0 -7 3\n1 -1 3\n2 -9 2\n3 4 3\n4 1 0",
    hint: "Внутри цикла по i: int kmin = 0; for (int j = 1; j < cols; j++) if (a[i][j] < a[i][kmin]) kmin = j; затем printf(\"%d %d %d\\n\", i, a[i][kmin], kmin);",
    requireFiles: ["matrix.h", "matrix.c", "main.c"]
  },

  // ========== ШАГ 7 (алгоритмическая подготовка к РК) ==========
  {
    id: "number-checks",
    title: "Шаг 7. Проверки чисел: последняя цифра и чётность",
    theory:
      "<p>Второй строительный блок — <b>проверки отдельных чисел</b>, которые встречаются " +
      "в обоих вариантах: «оканчивается на 7», «чётное», «делится на …».</p>" +
      "<p><b>Последняя цифра.</b> Кажется, что достаточно <code>x % 10 == 7</code>, " +
      "но в C остаток сохраняет знак делимого: <code>-17 % 10 == -7</code>, а не 3! " +
      "Правильная проверка — по модулю:</p>" +
      "<pre><code>abs(x) % 10 == 7    // работает для 7, -17, 27, -7</code></pre>" +
      "<p>(<code>abs</code> живёт в <code>&lt;stdlib.h&gt;</code>.)</p>" +
      "<p><b>Чётность.</b> <code>x % 2 == 0</code> — для отрицательных тоже корректно: " +
      "<code>-4 % 2 == 0</code>.</p>" +
      "<p><b>Делимость.</b> «x делится на k» — это <code>x % k == 0</code>. Но если k может " +
      "быть нулём, это деление на ноль и программа аварийно падает — сначала проверяй " +
      "<code>k != 0</code>.</p>" +
      "<p><b>Задание:</b> прочитай матрицу из файла и для каждого элемента выведи его класс:</p>" +
      "<ul>" +
      "<li><code>e7</code> — если <code>abs(x) % 10 == 7</code> (приоритет у этой проверки);</li>" +
      "<li><code>even</code> — иначе, если <code>x % 2 == 0</code>;</li>" +
      "<li><code>other</code> — во всех остальных случаях.</li>" +
      "</ul>" +
      "<p>Классы печатай через пробел, каждый ряд матрицы — на своей строке.</p>",
    files: {
      "main.c":
        "#include <stdio.h>\n#include <stdlib.h>\n\n" +
        "int main(void) {\n" +
        "    FILE *f = fopen(\"data.txt\", \"r\");\n" +
        "    if (f == NULL) return 1;\n\n" +
        "    int n, m;\n" +
        "    if (fscanf(f, \"%d %d\", &n, &m) != 2) { fclose(f); return 1; }\n\n" +
        "    for (int i = 0; i &lt; n; i++) {\n" +
        "        // TODO: для каждого из m элементов:\n" +
        "        //   1) прочитай его: fscanf(f, \"%d\", &x)\n" +
        "        //   2) определи класс: abs(x) % 10 == 7 -> \"e7\",\n" +
        "        //      иначе x % 2 == 0 -> \"even\", иначе \"other\"\n" +
        "        //   3) напечатай класс через пробел\n" +
        "        printf(\"\\n\");\n" +
        "    }\n" +
        "    fclose(f);\n" +
        "    return 0;\n" +
        "}\n"
    },
    data: DATA_V1,
    expected: "even even other e7 e7\neven even e7 other other\ne7 even other even other\ne7 other e7 even other\nother even e7 even e7",
    hint: "if (abs(x) % 10 == 7) printf(\"e7 \"); else if (x % 2 == 0) printf(\"even \"); else printf(\"other \"); — и не забудь сначала считать сам элемент fscanf-ом.",
    require: ["abs"]
  },

  // ========== ШАГ 8 (алгоритмическая подготовка к РК) ==========
  {
    id: "two-pass",
    title: "Шаг 8. Два прохода: посчитать → malloc → заполнить",
    theory:
      "<p>Главный приём задач РК: результат — <b>одномерный массив</b>, а его размер " +
      "заранее <b>неизвестен</b>. Значит, работаем в два прохода:</p>" +
      "<ol>" +
      "<li><b>Первый проход:</b> считаем, сколько элементов подходит под условие " +
      "(счётчик <code>cnt</code>).</li>" +
      "<li>Если <code>cnt == 0</code> — по условию задач ничего не печатаем, " +
      "освобождаем память и возвращаем код ошибки.</li>" +
      "<li><b>Выделяем память:</b> <code>int *b = malloc(cnt * sizeof(int));</code> " +
      "(не забудь проверку на <code>NULL</code>).</li>" +
      "<li><b>Второй проход:</b> заполняем <code>b</code> подходящими элементами.</li>" +
      "<li>Печатаем через пробел, освобождаем <b>обе</b> памяти.</li>" +
      "</ol>" +
      "<pre><code>int cnt = 0;\nfor (i...) for (j...)\n    if (подходит(a[i][j])) cnt++;      // первый проход\n\nint *b = malloc(cnt * sizeof(int));     // память под результат\nint k = 0;\nfor (i...) for (j...)\n    if (подходит(a[i][j])) b[k++] = a[i][j];  // второй проход</code></pre>" +
      "<p>Почему именно так:malloc «с запасом» — это wasted memory и риск переполнения, " +
      "аmalloc по нулю — некорректно. Два прохода — единственный чистый способ.</p>" +
      "<p><b>Задание:</b> собери в одномерный массив <b>все чётные</b> элементы матрицы " +
      "(в порядке: строка за строкой, слева направо) и выведи их через пробел. " +
      "Если чётных нет — ничего не печатай и верни 1.</p>",
    files: {
      "matrix.h": MATRIX_H_SRC,
      "matrix.c": MATRIX_C_SRC,
      "main.c":
        "#include <stdio.h>\n#include <stdlib.h>\n#include \"matrix.h\"\n\n" +
        "int main(void) {\n" +
        "    int rows, cols;\n" +
        "    int **a = read_matrix(\"data.txt\", &rows, &cols);\n" +
        "    if (a == NULL) return 1;\n\n" +
        "    // TODO 1 (первый проход): посчитай чётные элементы в cnt\n" +
        "    // TODO 2: если cnt == 0 — free_matrix(a, rows) и return 1\n" +
        "    // TODO 3: int *b = malloc(cnt * sizeof(int)); проверь на NULL\n" +
        "    // TODO 4 (второй проход): заполни b чётными элементами\n" +
        "    // TODO 5: напечатай b через пробел\n" +
        "    // TODO 6: free(b) и free_matrix(a, rows)\n\n" +
        "    free_matrix(a, rows);\n" +
        "    return 0;\n" +
        "}\n"
    },
    data: DATA_V1,
    expected: "0 8 2 6 6 2 4 2 4",
    hint: "Условие чётности: a[i][j] % 2 == 0. Первый проход только считает, второй — пишет в b. В конце free(b) обязательно.",
    requireFiles: ["matrix.h", "matrix.c", "main.c"]
  },

  // ========== ШАГ 9 ==========
  {
    id: "variant1",
    title: "Шаг 9. Вариант 1: элементы, оканчивающиеся на 7",
    theory:
      "<p><b>Условие.</b> В одномерный массив перенести элементы, которые (1) заканчиваются " +
      "на цифру 7 <b>и</b> (2) стоят <b>перед минимальным</b> элементом своей строки. " +
      "Результат вывести в одну строку через пробел. Если таких элементов нет — ничего " +
      "не печатать, а <code>main</code> возвращает код ошибки.</p>" +
      "<p><b>Ловушка №1: отрицательные числа.</b> В языке C остаток от деления сохраняет " +
      "знак делимого: <code>-17 % 10 == -7</code>, а не 3! Поэтому проверка «оканчивается на 7» " +
      "должна быть такой:</p>" +
      "<pre><code>abs(x) % 10 == 7   // работает и для 7, и для -17, и для 27</code></pre>" +
      "<p><b>Ловушка №2: два прохода.</b> Размер одномерного результата заранее неизвестен. " +
      "Правильный приём: сначала <b>посчитать</b> подходящие элементы, потом выделить память " +
      "<code>malloc(count * sizeof(int))</code>, потом <b>записать</b>.</p>" +
      "<p><b>Алгоритм для каждой строки:</b></p>" +
      "<ol>" +
      "<li>Найти индекс минимума <code>kmin</code> (сравнивай элементы, запоминай номер <code>j</code>).</li>" +
      "<li>Пройти элементы с <code>j &lt; kmin</code> — это «перед минимумом».</li>" +
      "<li>Если <code>abs(a[i][j]) % 10 == 7</code> — элемент подходит.</li>" +
      "</ol>" +
      "<p>Данные в <code>data.txt</code> — матрица из условия варианта 1. " +
      "Правильный ответ: <code>7 -7 17 27</code>. Проверяй командой <code>check</code>.</p>",
    files: {
      "matrix.h":
        "#ifndef MATRIX_H\n#define MATRIX_H\n\nint **read_matrix(const char *filename, int *rows, int *cols);\nvoid free_matrix(int **a, int rows);\n\n#endif\n",
      "matrix.c":
        "#include <stdio.h>\n#include <stdlib.h>\n#include \"matrix.h\"\n\n" +
        "int **read_matrix(const char *filename, int *rows, int *cols) {\n" +
        "    FILE *f = fopen(filename, \"r\");\n" +
        "    if (f == NULL) return NULL;\n" +
        "    if (fscanf(f, \"%d %d\", rows, cols) != 2) { fclose(f); return NULL; }\n\n" +
        "    int **a = malloc(*rows * sizeof(int *));\n" +
        "    if (a == NULL) { fclose(f); return NULL; }\n" +
        "    for (int i = 0; i < *rows; i++) {\n" +
        "        a[i] = malloc(*cols * sizeof(int));\n" +
        "        if (a[i] == NULL) {\n" +
        "            for (int j = 0; j < i; j++) free(a[j]);\n" +
        "            free(a); fclose(f); return NULL;\n" +
        "        }\n" +
        "        for (int j = 0; j < *cols; j++)\n" +
        "            if (fscanf(f, \"%d\", &a[i][j]) != 1) {\n" +
        "                for (int k = 0; k <= i; k++) free(a[k]);\n" +
        "                free(a); fclose(f); return NULL;\n" +
        "            }\n" +
        "    }\n" +
        "    fclose(f);\n" +
        "    return a;\n" +
        "}\n\n" +
        "void free_matrix(int **a, int rows) {\n" +
        "    for (int i = 0; i < rows; i++) free(a[i]);\n" +
        "    free(a);\n" +
        "}\n",
      "main.c":
        "#include <stdio.h>\n#include <stdlib.h>\n#include <math.h>\n#include \"matrix.h\"\n\n" +
        "int main(void) {\n" +
        "    int rows, cols;\n" +
        "    int **a = read_matrix(\"data.txt\", &rows, &cols);\n" +
        "    if (a == NULL) return 1;\n\n" +
        "    // TODO 1: посчитать, сколько элементов оканчиваются на 7\n" +
        "    //         и стоят перед минимумом своей строки\n\n" +
        "    // TODO 2: если счётчик == 0: free_matrix + return 1\n\n" +
        "    // TODO 3: malloc под счётчик элементов, заполнить его\n\n" +
        "    // TODO 4: напечатать элементы через пробел\n\n" +
        "    free_matrix(a, rows);\n" +
        "    return 0;\n" +
        "}\n"
    },
    data: DATA_V1,
    expected: "7 -7 17 27",
    hint: "Ключевые строки: int kmin = 0; for j: if (a[i][j] < a[i][kmin]) kmin = j; затем for (j = 0; j < kmin; j++) if (abs(a[i][j]) % 10 == 7).",
    require: ["abs", "kmin", "malloc"]
  },

  // ========== ШАГ 10 ==========
  {
    id: "variant4",
    title: "Шаг 10. Вариант 4: чётные и кратные минимуму",
    theory:
      "<p><b>Условие.</b> В одномерный массив перенести <b>чётные</b> элементы, которые " +
      "<b>делятся на минимальный</b> элемент своей же строки, <b>но не равны ему</b>. " +
      "Вывод — в одну строку через пробел; если элементов нет — ничего не печатать, " +
      "<code>main</code> возвращает код ошибки.</p>" +
      "<p>Три проверки в одной:</p>" +
      "<pre><code>a[i][j] % 2 == 0          // чётное (для отрицательных тоже работает)\na[i][j] % kmin == 0       // делится на минимум строки\na[i][j] != kmin           // но не равно ему</code></pre>" +
      "<p><b>Ловушки:</b></p>" +
      "<ul>" +
      "<li>Минимум строки может быть <b>нулём</b> — тогда <code>x % kmin</code> это деление " +
      "на ноль (аварийное завершение). Добавь защиту: если <code>kmin == 0</code>, " +
      "условие «делится» считаем невыполнимым.</li>" +
      "<li>Чётность можно проверять и так: <code>x % 2 == 0</code> — для <code>-4</code> " +
      "остаток будет 0, всё корректно.</li>" +
      "</ul>" +
      "<p>Структура та же, что на шагах 8 и 9: два прохода (сначала посчитать, потом выделить " +
      "память и заполнить). Данные в <code>data.txt</code> — матрица варианта 4. " +
      "Правильный ответ: <code>4 6 6 12 8 12</code>.</p>",
    files: {
      "matrix.h":
        "#ifndef MATRIX_H\n#define MATRIX_H\n\nint **read_matrix(const char *filename, int *rows, int *cols);\nvoid free_matrix(int **a, int rows);\n\n#endif\n",
      "matrix.c":
        "#include <stdio.h>\n#include <stdlib.h>\n#include \"matrix.h\"\n\n" +
        "int **read_matrix(const char *filename, int *rows, int *cols) {\n" +
        "    FILE *f = fopen(filename, \"r\");\n" +
        "    if (f == NULL) return NULL;\n" +
        "    if (fscanf(f, \"%d %d\", rows, cols) != 2) { fclose(f); return NULL; }\n\n" +
        "    int **a = malloc(*rows * sizeof(int *));\n" +
        "    if (a == NULL) { fclose(f); return NULL; }\n" +
        "    for (int i = 0; i < *rows; i++) {\n" +
        "        a[i] = malloc(*cols * sizeof(int));\n" +
        "        if (a[i] == NULL) {\n" +
        "            for (int j = 0; j < i; j++) free(a[j]);\n" +
        "            free(a); fclose(f); return NULL;\n" +
        "        }\n" +
        "        for (int j = 0; j < *cols; j++)\n" +
        "            if (fscanf(f, \"%d\", &a[i][j]) != 1) {\n" +
        "                for (int k = 0; k <= i; k++) free(a[k]);\n" +
        "                free(a); fclose(f); return NULL;\n" +
        "            }\n" +
        "    }\n" +
        "    fclose(f);\n" +
        "    return a;\n" +
        "}\n\n" +
        "void free_matrix(int **a, int rows) {\n" +
        "    for (int i = 0; i < rows; i++) free(a[i]);\n" +
        "    free(a);\n" +
        "}\n",
      "main.c":
        "#include <stdio.h>\n#include <stdlib.h>\n#include \"matrix.h\"\n\n" +
        "int main(void) {\n" +
        "    int rows, cols;\n" +
        "    int **a = read_matrix(\"data.txt\", &rows, &cols);\n" +
        "    if (a == NULL) return 1;\n\n" +
        "    // TODO 1: для каждой строки найти минимум kmin\n" +
        "    // TODO 2: посчитать чётные элементы, кратные kmin, но не равные kmin\n" +
        "    //         (не забудь защиту от kmin == 0)\n" +
        "    // TODO 3: если счётчик == 0: free_matrix + return 1\n" +
        "    // TODO 4: malloc, заполнить, напечатать через пробел\n\n" +
        "    free_matrix(a, rows);\n" +
        "    return 0;\n" +
        "}\n"
    },
    data: DATA_V4,
    expected: "4 6 6 12 8 12",
    hint: "if (kmin != 0 && a[i][j] % 2 == 0 && a[i][j] % kmin == 0 && a[i][j] != kmin) — одна строка-условие.",
    require: ["kmin", "% 2", "malloc"]
  },

  // ========== ШАГ 11 ==========
  {
    id: "exam",
    title: "Шаг 11. Экзамен: реши обе задачи с нуля",
    theory:
      "<p>Финальный раунд. Выбери вариант сверху, открой <code>main.c</code> и напиши " +
      "<b>полное решение с нуля</b>: чтение матрицы из файла, обработка по условию, " +
      "вывод, очистка памяти. Файлы <code>matrix.h</code> и <code>matrix.c</code> " +
      "тоже должны быть (можно переписать их по памяти — это полезно!).</p>" +
      "<p>Порядок действий как на реальной сдаче:</p>" +
      "<ol>" +
      "<li><code>make</code> — собрать проект;</li>" +
      "<li><code>./app</code> — посмотреть вывод;</li>" +
      "<li><code>check</code> — отправить на проверку чекеру;</li>" +
      "<li>Переключи вариант в выпадающем списке и реши вторую задачу.</li>" +
      "</ol>" +
      "<p>Когда <code>check</code> засчитает оба варианта — курс пройден, 🎓 твой!</p>",
    files: {
      "matrix.h":
        "#ifndef MATRIX_H\n#define MATRIX_H\n\n// TODO: объявления функций\n\n#endif\n",
      "matrix.c":
        "#include <stdio.h>\n#include <stdlib.h>\n#include \"matrix.h\"\n\n" +
        "// TODO: read_matrix и free_matrix по памяти\n",
      "main.c":
        "#include <stdio.h>\n#include <stdlib.h>\n#include \"matrix.h\"\n\n" +
        "int main(void) {\n" +
        "    // TODO: полное решение выбранный вариант\n" +
        "    return 0;\n" +
        "}\n"
    },
    variants: [
      { name: "Вариант 1 (оканчиваются на 7, перед минимумом)", data: DATA_V1, expected: "7 -7 17 27" },
      { name: "Вариант 4 (чётные, кратные минимуму, не равны ему)", data: DATA_V4, expected: "4 6 6 12 8 12" }
    ],
    expected: null,
    hint: "Вспомни шаги 9 и 10 (а приёмы — на шагах 6–8). У варианта 1 проверка: abs(x) % 10 == 7. У варианта 4: x % 2 == 0 && x % kmin == 0 && x != kmin (и kmin != 0).",
    require: []
  }
];
