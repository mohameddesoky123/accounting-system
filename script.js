// ==========================
// 1. Chart of Accounts (دليل الحسابات الأساسي)
// ==========================
const initialAccounts = [
  { code: "101", name: "Bank", type: "Asset" },
  { code: "102", name: "Cash", type: "Asset" },
  { code: "103", name: "Receivables", type: "Asset" },
  { code: "104", name: "Inventory", type: "Asset" },
  { code: "201", name: "Notes Payable", type: "Liability" },
  { code: "202", name: "Short Term Loans", type: "Liability" },
  { code: "301", name: "Capital", type: "Equity" },
  { code: "302", name: "Retained Earning", type: "Equity" },
  { code: "401", name: "Sales Revenue", type: "Revenue" },
  { code: "501", name: "Salaries Expense", type: "Expense" },
  { code: "502", name: "Rent Expense", type: "Expense" }
];

// دالة لجلب كل الحسابات (الأساسية + اللي المستخدم ضافها)
function getAllAccounts() {
  const customAccounts = JSON.parse(localStorage.getItem("customAccounts")) || [];
  return [...initialAccounts, ...customAccounts];
}

// ==========================
// 2. Classes
// ==========================
class JournalEntryLine {
  constructor(accountCode, debit, credit) {
    this.accountCode = accountCode;
    this.debit = parseFloat(debit) || 0;
    this.credit = parseFloat(credit) || 0;
  }
}

class JournalEntry {
  constructor(date, journalNo, explanation, lines) {
    this.date = date;
    this.journalNo = journalNo;
    this.explanation = explanation;
    this.lines = lines;
  }
}

// ==========================
// 3. DOM Elements
// ==========================
const tableBody = document.querySelector("#entryTable tbody");
const reportContent = document.getElementById("reportContent");

// ==========================
// 4. Journal Entry Functions
// ==========================

// إضافة سطر جديد في الجدول
document.getElementById("addRow").addEventListener("click", () => {
  const row = document.createElement("tr");
  row.innerHTML = `
    <td><input type="text" class="account-code"></td>
    <td><input type="text" class="account-name" readonly></td>
    <td><input type="number" class="debit"></td>
    <td><input type="number" class="credit"></td>
    <td><button class="remove-btn">X</button></td>
  `;
  tableBody.appendChild(row);
});

// التعرف على اسم الحساب تلقائياً
tableBody.addEventListener("input", (e) => {
  if (e.target.classList.contains("account-code")) {
    const code = e.target.value;
    const nameInput = e.target.closest("tr").querySelector(".account-name");
    const account = getAllAccounts().find(acc => acc.code === code);
    nameInput.value = account ? account.name : "";
  }
});

// حذف سطر
tableBody.addEventListener("click", (e) => {
  if (e.target.classList.contains("remove-btn")) e.target.closest("tr").remove();
});

// ==========================
// 5. Save & Validation (ذكاء القيد المزدوج)
// ==========================
document.getElementById("saveEntry").addEventListener("click", () => {
  const date = document.getElementById("date").value;
  const journalNo = document.getElementById("journalNo").value;
  const explanation = document.getElementById("explanation").value;
  
  const rows = document.querySelectorAll("#entryTable tbody tr");
  let lines = [];
  let totalDr = 0, totalCr = 0;

  rows.forEach(row => {
    const code = row.querySelector(".account-code").value;
    const dr = parseFloat(row.querySelector(".debit").value) || 0;
    const cr = parseFloat(row.querySelector(".credit").value) || 0;
    if (code) {
      lines.push(new JournalEntryLine(code, dr, cr));
      totalDr += dr; totalCr += cr;
    }
  });

  // التحقق من توازن القيد
  if (totalDr !== totalCr || lines.length === 0) {
    alert("❌ Unbalanced Entry! Total Debit must equal Total Credit.");
    return;
  }

  const entries = JSON.parse(localStorage.getItem("entries")) || [];
  entries.push(new JournalEntry(date, journalNo, explanation, lines));
  localStorage.setItem("entries", JSON.stringify(entries));
  alert("✅ Journal Entry Saved Successfully!");
  location.reload(); 
});

// ==========================
// 6. Manage Accounts (صلاحية إضافة حسابات جديدة)
// ==========================
document.body.addEventListener("click", (e) => {
    if(e.target.id === "addAccountBtn") {
        const code = document.getElementById("newAccCode").value;
        const name = document.getElementById("newAccName").value;
        const type = document.getElementById("newAccType").value;

        if(code && name) {
            let customAccounts = JSON.parse(localStorage.getItem("customAccounts")) || [];
            // التحقق لو الكود موجود قبل كدة
            if (getAllAccounts().some(a => a.code === code)) {
                alert("❌ This code already exists!");
                return;
            }
            customAccounts.push({code, name, type});
            localStorage.setItem("customAccounts", JSON.stringify(customAccounts));
            alert(`✅ Account "${name}" added to Chart of Accounts!`);
            document.getElementById("newAccCode").value = "";
            document.getElementById("newAccName").value = "";
        }
    }
});

// ==========================
// 7. التقارير المالية (Financial Reports)
// ==========================

function generateLedger() {
  const entries = JSON.parse(localStorage.getItem("entries")) || [];
  let ledger = {};
  entries.forEach(entry => {
    entry.lines.forEach(line => {
      if (!ledger[line.accountCode]) ledger[line.accountCode] = { debit: 0, credit: 0 };
      ledger[line.accountCode].debit += line.debit;
      ledger[line.accountCode].credit += line.credit;
    });
  });
  return ledger;
}

// ميزان المراجعة المطور (Beg. Balance, Movement, Ending)
function showTrialBalance() {
  const ledger = generateLedger();
  const allAccs = getAllAccounts();
  let html = `<h3>Trial Balance (ميزان المراجعة)</h3>
    <table>
      <tr>
        <th>Account</th>
        <th>Beginning Balance</th>
        <th>Movement (Dr)</th>
        <th>Movement (Cr)</th>
        <th>Ending Balance</th>
      </tr>`;

  allAccs.forEach(acc => {
    const move = ledger[acc.code] || {debit: 0, credit: 0};
    const begBalance = 0; // يمكن تطويرها لإدخال أرصدة أول المدة
    const endBalance = (move.debit - move.credit);

    if (move.debit !== 0 || move.credit !== 0) {
        html += `<tr>
          <td>${acc.name}</td>
          <td>${begBalance}</td>
          <td>${move.debit}</td>
          <td>${move.credit}</td>
          <td>${endBalance >= 0 ? endBalance + " (Dr)" : Math.abs(endBalance) + " (Cr)"}</td>
        </tr>`;
    }
  });
  reportContent.innerHTML = html + "</table>";
}

// دفتر اليومية التفصيلي
function showJournalReport() {
    const entries = JSON.parse(localStorage.getItem("entries")) || [];
    let html = "<h3>General Journal Report</h3><table><tr><th>Date</th><th>No</th><th>Account</th><th>Dr</th><th>Cr</th></tr>";
    entries.forEach(entry => {
        entry.lines.forEach((line, index) => {
            const acc = getAllAccounts().find(a => a.code === line.accountCode);
            html += `<tr>
                <td>${index === 0 ? entry.date : ""}</td>
                <td>${index === 0 ? entry.journalNo : ""}</td>
                <td>${acc ? acc.name : line.accountCode}</td>
                <td>${line.debit || ""}</td>
                <td>${line.credit || ""}</td>
            </tr>`;
        });
    });
    reportContent.innerHTML = html + "</table>";
}

// قائمة الدخل
function showIncomeStatement() {
    const ledger = generateLedger();
    let rev = 0, exp = 0;
    getAllAccounts().forEach(acc => {
        const m = ledger[acc.code] || {debit: 0, credit: 0};
        if (acc.type === "Revenue") rev += (m.credit - m.debit);
        if (acc.type === "Expense") exp += (m.debit - m.credit);
    });
    reportContent.innerHTML = `<h3>Income Statement</h3><p>Total Revenues: ${rev}</p><p>Total Expenses: ${exp}</p><h4>Net Income: ${rev - exp}</h4>`;
}

// الميزانية العمومية
function showBalanceSheet() {
    const ledger = generateLedger();
    let a = 0, l = 0, e = 0, rev = 0, exp = 0;
    getAllAccounts().forEach(acc => {
        const m = ledger[acc.code] || {debit: 0, credit: 0};
        if (acc.type === "Asset") a += (m.debit - m.credit);
        if (acc.type === "Liability") l += (m.credit - m.debit);
        if (acc.type === "Equity") e += (m.credit - m.debit);
        if (acc.type === "Revenue") rev += (m.credit - m.debit);
        if (acc.type === "Expense") exp += (m.debit - m.credit);
    });
    const netIncome = rev - exp;
    reportContent.innerHTML = `<h3>Balance Sheet</h3><p>Total Assets: ${a}</p><p>Total Liabilities: ${l}</p><p>Equity (incl. Net Income): ${e + netIncome}</p><h4>Balance Check: ${a === (l + e + netIncome) ? "✅ Balanced" : "❌ Out of Balance"}</h4>`;
}

// ==========================
// 8. Event Listeners
// ==========================
const buttons = document.querySelectorAll(".sidebar button");
buttons[1].addEventListener("click", showTrialBalance);
buttons[2].addEventListener("click", showIncomeStatement);
buttons[3].addEventListener("click", showBalanceSheet);

if (document.getElementById("viewJournal")) {
    document.getElementById("viewJournal").addEventListener("click", showJournalReport);
}

document.getElementById("clearData").addEventListener("click", () => {
    if(confirm("Delete all transactions and custom accounts?")) {
        localStorage.clear();
        location.reload();
    }
});