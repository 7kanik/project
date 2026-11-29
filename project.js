// Questions. "answer" is the number of the correct option (0 to 3).
const subjects = [
  {
    name: "Web Development",
    questions: [
      { question: "Which language is used to structure a web page?", options: ["CSS", "HTML", "JavaScript", "Python"], answer: 1, explain: "HTML builds the structure of a web page." },
      { question: "Which CSS property changes the text color?", options: ["font-style", "background", "color", "text-align"], answer: 2, explain: "The color property changes the text color." },
      { question: "Which keyword creates a constant in JavaScript?", options: ["var", "let", "const", "static"], answer: 2, explain: "A const variable cannot be changed later." },
      { question: "Which HTML tag creates a link?", options: ["link", "a", "href", "url"], answer: 1, explain: "The a tag creates a link. href is only its attribute." },
      { question: "Which symbol starts a single-line comment in JavaScript?", options: ["#", "$$", "//", "**"], answer: 2, explain: "Two slashes (//) comment out one line." }
    ]
  },
  {
    name: "Computer Basics",
    questions: [
      { question: "What does CPU stand for?", options: ["Central Processing Unit", "Computer Personal Unit", "Central Program Utility", "Control Processing Unit"], answer: 0, explain: "CPU means Central Processing Unit." },
      { question: "Which of these is an output device?", options: ["Keyboard", "Mouse", "Monitor", "Scanner"], answer: 2, explain: "A monitor shows the output. The others are input devices." },
      { question: "Which memory loses its data when the power is off?", options: ["ROM", "RAM", "Hard disk", "SSD"], answer: 1, explain: "RAM is temporary memory." },
      { question: "Which digits does the binary system use?", options: ["0 and 1", "1 to 8", "0 to 9", "A to F"], answer: 0, explain: "Binary uses only 0 and 1." },
      { question: "Which of these is an operating system?", options: ["Chrome", "Oracle", "Linux", "Python"], answer: 2, explain: "Linux is an operating system. Chrome is a browser." }
    ]
  },
  {
    name: "General Aptitude",
    questions: [
      { question: "What is 15% of 200?", options: ["20", "25", "30", "35"], answer: 2, explain: "200 x 15 / 100 = 30." },
      { question: "What comes next: 2, 4, 8, 16, ?", options: ["24", "30", "32", "36"], answer: 2, explain: "Every number is doubled, so 16 x 2 = 32." },
      { question: "A train goes 120 km in 2 hours. What is its speed?", options: ["50 km/h", "60 km/h", "70 km/h", "80 km/h"], answer: 1, explain: "Speed = distance / time = 120 / 2 = 60." },
      { question: "Which word is the opposite of ancient?", options: ["Old", "Modern", "Historic", "Antique"], answer: 1, explain: "Ancient means very old, so modern is the opposite." },
      { question: "How many minutes are there in 3.5 hours?", options: ["180", "200", "210", "240"], answer: 2, explain: "3.5 x 60 = 210 minutes." }
    ]
  }
];

const secondsPerQuestion = 40;
const letters = ["A", "B", "C", "D"];

// variables used by the whole program
let user = null;
let authMode = "login";
let mode = "exam";
let subjectNo = 0;
let items = [];        // questions of this attempt (shuffled)
let answers = [];      // selected option of each question, null if not answered
let flags = [];        // true if the question is flagged
let removed = [];      // options removed by 50-50
let lifeUsed = false;
let streak = 0;
let bestStreak = 0;
let current = 0;
let timeLeft = 0;
let timer = null;

// ---------- small helper functions ----------

function el(id) {
  return document.getElementById(id);
}

function getData(key, defaultValue) {
  const text = localStorage.getItem(key);
  if (text === null) {
    return defaultValue;
  }
  return JSON.parse(text);
}

function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function shuffle(list) {
  return list.slice().sort(function () {
    return Math.random() - 0.5;
  });
}

// show one page and hide the others
function showPage(name) {
  const pages = ["authPage", "homePage", "quizPage", "resultPage"];
  for (let i = 0; i < pages.length; i++) {
    el(pages[i]).classList.add("hidden");
  }
  el(name).classList.remove("hidden");
  window.scrollTo(0, 0);
}

// add one row (left text and right text) to a list
function addRow(listId, left, right) {
  const li = document.createElement("li");
  const a = document.createElement("span");
  const b = document.createElement("span");
  a.textContent = left;
  b.textContent = right;
  li.appendChild(a);
  li.appendChild(b);
  el(listId).appendChild(li);
}

// ---------- dark mode ----------

function setTheme(theme) {
  if (theme === "dark") {
    document.body.classList.add("dark");
    el("themeBtn").textContent = "Light mode";
  } else {
    document.body.classList.remove("dark");
    el("themeBtn").textContent = "Dark mode";
  }
  saveData("theme", theme);
}

function changeTheme() {
  if (document.body.classList.contains("dark")) {
    setTheme("light");
  } else {
    setTheme("dark");
  }
}

// ---------- login and register ----------

function switchTab(tab) {
  authMode = tab;
  el("authMsg").textContent = "";

  if (tab === "login") {
    el("loginTab").classList.add("on");
    el("registerTab").classList.remove("on");
    el("nameBox").classList.add("hidden");
    el("authBtn").textContent = "Log in";
  } else {
    el("registerTab").classList.add("on");
    el("loginTab").classList.remove("on");
    el("nameBox").classList.remove("hidden");
    el("authBtn").textContent = "Register";
  }
}

function submitAuth(event) {
  event.preventDefault();

  const name = el("name").value.trim();
  const email = el("email").value.trim().toLowerCase();
  const pass = el("pass").value;
  const users = getData("users", {});

  if (email === "" || email.indexOf("@") === -1) {
    el("authMsg").textContent = "Enter a valid email.";
    return;
  }
  if (pass.length < 6) {
    el("authMsg").textContent = "Password must have at least 6 characters.";
    return;
  }

  if (authMode === "register") {
    if (name === "") {
      el("authMsg").textContent = "Enter your name.";
      return;
    }
    if (users[email] !== undefined) {
      el("authMsg").textContent = "This email is already registered.";
      return;
    }
    users[email] = { name: name, pass: pass };
    saveData("users", users);
  } else {
    if (users[email] === undefined || users[email].pass !== pass) {
      el("authMsg").textContent = "Wrong email or password.";
      return;
    }
  }

  user = { email: email, name: users[email].name };
  saveData("loggedIn", user);
  el("authForm").reset();
  showHome();
}

function logout() {
  clearInterval(timer);
  user = null;
  saveData("loggedIn", null);
  el("userName").classList.add("hidden");
  el("logoutBtn").classList.add("hidden");
  showPage("authPage");
}

// ---------- home page ----------

function showHome() {
  clearInterval(timer);
  el("userName").textContent = user.name;
  el("userName").classList.remove("hidden");
  el("logoutBtn").classList.remove("hidden");
  el("hello").textContent = "Hello, " + user.name;

  setMode(mode);
  showSubjects();
  showHistory();
  showBoard();
  showPage("homePage");
}

function setMode(newMode) {
  mode = newMode;
  if (mode === "exam") {
    el("examBtn").classList.add("on");
    el("practiceBtn").classList.remove("on");
  } else {
    el("practiceBtn").classList.add("on");
    el("examBtn").classList.remove("on");
  }
}

function showSubjects() {
  let html = "";
  for (let i = 0; i < subjects.length; i++) {
    const count = subjects[i].questions.length;
    html += '<button class="subject" onclick="startQuiz(' + i + ')">';
    html += subjects[i].name;
    html += "<span>" + count + " questions, " + count * secondsPerQuestion + " seconds</span>";
    html += "</button>";
  }
  el("subjectList").innerHTML = html;
}

// last 5 attempts of this student
function showHistory() {
  const scores = getData("scores", []);
  el("history").innerHTML = "";
  let shown = 0;

  for (let i = scores.length - 1; i >= 0 && shown < 5; i--) {
    if (scores[i].email === user.email) {
      addRow("history", scores[i].subject, scores[i].score + "/" + scores[i].total);
      shown++;
    }
  }

  if (shown === 0) {
    addRow("history", "No attempts yet", "");
  }
}

// top 5 students (only exam mode scores are counted)
function showBoard() {
  const scores = getData("scores", []);
  const best = {};

  for (let i = 0; i < scores.length; i++) {
    if (scores[i].mode === "practice") {
      continue;
    }
    const percent = Math.round(scores[i].score / scores[i].total * 100);
    const email = scores[i].email;
    if (best[email] === undefined || percent > best[email].percent) {
      best[email] = { name: scores[i].name, percent: percent };
    }
  }

  const list = [];
  for (const email in best) {
    list.push(best[email]);
  }
  list.sort(function (a, b) {
    return b.percent - a.percent;
  });

  el("board").innerHTML = "";
  for (let i = 0; i < list.length && i < 5; i++) {
    addRow("board", (i + 1) + ". " + list[i].name, list[i].percent + "%");
  }
  if (list.length === 0) {
    addRow("board", "No scores yet", "");
  }
}

// ---------- quiz ----------

function startQuiz(no) {
  subjectNo = no;
  const list = shuffle(subjects[no].questions);

  items = [];
  answers = [];
  flags = [];
  removed = [];

  for (let i = 0; i < list.length; i++) {
    // make the options shuffled and remember which one is correct
    const options = [];
    for (let j = 0; j < list[i].options.length; j++) {
      options.push({ text: list[i].options[j], correct: j === list[i].answer });
    }
    items.push({ question: list[i].question, options: shuffle(options), explain: list[i].explain });
    answers.push(null);
    flags.push(false);
    removed.push([]);
  }

  current = 0;
  lifeUsed = false;
  streak = 0;
  bestStreak = 0;
  timeLeft = items.length * secondsPerQuestion;
  el("subjectName").textContent = subjects[no].name + " (" + mode + ")";
  el("quizMsg").textContent = "";

  clearInterval(timer);
  timer = setInterval(tick, 1000);
  showTimer();
  showQuestion();
  showPage("quizPage");
}

function tick() {
  timeLeft--;
  showTimer();
  if (timeLeft <= 0) {
    submitQuiz(true);
  }
}

function showTimer() {
  let m = Math.floor(timeLeft / 60);
  let s = timeLeft % 60;
  if (m < 10) { m = "0" + m; }
  if (s < 10) { s = "0" + s; }
  el("timer").textContent = m + ":" + s;

  if (timeLeft <= 30) {
    el("timer").classList.add("low");
  } else {
    el("timer").classList.remove("low");
  }
}

// in practice mode the answer is locked after selecting
function isLocked() {
  return mode === "practice" && answers[current] !== null;
}

function showQuestion() {
  const item = items[current];
  el("qNumber").textContent = "Question " + (current + 1) + " of " + items.length;
  el("qText").textContent = item.question;

  showOptions(item);
  showExplain(item);
  showDots();

  if (mode === "practice" && streak >= 2) {
    el("streak").textContent = "Streak: " + streak;
  } else {
    el("streak").textContent = "";
  }

  el("prevBtn").disabled = current === 0;
  el("nextBtn").disabled = current === items.length - 1;
  el("lifelineBtn").disabled = lifeUsed || isLocked();
  el("lifelineBtn").textContent = lifeUsed ? "50-50 (used)" : "50-50";
  el("flagBtn").textContent = flags[current] ? "Remove flag" : "Flag question";
}

function showOptions(item) {
  let html = "";
  for (let i = 0; i < item.options.length; i++) {
    let style = "option";

    if (removed[current].indexOf(i) !== -1) {
      style += " removed";
    } else if (isLocked()) {
      if (item.options[i].correct) {
        style += " correct";
      } else if (answers[current] === i) {
        style += " wrong";
      }
    } else if (answers[current] === i) {
      style += " selected";
    }

    html += '<button class="' + style + '" onclick="pickOption(' + i + ')">';
    html += letters[i] + ". " + item.options[i].text + "</button>";
  }
  el("options").innerHTML = html;
}

function showExplain(item) {
  if (isLocked()) {
    let start = "Wrong. ";
    if (item.options[answers[current]].correct) {
      start = "Correct! ";
    }
    el("explain").textContent = start + item.explain;
    el("explain").classList.remove("hidden");
  } else {
    el("explain").classList.add("hidden");
  }
}

// numbered buttons (filled = answered, dashed = flagged)
function showDots() {
  let html = "";
  let done = 0;

  for (let i = 0; i < items.length; i++) {
    let style = "dot";
    if (answers[i] !== null) {
      style += " answered";
      done++;
    }
    if (flags[i]) {
      style += " flagged";
    }
    if (i === current) {
      style += " current";
    }
    html += '<button class="' + style + '" onclick="goTo(' + i + ')">' + (i + 1) + "</button>";
  }

  el("dots").innerHTML = html;
  el("progressFill").style.width = done / items.length * 100 + "%";
}

function pickOption(no) {
  if (isLocked()) {
    return;
  }
  answers[current] = no;
  el("quizMsg").textContent = "";

  if (mode === "practice") {
    if (items[current].options[no].correct) {
      streak++;
      if (streak > bestStreak) {
        bestStreak = streak;
      }
    } else {
      streak = 0;
    }
  }
  showQuestion();
}

// 50-50 removes two wrong options
function useLifeline() {
  if (lifeUsed || isLocked()) {
    return;
  }

  const wrong = [];
  for (let i = 0; i < items[current].options.length; i++) {
    if (!items[current].options[i].correct && answers[current] !== i) {
      wrong.push(i);
    }
  }

  const two = shuffle(wrong);
  removed[current] = [two[0], two[1]];
  lifeUsed = true;
  showQuestion();
}

function toggleFlag() {
  flags[current] = !flags[current];
  showQuestion();
}

function next() {
  if (current < items.length - 1) {
    current++;
    showQuestion();
  }
}

function prev() {
  if (current > 0) {
    current--;
    showQuestion();
  }
}

function goTo(no) {
  current = no;
  showQuestion();
}

// keyboard: 1-4 or A-D to answer, arrow keys to move, F to flag
document.addEventListener("keydown", function (event) {
  if (el("quizPage").classList.contains("hidden")) {
    return;
  }
  const key = event.key.toLowerCase();

  if (key >= "1" && key <= "4") {
    pickOption(Number(key) - 1);
  } else if (key >= "a" && key <= "d") {
    pickOption(key.charCodeAt(0) - 97);
  } else if (key === "arrowright") {
    next();
  } else if (key === "arrowleft") {
    prev();
  } else if (key === "f") {
    toggleFlag();
  }
});

// ---------- submit and score ----------

function submitQuiz(timeUp) {
  let unanswered = 0;
  let flagged = 0;
  for (let i = 0; i < answers.length; i++) {
    if (answers[i] === null) { unanswered++; }
    if (flags[i]) { flagged++; }
  }

  if (!timeUp && (unanswered > 0 || flagged > 0)) {
    const ok = confirm("Unanswered: " + unanswered + ", flagged: " + flagged + ". Submit anyway?");
    if (!ok) {
      return;
    }
  }

  clearInterval(timer);

  // check the answers and count the score
  let score = 0;
  for (let i = 0; i < items.length; i++) {
    if (answers[i] !== null && items[i].options[answers[i]].correct) {
      score++;
    }
  }

  const total = items.length;
  const percent = Math.round(score / total * 100);
  const timeTaken = total * secondsPerQuestion - timeLeft;

  // save the score
  const scores = getData("scores", []);
  scores.push({
    email: user.email,
    name: user.name,
    subject: subjects[subjectNo].name,
    mode: mode,
    score: score,
    total: total
  });
  saveData("scores", scores);

  showResult(score, total, percent, timeUp);
  showStats(score, total - score - unanswered, unanswered, timeTaken);
  showReview();
  showPage("resultPage");

  if (percent >= 70) {
    confetti();
  }
}

function showResult(score, total, percent, timeUp) {
  el("scoreText").textContent = score + " / " + total;

  let title = "";
  let msg = "";
  if (percent === 100) {
    title = "Full marks!";
    msg = "You answered every question correctly.";
  } else if (percent >= 70) {
    title = "Well done!";
    msg = "You scored " + percent + "%.";
  } else if (percent >= 40) {
    title = "Good try";
    msg = "You scored " + percent + "%. Check the review and try again.";
  } else {
    title = "Keep practicing";
    msg = "You scored " + percent + "%. Check the review and try again.";
  }

  if (timeUp) {
    title = "Time is up. " + title;
  }
  el("resultTitle").textContent = title;
  el("resultMsg").textContent = msg;
}

function statBox(value, label) {
  return '<div class="stat"><b>' + value + "</b>" + label + "</div>";
}

function showStats(correct, wrong, skipped, timeTaken) {
  let html = statBox(correct, "Correct") + statBox(wrong, "Wrong") + statBox(skipped, "Skipped");
  html += statBox(timeTaken + " s", "Time taken");
  if (mode === "practice") {
    html += statBox(bestStreak, "Best streak");
  }
  el("stats").innerHTML = html;
}

// every question with my answer, the correct answer and the explanation
function showReview() {
  let html = "";

  for (let i = 0; i < items.length; i++) {
    const item = items[i];

    let correctNo = 0;
    for (let j = 0; j < item.options.length; j++) {
      if (item.options[j].correct) {
        correctNo = j;
      }
    }

    const right = answers[i] === correctNo;
    let myAnswer = "Not answered";
    if (answers[i] !== null) {
      myAnswer = letters[answers[i]] + ". " + item.options[answers[i]].text;
    }

    html += '<div class="card review-card ' + (right ? "right" : "") + '">';
    html += "<h4>" + (i + 1) + ". " + item.question + "</h4>";
    html += '<p>Your answer: <span class="' + (right ? "good-text" : "bad-text") + '">' + myAnswer + "</span></p>";
    if (!right) {
      html += '<p>Correct answer: <span class="good-text">' + letters[correctNo] + ". " + item.options[correctNo].text + "</span></p>";
    }
    html += '<p class="muted">' + item.explain + "</p>";
    html += "</div>";
  }

  el("review").innerHTML = html;
}

// falling pieces for a good score
function confetti() {
  const colors = ["gold", "navy", "green", "firebrick", "steelblue"];
  let html = "";
  for (let i = 0; i < 50; i++) {
    const left = Math.random() * 100;
    const delay = Math.random() * 1.5;
    html += '<div class="piece" style="left:' + left + "%; background:" + colors[i % 5] + "; animation-delay:" + delay + 's"></div>';
  }
  el("confetti").innerHTML = html;
  setTimeout(function () {
    el("confetti").innerHTML = "";
  }, 5000);
}

function restartQuiz() {
  startQuiz(subjectNo);
}

// ---------- start ----------

setTheme(getData("theme", "light"));

const savedUser = getData("loggedIn", null);
if (savedUser !== null) {
  user = savedUser;
  showHome();
} else {
  showPage("authPage");
}