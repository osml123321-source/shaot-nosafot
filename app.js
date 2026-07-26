let shifts = JSON.parse(localStorage.shifts || "[]");
let rate = Number(localStorage.rate || 53);

const today = new Date();
const todayStr = today.toISOString().split('T')[0];
const currentMonthStr = todayStr.substring(0, 7);

document.getElementById('rate').value = rate;
document.getElementById('monthPicker').value = currentMonthStr;
document.getElementById('shiftDate').value = todayStr;

function saveRate(){
 rate = Number(document.getElementById('rate').value);
 localStorage.rate = rate;
 render();
}

function calcShiftDetails(s){
 let total = 0;
 let breakdown = "";

 if(s.type === "regular" || s.type === "call"){
  let hrs = s.totalHours || 0;
  let h125 = Math.min(hrs, 2);
  let h150 = hrs > 2 ? Math.min(hrs - 2, 10) : 0; // מ-2 עד 12 שעות (מקסימום 10 שעות ב-150%)
  let h175 = hrs > 12 ? hrs - 12 : 0; // מעל 12 שעות

  total += h125 * rate * 1.25 + h150 * rate * 1.5 + h175 * rate * 1.75;
  breakdown = `${hrs} שעות (${h125 > 0 ? h125 + 'ש ב-125%' : ''}${h150 > 0 ? ', ' + h150 + 'ש ב-150%' : ''}${h175 > 0 ? ', ' + h175 + 'ש ב-175%' : ''})`;

  if(s.type === "call"){
   total += 3 * rate; // בונוס הקפצה 3 שעות ב-100%
   breakdown += " + 3 שעות בונוס הקפצה";
  }
 } else if(s.type === "continue"){
  let hrs = s.totalHours || 0;
  total += hrs * rate * 2.25;
  breakdown = `${hrs} שעות (225%)`;
 } else if(s.type === "manual"){
  let h125 = s.h125 || 0;
  let h150 = s.h150 || 0;
  let h175 = s.h175 || 0;
  total += h125 * rate * 1.25 + h150 * rate * 1.5 + h175 * rate * 1.75;
  breakdown = `ידני (${h125}ש 125%, ${h150}ש 150%, ${h175}ש 175%)`;
 }

 return { total, breakdown };
}

function addShift(){
 let date = document.getElementById('shiftDate').value;
 if(!date){
  alert("נא לבחור תאריך");
  return;
 }

 let type = document.getElementById('type').value;
 let month = date.substring(0, 7);
 let s = { id: Date.now(), date, month, type };

 if(type === "manual"){
  s.h125 = +h125.value; s.h150 = +h150.value; s.h175 = +h175.value;
 } else {
  s.totalHours = +totalHours.value;
  if(s.totalHours <= 0){
   alert("נא להזין מספר שעות תקין");
   return;
  }
 }

 shifts.push(s);
 localStorage.shifts = JSON.stringify(shifts);

 document.getElementById('monthPicker').value = month;

 // איפוס שדות
 totalHours.value = 0;
 h125.value = 0; h150.value = 0; h175.value = 0;

 render();
}

function deleteShift(id){
 if(confirm("האם למחוק משמרת זו?")){
  shifts = shifts.filter(s => s.id !== id);
  localStorage.shifts = JSON.stringify(shifts);
  render();
 }
}

function changeType(){
 let t = type.value;
 if(t === "manual"){
  autoHoursField.hidden = true;
  manualFields.hidden = false;
 } else {
  autoHoursField.hidden = false;
  manualFields.hidden = true;
  if(t === "call"){
   autoNote.textContent = "* חישוב אוטומטי: 2 שעות ראשונות 125%, עד 12 שעות 150%, מעבר ל-12 שעות 175% + 3 שעות בונוס (100%).";
  } else if(t === "continue"){
   autoNote.textContent = "* המשך משמרת: חישוב של 225% לכל השעות.";
  } else {
   autoNote.textContent = "* חישוב אוטומטי: 2 שעות ראשונות 125%, עד 12 שעות 150%, מעבר ל-12 שעות 175%.";
  }
 }
}

function changeMonth(){
 render();
}

function getTypeName(type){
 if(type === "regular") return "שעות נוספות";
 if(type === "call") return "הקפצה";
 if(type === "continue") return "המשך משמרת";
 if(type === "manual") return "הזנה ידנית";
 return "";
}

function formatDate(dateStr){
 if(!dateStr) return "";
 const parts = dateStr.split("-");
 return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function render(){
 let selectedMonth = document.getElementById('monthPicker').value;
 let monthlyShifts = shifts.filter(s => s.month === selectedMonth);

 monthlyShifts.sort((a, b) => new Date(a.date) - new Date(b.date));

 let sum = monthlyShifts.reduce((a, s) => a + calcShiftDetails(s).total, 0);
 total.textContent = "₪" + sum.toFixed(2);
 shiftCount.textContent = `${monthlyShifts.length} משמרות בחודש זה`;

 if(monthlyShifts.length === 0){
  list.innerHTML = "<div style='color:#888; text-align:center; padding: 15px;'>אין משמרות הרשומות בחודש זה</div>";
 } else {
  list.innerHTML = monthlyShifts.map(s => {
   let { total: shiftTotal, breakdown } = calcShiftDetails(s);
   return `
    <div class="shift-item">
     <div class="shift-info">
      <strong>${formatDate(s.date)}</strong> - ${getTypeName(s.type)}<br>
      <span style="color:#bbb;">${breakdown}</span><br>
      <strong>סיכום משמרת: ₪${shiftTotal.toFixed(2)}</strong>
     </div>
     <button class="btn-delete" onclick="deleteShift(${s.id})">הסר</button>
    </div>
   `;
  }).join("");
 }
}

render();
