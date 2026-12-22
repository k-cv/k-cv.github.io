(function () {
  "use strict";

  var statusElement = document.getElementById("csv-status");
  var table = document.getElementById("results-table");
  var tableHead = table.querySelector("thead");
  var tableBody = table.querySelector("tbody");

  function parseCsv(csvText) {
    var rows = [];
    var row = [];
    var value = "";
    var inQuotes = false;

    for (var index = 0; index < csvText.length; index += 1) {
      var character = csvText[index];
      var nextCharacter = csvText[index + 1];

      if (character === '"' && inQuotes && nextCharacter === '"') {
        value += '"';
        index += 1;
      } else if (character === '"') {
        inQuotes = !inQuotes;
      } else if (character === "," && !inQuotes) {
        row.push(value);
        value = "";
      } else if ((character === "\n" || character === "\r") && !inQuotes) {
        if (character === "\r" && nextCharacter === "\n") {
          index += 1;
        }
        row.push(value);
        if (row.some(function (cell) { return cell.trim() !== ""; })) {
          rows.push(row);
        }
        row = [];
        value = "";
      } else {
        value += character;
      }
    }

    if (value !== "" || row.length > 0) {
      row.push(value);
      if (row.some(function (cell) { return cell.trim() !== ""; })) {
        rows.push(row);
      }
    }

    return rows;
  }

  function createCell(tagName, text) {
    var cell = document.createElement(tagName);
    cell.textContent = text || "—";
    return cell;
  }

  function renderTable(rows) {
    if (rows.length < 2) {
      throw new Error("data.csvに成績データがありません。");
    }

    var headers = rows[0].map(function (header) { return header.trim(); });
    var headerRow = document.createElement("tr");
    headers.forEach(function (header) {
      headerRow.appendChild(createCell("th", header));
    });
    tableHead.appendChild(headerRow);

    rows.slice(1).forEach(function (values) {
      var dataRow = document.createElement("tr");
      headers.forEach(function (header, columnIndex) {
        var value = (values[columnIndex] || "").trim();
        var cell = createCell("td", value);

        if (header === "リンク" && value) {
          var link = document.createElement("a");
          link.href = value;
          link.textContent = "成績表を見る";
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          cell.textContent = "";
          cell.appendChild(link);
        }

        dataRow.appendChild(cell);
      });
      tableBody.appendChild(dataRow);
    });

    table.hidden = false;
    statusElement.textContent = rows.length - 1 + "件の大会成績を表示しています。";
  }

  fetch("data.csv", { cache: "no-store" })
    .then(function (response) {
      if (!response.ok) {
        throw new Error("data.csvを取得できませんでした。");
      }
      return response.text();
    })
    .then(function (csvText) {
      renderTable(parseCsv(csvText));
    })
    .catch(function (error) {
      statusElement.textContent = error.message;
      statusElement.classList.add("result-error");
    });
}());
