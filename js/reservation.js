// オーナーのメールアドレスを実際のアドレスに変更してください。
const OWNER_EMAIL = "owner@example.com";

const STORAGE_KEY = "simple-reservation-v1";
const SLOT_TIMES = [
  "20:00", "20:30", "21:00", "21:30",
  "22:00", "22:30", "23:00", "23:30"
];

const slotGrid = document.getElementById("slot-grid");
const reservationList = document.getElementById("reservation-list");
const reservationStatus = document.getElementById("reservation-status");
const reservationDialog = document.getElementById("reservation-dialog");
const reservationForm = document.getElementById("reservation-form");
const reservationTime = document.getElementById("reservation-time");
const reservationError = document.getElementById("reservation-error");
const cancelDialog = document.getElementById("cancel-dialog");
const cancelForm = document.getElementById("cancel-form");
const cancelTime = document.getElementById("cancel-time");
const cancelError = document.getElementById("cancel-error");

let activeTime = "";
let cancelTimeValue = "";

function loadReservations() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(stored)) {
      return [];
    }

    return stored.filter((item) =>
      item &&
      SLOT_TIMES.includes(item.time) &&
      typeof item.name === "string" &&
      typeof item.email === "string"
    );
  } catch (error) {
    reservationStatus.textContent = "保存データを読み込めませんでした。";
    return [];
  }
}

function saveReservations(reservations) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reservations));
    return true;
  } catch (error) {
    return false;
  }
}

function setStatus(message) {
  reservationStatus.textContent = message;
}

function makeSlotButton(time, reservation) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "slot-button";
  button.dataset.time = time;

  const timeLabel = document.createElement("span");
  timeLabel.className = "slot-time";
  timeLabel.textContent = time;

  const statusLabel = document.createElement("span");
  statusLabel.className = "slot-status";
  statusLabel.textContent = reservation ? "予約済み" : "空き";

  button.append(timeLabel, statusLabel);

  if (reservation) {
    button.disabled = true;
    button.setAttribute("aria-label", `${time}は予約済みです`);
  } else {
    button.setAttribute("aria-label", `${time}を予約する`);
    button.addEventListener("click", () => openReservationDialog(time));
  }

  return button;
}

function renderSlots(reservations) {
  const reservationMap = new Map(reservations.map((item) => [item.time, item]));
  slotGrid.replaceChildren();

  SLOT_TIMES.forEach((time) => {
    slotGrid.append(makeSlotButton(time, reservationMap.get(time)));
  });
}

function makeTextCell(text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  return cell;
}

function renderList(reservations) {
  reservationList.replaceChildren();

  if (reservations.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.textContent = "予約はありません。";
    row.append(cell);
    reservationList.append(row);
    return;
  }

  reservations
    .slice()
    .sort((a, b) => SLOT_TIMES.indexOf(a.time) - SLOT_TIMES.indexOf(b.time))
    .forEach((reservation) => {
      const row = document.createElement("tr");
      const actionCell = document.createElement("td");
      const cancelButton = document.createElement("button");
      cancelButton.type = "button";
      cancelButton.textContent = "削除";
      cancelButton.addEventListener("click", () => openCancelDialog(reservation.time));
      actionCell.append(cancelButton);
      row.append(
        makeTextCell(reservation.time),
        makeTextCell(reservation.name),
        makeTextCell(reservation.email),
        actionCell
      );
      reservationList.append(row);
    });
}

function render() {
  const reservations = loadReservations();
  renderSlots(reservations);
  renderList(reservations);
}

function openReservationDialog(time) {
  activeTime = time;
  reservationTime.textContent = `${time} の予約を確保します。`;
  reservationError.textContent = "";
  reservationForm.reset();
  reservationDialog.showModal();
  document.getElementById("reservation-name").focus();
}

function openCancelDialog(time) {
  cancelTimeValue = time;
  cancelTime.textContent = `${time} の予約を削除します。`;
  cancelError.textContent = "";
  cancelForm.reset();
  cancelDialog.showModal();
  document.getElementById("cancel-email").focus();
}

reservationForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.getElementById("reservation-name").value.trim();
  const email = document.getElementById("reservation-email").value.trim();

  if (!name || !email) {
    reservationError.textContent = "名前とメールアドレスを入力してください。";
    return;
  }

  const reservations = loadReservations();
  if (reservations.some((item) => item.time === activeTime)) {
    reservationError.textContent = "この枠はすでに予約されています。";
    render();
    return;
  }

  reservations.push({ time: activeTime, name, email });
  if (!saveReservations(reservations)) {
    reservationError.textContent = "予約を保存できませんでした。ブラウザの保存容量を確認してください。";
    return;
  }

  reservationDialog.close();
  setStatus(`${activeTime} を予約しました。`);
  render();
});

cancelForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const email = document.getElementById("cancel-email").value.trim().toLowerCase();
  const reservations = loadReservations();
  const reservation = reservations.find((item) => item.time === cancelTimeValue);

  if (!reservation) {
    cancelError.textContent = "予約が見つかりませんでした。";
    render();
    return;
  }

  const canCancel =
    email === reservation.email.toLowerCase() ||
    email === OWNER_EMAIL.toLowerCase();

  if (!canCancel) {
    cancelError.textContent = "メールアドレスが一致しません。";
    return;
  }

  if (!saveReservations(reservations.filter((item) => item.time !== cancelTimeValue))) {
    cancelError.textContent = "予約を削除できませんでした。ブラウザの保存容量を確認してください。";
    return;
  }

  cancelDialog.close();
  setStatus(`${cancelTimeValue} の予約を削除しました。`);
  render();
});

document.getElementById("reservation-cancel").addEventListener("click", () => {
  reservationDialog.close();
});

document.getElementById("cancel-close").addEventListener("click", () => {
  cancelDialog.close();
});

window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY) {
    render();
  }
});

render();
