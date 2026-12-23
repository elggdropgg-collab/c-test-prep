// Простой тест: массив вопросов, рендер, проверка ответов.

var questions = [
  {
    text: "Что вернёт fopen(), если файл не найден?",
    options: ["0", "NULL", "-1", "Пустую строку"],
    correct: 1
  },
  {
    text: "Сколько вернёт fscanf(f, \"%d %d\", &n, &m), если в файле только одно число?",
    options: ["1", "0", "EOF", "Зависит от числа"],
    correct: 0
  },
  {
    text: "Как правильно освободить матрицу 3x4, выделенную двойным циклом malloc?",
    options: [
      "Просто free(a)",
      "free(a[0]); free(a); free(a[1]); free(a[2])",
      "free(a[0]); free(a[1]); free(a[2]); free(a)",
      "Ничего освобождать не нужно"
    ],
    correct: 2
  },
  {
    text: "Чему равно -17 % 10 в языке C?",
    options: ["3", "7", "-7", "Ошибка компиляции"],
    correct: 2
  },
  {
    text: "Что должна вернуть функция чтения матрицы при ошибке?",
    options: ["0", "Пустой массив", "NULL", "-1"],
    correct: 2
  },
  {
    text: "Зачем в функции параметры int **out, int *count?",
    options: [
      "Для красоты",
      "Массив создаётся внутри функции, а вернуть можно только одно значение",
      "Так требует компилятор",
      "Чтобы ускорить программу"
    ],
    correct: 1
  },
  {
    text: "Что не так: int **a = malloc(3 * 4 * sizeof(int)); a[0][0] = 5;",
    options: [
      "Всё правильно",
      "Нужно sizeof(char) вместо sizeof(int)",
      "a[0] содержит мусор, а не адрес выделенной памяти",
      "Нужно использовать calloc вместо malloc"
    ],
    correct: 2
  }
];

var box = document.getElementById("quiz-box");

// Рендерим вопросы
for (var i = 0; i < questions.length; i++) {
  var q = questions[i];
  var div = document.createElement("div");
  div.className = "quiz-question";
  div.id = "q" + i;

  var p = document.createElement("p");
  p.textContent = (i + 1) + ". " + q.text;
  div.appendChild(p);

  for (var j = 0; j < q.options.length; j++) {
    var label = document.createElement("label");
    var input = document.createElement("input");
    input.type = "radio";
    input.name = "q" + i;
    input.value = j;
    label.appendChild(input);
    label.appendChild(document.createTextNode(" " + q.options[j]));
    div.appendChild(label);
  }

  box.appendChild(div);
}

// Проверка ответов
document.getElementById("check-btn").onclick = function () {
  var score = 0;

  for (var i = 0; i < questions.length; i++) {
    var div = document.getElementById("q" + i);
    var selected = document.querySelector('input[name="q' + i + '"]:checked');

    div.classList.remove("correct", "wrong");

    if (selected && Number(selected.value) === questions[i].correct) {
      div.classList.add("correct");
      score++;
    } else {
      div.classList.add("wrong");
    }
  }

  var result = document.getElementById("quiz-result");
  result.textContent = "Правильных ответов: " + score + " из " + questions.length;
};
