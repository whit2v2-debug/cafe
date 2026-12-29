const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
function updateScrolling() {
  document.documentElement.style.scrollBehavior = motion.matches ? "auto" : "smooth";
}
updateScrolling();
motion.addEventListener("change", updateScrolling);

const preview = document.querySelector("#preview");
const photo = preview.querySelector("img");
const caption = preview.querySelector("#caption");

for (const image of document.querySelectorAll("#menu dt img")) {
  const label = image.closest("dt").textContent.trim();
  const price = image.closest("div").querySelector("dd").textContent;
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.setAttribute("aria-label", label + " 사진 크게 보기");
  trigger.setAttribute("aria-haspopup", "dialog");
  image.replaceWith(trigger);
  trigger.append(image);
  trigger.addEventListener("click", () => {
    photo.src = image.src;
    photo.alt = label;
    caption.textContent = label + "  " + price;
    preview.showModal();
  });
}

preview.addEventListener("click", (event) => {
  if (event.target !== photo) preview.close();
});
const form = document.querySelector("#memo-form");
const nickname = form.querySelector("#nickname");
const drink = form.querySelector("#drink");
const quantity = form.querySelector("#quantity");
const pickup = form.querySelector("#pickup");
const list = document.querySelector("#memos");
const message = document.querySelector("#memo-status");
const storageKey = "roastery-gangneung.memos.v1";

for (const item of document.querySelectorAll("#menu dt")) {
  const name = item.textContent.trim();
  drink.add(new Option(name, name));
}

function validate(field) {
  let error = "";
  if (field === nickname) {
    if (!field.value.trim()) error = "별명을 입력해 주세요.";
    else if (field.value.length > 20) error = "별명은 20자까지 입력할 수 있어요.";
  }
  if (field === drink && !field.value) error = "메뉴를 선택해 주세요.";
  if (field === quantity && !field.validity.valid) {
    error = field.validity.valueMissing && !field.validity.badInput
      ? "개수를 입력해 주세요." : "1부터 10까지 정수로 입력해 주세요.";
  }
  if (field === pickup && !field.validity.valid) error = "찾을 시간을 완성하거나 비워 주세요.";
  document.getElementById(field.id + "-error").textContent = error;
  field.setAttribute("aria-invalid", String(Boolean(error)));
  return !error;
}

const fields = [nickname, drink, quantity, pickup];
for (const field of fields) {
  field.addEventListener("input", () => {
    if (field.getAttribute("aria-invalid") === "true") validate(field);
  });
}

function readMemos() {
  const data = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
  if (!Array.isArray(data)) throw new Error("메모 형식 오류");
  return data;
}

let displayed = [];
let editing = null;
const saveButton = form.querySelector('[type="submit"]');
const cancelEdit = document.querySelector("#cancel-edit");

function setEditing(memo) {
  editing = memo;
  form.reset();
  cancelEdit.hidden = !memo;
  saveButton.textContent = memo ? "수정 내용 저장" : "저장";
  message.textContent = "";
  for (const field of fields) {
    field.removeAttribute("aria-invalid");
    document.getElementById(field.id + "-error").textContent = "";
    if (memo) field.value = memo[field.id] ?? "";
  }
}

cancelEdit.addEventListener("click", () => setEditing(null));

function persist(next) {
  if (JSON.stringify(readMemos()) !== JSON.stringify(displayed)) {
    message.textContent = "다른 창에서 목록이 바뀌었어요. 새로고침 후 다시 시도해 주세요.";
    return false;
  }
  localStorage.setItem(storageKey, JSON.stringify(next));
  renderMemos(next);
  return true;
}

function renderMemos(memos) {
  displayed = memos;
  list.replaceChildren();
  for (const memo of memos) {
    const row = document.createElement("li");
    const name = document.createElement("strong");
    const order = document.createElement("span");
    const time = document.createElement("span");
    name.textContent = memo.nickname;
    order.textContent = memo.drink + " · " + memo.quantity + "잔";
    time.textContent = "찾을 시간 " + (memo.pickup || "미정");
    const actions = document.createElement("div");
    actions.className = "memo-actions";
    const edit = document.createElement("button");
    const remove = document.createElement("button");
    edit.textContent = "고치기";
    remove.textContent = "지우기";
    edit.addEventListener("click", () => {
      setEditing(memo);
      nickname.focus({preventScroll:true});
      form.scrollIntoView({block:"start"});
    });
    remove.addEventListener("click", () => {
      try {
        if (!persist(displayed.filter(item => item !== memo))) return;
        if (editing === memo) setEditing(null);
        message.textContent = "메모를 지웠어요.";
      } catch {
        message.textContent = "메모를 지우지 못했어요. 브라우저 저장 설정을 확인해 주세요.";
      }
    });
    actions.append(edit, remove);
    row.append(name, order, time, actions);
    list.append(row);
  }
}

try {
  renderMemos(readMemos());
} catch {
  message.textContent = "이 브라우저에서 메모를 불러올 수 없어요.";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  message.textContent = "";
  const invalid = fields.filter(field => !validate(field));
  if (invalid.length) {
    invalid[0].focus();
    return;
  }
  try {
    const memo = {
      nickname: nickname.value.trim(), drink: drink.value,
      quantity: quantity.valueAsNumber, pickup: pickup.value
    };
    const next = editing ? displayed.map(item => item === editing ? memo : item) : [memo, ...displayed];
    if (!persist(next)) return;
    setEditing(null);
    message.textContent = "메모를 저장했어요.";
    list.children[next.indexOf(memo)].scrollIntoView({block:"nearest"});
  } catch {
    message.textContent = "저장하지 못했어요. 브라우저의 저장 설정과 여유 공간을 확인해 주세요.";
  }
});
