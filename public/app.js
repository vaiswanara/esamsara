'use strict';
/* e-Samsara frontend — vanilla JS, no build step. Build 2026.12.27-2 */
const BUILD = '2026.12.27-2';

const I18N = {
en:{app:'e-Samsara',login:'Login',logout:'Logout',srikanth:'Srikanth',father:'Father',password:'Password',pin:'4-digit PIN',
enterPassword:'Enter password',enterPin:'Enter 4-digit PIN',wrongLogin:'Login failed. Please check and try again.',
dashboard:'Dashboard',accounts:'Accounts',entries:'Entries',persons:'Persons',categories:'Categories',report:'Report',csv:'CSV',log:'Log',settings:'Settings',
fatherBook:"Father's book",srikanthBook:"Srikanth's book",total:'Total amount',byType:'By account type',
upcoming30:'Coming in next 30 days',upcoming3m:'Coming in next 3 months',thisMonth:'This month',income:'Income',expense:'Expense',surplus:'Surplus',
receivable:'To receive',payable:'To pay',nothing:'Nothing here yet.',maturity:'Maturity',premium:'Premium',rdDue:'RD instalment',
overdue:'overdue',inDays:'in {n} days',today:'today',add:'Add',edit:'Edit',del:'Delete',save:'Save',cancel:'Cancel',close:'Close',
confirmDelete:'Delete this? It can be restored from the Log.',deleted:'Deleted.',saved:'Saved.',restored:'Restored.',
balance:'Balance',openingBalance:'Opening balance (₹)',code:'Code / ID',type:'Type',name:'Name',institution:'Bank / Institution',branch:'Branch',
last4:'Last 4 digits',nominee:'Nominee',startDate:'Start date',maturityDate:'Maturity date',interestRate:'Interest rate (%)',
interestPayout:'Interest payout',maturityAmount:'Maturity amount (₹)',autoRenew:'Auto-renew',premiumAmount:'Premium amount (₹)',
premiumDueDate:'Premium due date',premiumFrequency:'Premium frequency',sumAssured:'Sum assured (₹)',rdMonthly:'RD monthly amount (₹)',
rdDueDay:'RD due day (1-31)',notes:'Notes',savings:'Savings',fd:'Fixed Deposit',lic:'LIC',postoffice:'Post Office',rd:'Recurring Deposit',
monthly:'Monthly',quarterly:'Quarterly',atMaturity:'At maturity',yearly:'Yearly',
date:'Date',amount:'Amount (₹)',account:'Account',toAccount:'To account',category:'Category',narration:'Narration / note',
transfer:'Transfer',search:'Search',all:'All',kind:'Kind',hidden:'Hidden (do not show in entry form)',
phone:'Phone',direction:'Direction',dueDate:'Due date',reason:'Reason',outstanding:'Still remaining',settlements:'Settlements',
addSettlement:'Add settlement',settled:'Settled',originalAmount:'Original amount',
from:'From',to:'To',showReport:'Show report',thisMonthBtn:'This month',lastMonth:'Last month',thisYear:'This year',
categoryTotals:'Category totals',totalIncome:'Total income',totalExpense:'Total expense',
templates:'CSV templates (download)',templatesNote:'Amounts in CSV are in rupees (e.g. 1500.50), not paise. Entries use account_code and category_name; the app resolves them to accounts/categories in this book.',
importCsv:'Import CSV',chooseFile:'Choose CSV file',preview:'Preview',confirmImport:'Confirm import',rows:'rows',
errors:'Errors',duplicate:'Possible duplicate',unresolved:'Not found in this book',exportCsv:'Export CSV (backup)',
undoBatch:'Undo this batch',undoLast:'Undo last batch',batches:'Import batches',imported:'Imported.',undone:'Batch undone.',
when:'When',who:'Who',action:'Action',item:'Item',before:'Before',after:'After',restore:'Restore',deletedItems:'Deleted items (restore)',
resetFatherPin:'Reset father PIN',newPin:'New 4-digit PIN',pinReset:'Father PIN has been reset.',pinMust4:'PIN must be exactly 4 digits.',
viewOnly:'View only',language:'Language',loading:'Loading…',loadError:'Could not load. Please check connection and retry.',retry:'Retry',
required:'Please fill required fields.',amountPositive:'Amount must be more than 0.',sameAccount:'From and to accounts must differ.',
selectAccount:'Select account',selectCategory:'Select category',none:'—',yes:'Yes',no:'No',hiddenBadge:'hidden',
create:'created',update:'updated',delete:'deleted',restoreAction:'restored',importAction:'imported',undoAction:'import undone',
noCategory:'(no category)',fixErrors:'Fix the errors above before importing.',fileKind:'What are you importing?',
download:'Download',person:'Person',entry:'Entry',settlement:'Settlement',batch:'Batch',admin:'Srikanth (admin)'},
te:{app:'e-Samsara',login:'లాగిన్',logout:'లాగ్అవుట్',srikanth:'శ్రీకాంత్',father:'నాన్నగారు',password:'పాస్‌వర్డ్',pin:'4 అంకెల PIN',
enterPassword:'పాస్‌వర్డ్ ఇవ్వండి',enterPin:'4 అంకెల PIN ఇవ్వండి',wrongLogin:'లాగిన్ కుదరలేదు. దయచేసి సరిచూసి మళ్లీ ప్రయత్నించండి.',
dashboard:'మొదటి పేజీ',accounts:'ఖాతాలు',entries:'నమోదులు',persons:'వ్యక్తులు',categories:'వర్గాలు',report:'నివేదిక',csv:'CSV',log:'మార్పుల చరిత్ర',settings:'అమరికలు',
fatherBook:'నాన్నగారి లెక్కలు',srikanthBook:'శ్రీకాంత్ లెక్కలు',total:'మొత్తం ఎంత ఉంది',byType:'ఖాతా రకం వారీగా',
upcoming30:'రాబోయే 30 రోజుల్లో',upcoming3m:'రాబోయే 3 నెలల్లో',thisMonth:'ఈ నెల',income:'ఆదాయం',expense:'ఖర్చు',surplus:'మిగులు',
receivable:'నాకు రావాల్సింది',payable:'నేను ఇవ్వాల్సింది',nothing:'ఇంకా ఏమీ లేదు.',maturity:'ముగింపు (Maturity)',premium:'ప్రీమియం',rdDue:'RD వాయిదా',
overdue:'గడువు దాటింది',inDays:'{n} రోజుల్లో',today:'ఈరోజు',add:'చేర్చు',edit:'మార్చు',del:'తుడిచివేయి',save:'దాచు',cancel:'రద్దు',close:'మూసివేయి',
confirmDelete:'దీన్ని తుడిచివేయాలా? మార్పుల చరిత్ర నుంచి తిరిగి తెచ్చుకోవచ్చు.',deleted:'తుడిచివేయబడింది.',saved:'దాచబడింది.',restored:'తిరిగి తెచ్చుకోబడింది.',
balance:'నిల్వ',openingBalance:'ప్రారంభ నిల్వ (₹)',code:'కోడ్ / ID',type:'రకం',name:'పేరు',institution:'బ్యాంక్ / సంస్థ',branch:'శాఖ',
last4:'చివరి 4 అంకెలు',nominee:'నామినీ',startDate:'ప్రారంభ తేదీ',maturityDate:'ముగింపు తేదీ',interestRate:'వడ్డీ రేటు (%)',
interestPayout:'వడ్డీ ఎలా వస్తుంది',maturityAmount:'ముగింపు మొత్తం (₹)',autoRenew:'Auto-renew అవుతుందా',premiumAmount:'ప్రీమియం మొత్తం (₹)',
premiumDueDate:'ప్రీమియం కట్టాల్సిన తేదీ',premiumFrequency:'ప్రీమియం ఎంత తరచుగా',sumAssured:'Sum assured (₹)',rdMonthly:'RD నెలవారీ మొత్తం (₹)',
rdDueDay:'RD కట్టాల్సిన రోజు (1-31)',notes:'గమనికలు',savings:'పొదుపు ఖాతా',fd:'ఫిక్స్‌డ్ డిపాజిట్',lic:'LIC',postoffice:'పోస్టాఫీసు',rd:'రికరింగ్ డిపాజిట్',
monthly:'నెలవారీ',quarterly:'మూడు నెలలకోసారి',atMaturity:'ముగింపునకు',yearly:'ఏడాదికోసారి',
date:'తేదీ',amount:'మొత్తం (₹)',account:'ఖాతా',toAccount:'ఏ ఖాతాకి',category:'వర్గం',narration:'వివరణ / గమనిక',
transfer:'బదిలీ (Transfer)',search:'వెతుకు',all:'అన్నీ',kind:'రకం',hidden:'దాచు (నమోదు ఫారంలో చూపించవద్దు)',
phone:'ఫోన్',direction:'రకం',dueDate:'తిరిగి ఇవ్వాల్సిన తేదీ',reason:'ఎందుకు',outstanding:'ఇంకా మిగిలింది',settlements:'తిరిగి చెల్లింపులు',
addSettlement:'చెల్లింపు చేర్చు',settled:'చెల్లించబడింది',originalAmount:'అసలు మొత్తం',
from:'నుంచి',to:'వరకు',showReport:'నివేదిక చూపించు',thisMonthBtn:'ఈ నెల',lastMonth:'గత నెల',thisYear:'ఈ ఏడాది',
categoryTotals:'వర్గం వారీగా మొత్తాలు',totalIncome:'మొత్తం ఆదాయం',totalExpense:'మొత్తం ఖర్చు',
templates:'CSV నమూనాలు (డౌన్‌లోడ్)',templatesNote:'CSVలో మొత్తాలు రూపాయల్లోనే (ఉదా. 1500.50), పైసల్లో కాదు. నమోదుల్లో account_code, category_name వాడండి; app వాటిని ఈ పుస్తకంలోని ఖాతా/వర్గాలకు కలుపుతుంది.',
importCsv:'CSV దిగుమతి',chooseFile:'CSV ఫైల్ ఎంచుకోండి',preview:'ముందస్తు చూపు',confirmImport:'దిగుమతి ఖరారు చేయి',rows:'వరుసలు',
errors:'తప్పులు',duplicate:'నకిలీ అయి ఉండవచ్చు',unresolved:'ఈ పుస్తకంలో కనబడలేదు',exportCsv:'CSV ఎగుమతి (backup)',
undoBatch:'ఈ batch వెనక్కి తీసుకో',undoLast:'చివరి batch వెనక్కి తీసుకో',batches:'దిగుమతి batches',imported:'దిగుమతి అయింది.',undone:'Batch వెనక్కి తీసుకోబడింది.',
when:'ఎప్పుడు',who:'ఎవరు',action:'ఏమి చేశారు',item:'అంశం',before:'పాతది',after:'కొత్తది',restore:'తిరిగి తెచ్చుకో',deletedItems:'తుడిచివేసినవి (తిరిగి తెచ్చుకోవచ్చు)',
resetFatherPin:'నాన్నగారి PIN మార్చు',newPin:'కొత్త 4 అంకెల PIN',pinReset:'నాన్నగారి PIN మార్చబడింది.',pinMust4:'PIN సరిగ్గా 4 అంకెలు ఉండాలి.',
viewOnly:'చూడటం మాత్రమే',language:'భాష',loading:'వస్తున్నది…',loadError:'రాలేదు. దయచేసి connection చూసి మళ్లీ ప్రయత్నించండి.',retry:'మళ్లీ ప్రయత్నించు',
required:'దయచేసి అవసరమైనవి నింపండి.',amountPositive:'మొత్తం 0 కంటే ఎక్కువ ఉండాలి.',sameAccount:'నుంచి, కి ఖాతాలు వేర్వేరుగా ఉండాలి.',
selectAccount:'ఖాతా ఎంచుకోండి',selectCategory:'వర్గం ఎంచుకోండి',none:'—',yes:'అవును',no:'కాదు',hiddenBadge:'దాచబడింది',
create:'చేర్చారు',update:'మార్చారు',delete:'తుడిచివేశారు',restoreAction:'తిరిగి తెచ్చారు',importAction:'దిగుమతి చేశారు',undoAction:'దిగుమతి వెనక్కి తీశారు',
noCategory:'(వర్గం లేదు)',fixErrors:'దిగుమతికి ముందు పై తప్పులు సరిచేయండి.',fileKind:'ఏమి దిగుమతి చేస్తున్నారు?',
download:'డౌన్‌లోడ్',person:'వ్యక్తి',entry:'నమోదు',settlement:'చెల్లింపు',batch:'Batch',admin:'శ్రీకాంత్ (admin)'}
};

const state = {
  lang: localStorage.getItem('esamsara_lang') || 'te',
  me: null, book: 'father', tab: 'dashboard', data: null, loadError: false,
  loginRole: 'father', entrySearch: '', entryType: 'all',
  report: null, reportFrom: '', reportTo: '',
  importKind: 'entries', importPreview: null
};
const $app = document.getElementById('app');
const $modal = document.getElementById('modal-root');
const t = (k) => (I18N[state.lang] && I18N[state.lang][k]) || I18N.en[k] || k;
const isAdmin = () => state.me && state.me.role !== 'father';
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const active = (arr) => (arr || []).filter((x) => !x.deleted_at && !x.deleted);
const accounts = () => active(state.data && state.data.accounts);
const categories = () => active(state.data && state.data.categories);
const entries = () => active(state.data && state.data.entries);
const persons = () => active(state.data && state.data.persons);
const byId = (arr, id) => arr.find((x) => String(x.id) === String(id));

function fmtPaise(p) {
  const n = Number(p || 0);
  const rupees = n / 100;
  const frac = n % 100 === 0 ? 0 : 2;
  return '₹' + rupees.toLocaleString('en-IN', {minimumFractionDigits: frac, maximumFractionDigits: 2});
}
const paiseToRupeeInput = (p) => (p == null || p === '' ? '' : String(Number(p) / 100));
function rupeesToPaise(v) {
  if (v === '' || v == null) return null;
  const n = Number(String(v).replace(/,/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); };
function fmtDate(s) {
  if (!s) return t('none');
  const d = new Date(String(s).slice(0,10) + 'T00:00:00');
  return isNaN(d) ? esc(s) : d.toLocaleDateString(state.lang === 'te' ? 'te-IN' : 'en-IN', {day:'numeric', month:'short', year:'numeric'});
}
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3200);
}
async function api(path, opts) {
  const res = await fetch(path, Object.assign({credentials: 'same-origin', headers: {'Content-Type': 'application/json'}}, opts || {}));
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch (e) { body = {error: text}; }
  if (!res.ok) throw new Error((body && (body.error || body.message)) || ('HTTP ' + res.status));
  return body;
}
const post = (path, body) => api(path, {method: 'POST', body: JSON.stringify(body || {})});
const put = (path, body) => api(path, {method: 'PUT', body: JSON.stringify(body || {})});
const del = (path) => api(path, {method: 'DELETE'});

function setLang(lang) {
  state.lang = lang;
  localStorage.setItem('esamsara_lang', lang);
  document.documentElement.lang = lang;
  render();
}
function langToggleHtml() {
  return '<button type="button" class="small" data-action="lang" aria-label="' + esc(t('language')) + '">' +
    (state.lang === 'te' ? 'English' : 'తెలుగు') + '</button>';
}

/* ---------- Login & shell ---------- */
function renderLogin(error) {
  document.body.classList.toggle('father-mode', state.loginRole === 'father');
  const father = state.loginRole === 'father';
  $app.innerHTML =
    '<div class="login"><div class="row between"><span></span>' + langToggleHtml() + '</div>' +
    '<h1>🪔 e-Samsara</h1>' +
    '<div class="mode-switch" role="group">' +
      '<button type="button" data-action="login-role" data-role="father" aria-pressed="' + father + '">' + esc(t('father')) + '</button>' +
      '<button type="button" data-action="login-role" data-role="admin" aria-pressed="' + !father + '">' + esc(t('srikanth')) + '</button>' +
    '</div>' +
    (error ? '<div class="error">' + esc(error) + '</div>' : '') +
    '<form id="login-form"><label for="secret">' + esc(father ? t('pin') : t('password')) + '</label>' +
    '<input id="secret" name="secret" type="' + (father ? 'tel' : 'password') + '" ' +
      (father ? 'inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="one-time-code"' : 'autocomplete="current-password"') +
      ' placeholder="' + esc(father ? t('enterPin') : t('enterPassword')) + '" required autofocus>' +
    '<p><button class="primary" type="submit" style="width:100%">' + esc(t('login')) + '</button></p></form>' +
    '<footer>e-Samsara · Build ' + BUILD + '</footer></div>';
  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const secret = document.getElementById('secret').value.trim();
    try {
      const me = await post('/api/login', {role: state.loginRole, secret});
      state.me = me && me.role ? me : await api('/api/me');
      if (state.me.role === 'father' && !localStorage.getItem('esamsara_lang')) setLangSilent('te');
      state.book = state.me.role === 'father' ? 'father' : (state.me.book || 'father');
      state.tab = 'dashboard';
      await loadState();
    } catch (err) { renderLogin(t('wrongLogin')); }
  });
}
function setLangSilent(lang) { state.lang = lang; localStorage.setItem('esamsara_lang', lang); document.documentElement.lang = lang; }

const TABS = ['dashboard','accounts','entries','persons','categories','report','csv','log','settings'];
function visibleTabs() {
  return isAdmin() ? TABS : TABS.filter((x) => !['categories','csv','settings'].includes(x));
}
function render() {
  if (!state.me) return renderLogin();
  document.body.classList.toggle('father-mode', state.me.role === 'father');
  if (!visibleTabs().includes(state.tab)) state.tab = 'dashboard';
  let body = '';
  if (state.loadError) body = '<div class="error">' + esc(t('loadError')) + '</div><button data-action="retry">' + esc(t('retry')) + '</button>';
  else if (!state.data) body = '<p>' + esc(t('loading')) + '</p>';
  else body = {dashboard: viewDashboard, accounts: viewAccounts, entries: viewEntries, persons: viewPersons,
    categories: viewCategories, report: viewReport, csv: viewCsv, log: viewLog, settings: viewSettings}[state.tab]();
  $app.innerHTML =
    '<header><div class="header-row"><h1>🪔 e-Samsara</h1>' + langToggleHtml() +
    '<button type="button" class="small" data-action="logout">' + esc(t('logout')) + '</button></div>' +
    (isAdmin()
      ? '<div class="book-switch"><button data-action="book" data-book="father" aria-pressed="' + (state.book==='father') + '">' + esc(t('fatherBook')) + '</button>' +
        '<button data-action="book" data-book="srikanth" aria-pressed="' + (state.book==='srikanth') + '">' + esc(t('srikanthBook')) + '</button></div>'
      : '<div class="muted">' + esc(t('fatherBook')) + ' · ' + esc(t('viewOnly')) + '</div>') +
    '<nav class="tabs" role="tablist">' + visibleTabs().map((tab) =>
      '<button role="tab" data-action="tab" data-tab="' + tab + '" aria-selected="' + (state.tab===tab) + '">' + esc(t(tab)) + '</button>').join('') + '</nav></header>' +
    '<main>' + body + '</main><footer>e-Samsara · Build ' + BUILD + '</footer>';
  bindView();
}
async function loadState() {
  state.data = null; state.loadError = false; render();
  try {
    state.data = await api('/api/state?book=' + encodeURIComponent(state.book));
    state.report = null; state.importPreview = null;
  } catch (e) { state.loadError = true; }
  render();
}

/* ---------- Dashboard ---------- */
function accountBalance(a) { return Number(a.balance_paise != null ? a.balance_paise : (a.opening_balance_paise || 0)); }
function upcomingEvents(days) {
  const now = new Date(todayStr() + 'T00:00:00');
  const out = [];
  const push = (dateStr, label, amount) => {
    if (!dateStr) return;
    const d = new Date(String(dateStr).slice(0,10) + 'T00:00:00');
    if (isNaN(d)) return;
    const diff = Math.round((d - now) / 86400000);
    if (diff >= -30 && diff <= days) out.push({date: String(dateStr).slice(0,10), diff, label, amount});
  };
  accounts().forEach((a) => {
    const label = (a.code ? a.code + ' · ' : '') + (a.name || a.institution || '');
    push(a.maturity_date, t('maturity') + ' — ' + label, a.maturity_amount_paise);
    push(a.premium_due_date, t('premium') + ' — ' + label, a.premium_amount_paise);
    if (a.type === 'rd' && a.rd_due_day) {
      const day = Math.min(31, Math.max(1, Number(a.rd_due_day)));
      let d = new Date(now.getFullYear(), now.getMonth(), Math.min(day, new Date(now.getFullYear(), now.getMonth()+1, 0).getDate()));
      if (d < now) d = new Date(now.getFullYear(), now.getMonth()+1, Math.min(day, new Date(now.getFullYear(), now.getMonth()+2, 0).getDate()));
      push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'), t('rdDue') + ' — ' + label, a.rd_monthly_paise);
    }
  });
  persons().forEach((p) => {
    if (Number(p.outstanding_paise || 0) > 0) push(p.due_date, (p.direction === 'payable' ? t('payable') : t('receivable')) + ' — ' + (p.name || ''), p.outstanding_paise);
  });
  return out.sort((x, y) => x.diff - y.diff);
}
function eventsHtml(days) {
  const ev = upcomingEvents(days);
  if (!ev.length) return '<p class="muted">' + esc(t('nothing')) + '</p>';
  return '<ul class="list">' + ev.map((e) =>
    '<li><div class="row between"><span><strong>' + esc(fmtDate(e.date)) + '</strong> · ' + esc(e.label) + '</span>' +
    (e.amount != null ? '<strong>' + fmtPaise(e.amount) + '</strong>' : '') + '</div>' +
    '<span class="' + (e.diff < 0 ? 'bad' : 'muted') + '">' +
    (e.diff < 0 ? esc(t('overdue')) : e.diff === 0 ? esc(t('today')) : esc(t('inDays').replace('{n}', e.diff))) + '</span></li>').join('') + '</ul>';
}
function viewDashboard() {
  const accs = accounts();
  const total = accs.reduce((s, a) => s + accountBalance(a), 0);
  const byType = {};
  accs.forEach((a) => { byType[a.type || 'savings'] = (byType[a.type || 'savings'] || 0) + accountBalance(a); });
  const ym = todayStr().slice(0, 7);
  let inc = 0, exp = 0;
  entries().forEach((e) => {
    if (String(e.date || '').slice(0,7) !== ym) return;
    if (e.type === 'income') inc += Number(e.amount_paise || 0);
    if (e.type === 'expense') exp += Number(e.amount_paise || 0);
  });
  let recv = 0, pay = 0;
  persons().forEach((p) => {
    const o = Number(p.outstanding_paise != null ? p.outstanding_paise : (p.amount_paise || 0));
    if (p.direction === 'payable') pay += o; else recv += o;
  });
  return '<section class="card"><h2>' + esc(t('total')) + '</h2><div class="big">' + fmtPaise(total) + '</div>' +
    (Object.keys(byType).length ? '<h3>' + esc(t('byType')) + '</h3><ul class="list">' +
      Object.keys(byType).map((k) => '<li><div class="row between"><span>' + esc(t(k) || k) + '</span><strong>' + fmtPaise(byType[k]) + '</strong></div></li>').join('') + '</ul>' : '') + '</section>' +
    '<section class="card"><h2>' + esc(t('upcoming30')) + '</h2>' + eventsHtml(30) +
    '<h3>' + esc(t('upcoming3m')) + '</h3>' + eventsHtml(90) + '</section>' +
    '<section class="card"><h2>' + esc(t('thisMonth')) + '</h2><div class="grid three">' +
    '<div>' + esc(t('income')) + '<div class="big">' + fmtPaise(inc) + '</div></div>' +
    '<div>' + esc(t('expense')) + '<div class="big">' + fmtPaise(exp) + '</div></div>' +
    '<div>' + esc(t('surplus')) + '<div class="big">' + fmtPaise(inc - exp) + '</div></div></div></section>' +
    '<section class="card"><div class="grid two">' +
    '<div><h2>' + esc(t('receivable')) + '</h2><div class="big">' + fmtPaise(recv) + '</div></div>' +
    '<div><h2>' + esc(t('payable')) + '</h2><div class="big">' + fmtPaise(pay) + '</div></div></div></section>';
}

/* ---------- Accounts / Entries / Persons / Categories ---------- */
function editButtons(entity, id) {
  if (!isAdmin()) return '';
  return '<div class="row"><button class="small" data-action="edit" data-entity="' + entity + '" data-id="' + esc(id) + '">' + esc(t('edit')) + '</button>' +
    '<button class="small" data-action="delete" data-entity="' + entity + '" data-id="' + esc(id) + '">' + esc(t('del')) + '</button></div>';
}
function addButton(entity) {
  return isAdmin() ? '<p><button class="primary" data-action="add" data-entity="' + entity + '">+ ' + esc(t('add')) + '</button></p>' : '';
}
function detail(label, value) {
  return value == null || value === '' ? '' : '<div><span class="muted">' + esc(label) + ':</span> <strong>' + esc(value) + '</strong></div>';
}
function viewAccounts() {
  const list = accounts();
  return addButton('account') + (list.length ? list.map((a) =>
    '<section class="card"><div class="row between"><h2>' + esc((a.code ? a.code + ' · ' : '') + (a.name || '')) + '</h2><span class="badge">' + esc(t(a.type) || a.type || '') + '</span></div>' +
    '<div class="big">' + fmtPaise(accountBalance(a)) + '</div><div class="muted">' + esc(t('balance')) + '</div>' +
    detail(t('institution'), a.institution) + detail(t('branch'), a.branch) +
    detail(t('last4'), a.last4 ? '••••' + a.last4 : '') + detail(t('nominee'), a.nominee) +
    detail(t('openingBalance').replace(' (₹)',''), a.opening_balance_paise != null ? fmtPaise(a.opening_balance_paise) : '') +
    detail(t('startDate'), a.start_date ? fmtDate(a.start_date) : '') +
    detail(t('maturityDate'), a.maturity_date ? fmtDate(a.maturity_date) : '') +
    detail(t('interestRate'), a.interest_rate != null && a.interest_rate !== '' ? a.interest_rate + '%' : '') +
    detail(t('interestPayout'), a.interest_payout ? (a.interest_payout === 'maturity' ? t('atMaturity') : t(a.interest_payout)) : '') +
    detail(t('maturityAmount').replace(' (₹)',''), a.maturity_amount_paise != null ? fmtPaise(a.maturity_amount_paise) : '') +
    detail(t('autoRenew'), a.auto_renew ? t('yes') : '') +
    detail(t('premiumAmount').replace(' (₹)',''), a.premium_amount_paise != null ? fmtPaise(a.premium_amount_paise) : '') +
    detail(t('premiumDueDate'), a.premium_due_date ? fmtDate(a.premium_due_date) : '') +
    detail(t('premiumFrequency'), a.premium_frequency ? t(a.premium_frequency) : '') +
    detail(t('sumAssured').replace(' (₹)',''), a.sum_assured_paise != null ? fmtPaise(a.sum_assured_paise) : '') +
    detail(t('rdMonthly').replace(' (₹)',''), a.rd_monthly_paise != null ? fmtPaise(a.rd_monthly_paise) : '') +
    detail(t('rdDueDay'), a.rd_due_day) + detail(t('notes'), a.notes) + editButtons('account', a.id) + '</section>').join('')
    : '<p class="muted">' + esc(t('nothing')) + '</p>');
}
function accountName(id) { const a = byId(accounts(), id); return a ? ((a.code ? a.code + ' · ' : '') + (a.name || '')) : ''; }
function categoryName(id) { const c = byId(categories(), id); return c ? c.name : ''; }
function viewEntries() {
  let list = entries().slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
  if (state.entryType !== 'all') list = list.filter((e) => e.type === state.entryType);
  if (state.entrySearch) {
    const q = state.entrySearch.toLowerCase();
    list = list.filter((e) => [e.narration, accountName(e.account_id), categoryName(e.category_id), e.date].join(' ').toLowerCase().includes(q));
  }
  return addButton('entry') +
    '<div class="grid two"><div><label>' + esc(t('search')) + '</label><input id="entry-search" value="' + esc(state.entrySearch) + '"></div>' +
    '<div><label>' + esc(t('type')) + '</label><select id="entry-type">' +
    ['all','income','expense','transfer'].map((x) => '<option value="' + x + '"' + (state.entryType===x?' selected':'') + '>' + esc(t(x)) + '</option>').join('') + '</select></div></div>' +
    (list.length ? '<ul class="list">' + list.map((e) =>
      '<li><div class="row between"><span><strong>' + esc(fmtDate(e.date)) + '</strong> · <span class="badge">' + esc(t(e.type)) + '</span> ' +
      esc(categoryName(e.category_id) || '') + '</span><strong class="' + (e.type==='income'?'good':e.type==='expense'?'bad':'') + '">' +
      (e.type==='expense'?'−':e.type==='income'?'+':'') + fmtPaise(e.amount_paise) + '</strong></div>' +
      '<div class="muted">' + esc(accountName(e.account_id)) + (e.type==='transfer' && e.to_account_id ? ' → ' + esc(accountName(e.to_account_id)) : '') + '</div>' +
      (e.narration ? '<div>' + esc(e.narration) + '</div>' : '') + editButtons('entry', e.id) + '</li>').join('') + '</ul>'
      : '<p class="muted">' + esc(t('nothing')) + '</p>');
}
function viewPersons() {
  const list = persons();
  return addButton('person') + (list.length ? list.map((p) => {
    const settlements = active(p.settlements || []);
    const outstanding = p.outstanding_paise != null ? p.outstanding_paise : p.amount_paise;
    return '<section class="card"><div class="row between"><h2>' + esc(p.name || '') + '</h2><span class="badge">' +
      esc(p.direction === 'payable' ? t('payable') : t('receivable')) + '</span></div>' +
      '<div class="big">' + fmtPaise(outstanding) + '</div><div class="muted">' + esc(t('outstanding')) + '</div>' +
      detail(t('originalAmount'), p.amount_paise != null ? fmtPaise(p.amount_paise) : '') +
      detail(t('date'), p.date ? fmtDate(p.date) : '') + detail(t('dueDate'), p.due_date ? fmtDate(p.due_date) : '') +
      detail(t('phone'), p.phone) + detail(t('reason'), p.reason) +
      '<h3>' + esc(t('settlements')) + '</h3>' +
      (settlements.length ? '<ul class="list">' + settlements.map((s) =>
        '<li><div class="row between"><span>' + esc(fmtDate(s.date)) + (s.account_id ? ' · ' + esc(accountName(s.account_id)) : '') +
        (s.narration ? ' · ' + esc(s.narration) : '') + '</span><strong>' + fmtPaise(s.amount_paise) + '</strong></div>' +
        (isAdmin() ? '<button class="small" data-action="delete-settlement" data-id="' + esc(s.id) + '">' + esc(t('del')) + '</button>' : '') + '</li>').join('') + '</ul>'
        : '<p class="muted">' + esc(t('nothing')) + '</p>') +
      (isAdmin() ? '<div class="row"><button class="small primary" data-action="add-settlement" data-id="' + esc(p.id) + '">+ ' + esc(t('addSettlement')) + '</button></div>' : '') +
      editButtons('person', p.id) + '</section>';
  }).join('') : '<p class="muted">' + esc(t('nothing')) + '</p>');
}
function viewCategories() {
  const group = (kind) => {
    const list = categories().filter((c) => c.kind === kind);
    return '<section class="card"><h2>' + esc(t(kind)) + '</h2>' +
      (list.length ? '<ul class="list">' + list.map((c) =>
        '<li><div class="row between"><span><strong>' + esc(c.name) + '</strong>' +
        (c.hidden ? ' <span class="badge">' + esc(t('hiddenBadge')) + '</span>' : '') + '</span></div>' + editButtons('category', c.id) + '</li>').join('') + '</ul>'
        : '<p class="muted">' + esc(t('nothing')) + '</p>') + '</section>';
  };
  return addButton('category') + group('income') + group('expense');
}

/* ---------- Report ---------- */
function monthRange(offset) {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + (offset || 0));
  const from = d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-01';
  const last = new Date(d.getFullYear(), d.getMonth()+1, 0);
  return [from, last.getFullYear()+'-'+String(last.getMonth()+1).padStart(2,'0')+'-'+String(last.getDate()).padStart(2,'0')];
}
function viewReport() {
  if (!state.reportFrom) { const r = monthRange(0); state.reportFrom = r[0]; state.reportTo = r[1]; }
  let result = '';
  if (state.report) {
    const r = state.report;
    const inc = r.income_paise != null ? r.income_paise : (r.totals && r.totals.income_paise);
    const exp = r.expense_paise != null ? r.expense_paise : (r.totals && r.totals.expense_paise);
    const surplus = r.surplus_paise != null ? r.surplus_paise : (inc != null && exp != null ? inc - exp : null);
    const catTotals = r.category_totals || r.categories || r.by_category || [];
    result = '<section class="card"><div class="grid three">' +
      '<div>' + esc(t('totalIncome')) + '<div class="big">' + fmtPaise(inc || 0) + '</div></div>' +
      '<div>' + esc(t('totalExpense')) + '<div class="big">' + fmtPaise(exp || 0) + '</div></div>' +
      '<div>' + esc(t('surplus')) + '<div class="big">' + fmtPaise(surplus || 0) + '</div></div></div>' +
      '<h3>' + esc(t('categoryTotals')) + '</h3>' +
      (catTotals.length ? '<div class="table-wrap"><table><tr><th>' + esc(t('category')) + '</th><th>' + esc(t('kind')) + '</th><th>' + esc(t('amount')) + '</th></tr>' +
        catTotals.map((c) => '<tr><td>' + esc(c.name || c.category_name || categoryName(c.category_id) || t('noCategory')) + '</td><td>' +
          esc(c.kind ? t(c.kind) : '') + '</td><td>' + fmtPaise(c.total_paise != null ? c.total_paise : (c.amount_paise || 0)) + '</td></tr>').join('') + '</table></div>'
        : '<p class="muted">' + esc(t('nothing')) + '</p>') + '</section>';
  }
  return '<section class="card"><div class="grid two">' +
    '<div><label>' + esc(t('from')) + '</label><input type="date" id="report-from" value="' + esc(state.reportFrom) + '"></div>' +
    '<div><label>' + esc(t('to')) + '</label><input type="date" id="report-to" value="' + esc(state.reportTo) + '"></div></div>' +
    '<p class="row"><button class="primary" data-action="run-report">' + esc(t('showReport')) + '</button>' +
    '<button data-action="report-quick" data-quick="month">' + esc(t('thisMonthBtn')) + '</button>' +
    '<button data-action="report-quick" data-quick="last">' + esc(t('lastMonth')) + '</button>' +
    '<button data-action="report-quick" data-quick="year">' + esc(t('thisYear')) + '</button></p></section>' + result;
}
async function runReport() {
  state.reportFrom = document.getElementById('report-from').value;
  state.reportTo = document.getElementById('report-to').value;
  try {
    state.report = await api('/api/report?book=' + encodeURIComponent(state.book) +
      '&from=' + encodeURIComponent(state.reportFrom) + '&to=' + encodeURIComponent(state.reportTo));
  } catch (e) {
    /* Fall back to computing from loaded entries so the report still works. */
    const inRange = entries().filter((x) => x.date >= state.reportFrom && x.date <= state.reportTo);
    let inc = 0, exp = 0; const cats = {};
    inRange.forEach((x) => {
      if (x.type === 'income') inc += Number(x.amount_paise || 0);
      if (x.type === 'expense') exp += Number(x.amount_paise || 0);
      if (x.type !== 'transfer') {
        const k = (x.category_id || '') + '|' + x.type;
        cats[k] = cats[k] || {category_id: x.category_id, kind: x.type, total_paise: 0};
        cats[k].total_paise += Number(x.amount_paise || 0);
      }
    });
    state.report = {income_paise: inc, expense_paise: exp, surplus_paise: inc - exp, category_totals: Object.values(cats)};
  }
  render();
}

/* ---------- CSV ---------- */
const CSV_TEMPLATES = {
  accounts: 'code,type,name,institution,branch,last4,nominee,opening_balance,start_date,maturity_date,interest_rate,interest_payout,maturity_amount,auto_renew,premium_amount,premium_due_date,premium_frequency,sum_assured,rd_monthly,rd_due_day,notes\n' +
    'SB001,savings,Main Savings,Example Bank,Main Branch,1234,,10000.00,,,,,,,,,,,,"Opening balance on 2027-01-01"\n' +
    'FD001,fd,Fixed Deposit 1,Example Bank,,5678,,100000,2027-01-01,2028-01-01,7.1,maturity,107100,no,,,,,,\n',
  categories: 'kind,name,hidden\nincome,Interest,no\nexpense,Groceries,no\n',
  entries: 'date,type,amount,account_code,to_account_code,category_name,narration\n2027-01-05,expense,500.00,SB001,,Groceries,Weekly groceries\n2027-01-10,income,2500,SB001,,Interest,FD interest\n2027-01-12,transfer,5000,SB001,FD001,,Moved to FD\n',
  persons: 'name,phone,direction,amount,date,due_date,reason\nExample Person,,receivable,5000,2027-01-05,2027-03-01,Help given\n'
};
const CSV_KINDS = ['accounts','categories','entries','persons'];
function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function parseCsv(text) {
  const rows = []; let row = [], field = '', inQuotes = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') { if (text[i+1] === '"') { field += '"'; i++; } else inQuotes = false; }
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i+1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  if (!rows.length) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => {
    const o = {};
    headers.forEach((h, i) => { o[h] = (r[i] == null ? '' : r[i]).trim(); });
    return o;
  });
}
const truthy = (v) => ['yes','true','1','y'].includes(String(v || '').toLowerCase());
function convertImportRow(kind, r) {
  const errors = [];
  const money = (key, out) => {
    if (r[key] === '' || r[key] == null) return;
    const p = rupeesToPaise(r[key]);
    if (isNaN(p)) errors.push(key + ': ' + r[key]); else out[outKey(key)] = p;
  };
  const outKey = (key) => key + '_paise';
  const out = {};
  const copy = (keys) => keys.forEach((k) => { if (r[k] !== '' && r[k] != null) out[k] = r[k]; });
  if (kind === 'accounts') {
    copy(['code','type','name','institution','branch','last4','nominee','start_date','maturity_date','interest_payout','premium_due_date','premium_frequency','notes']);
    ['opening_balance','maturity_amount','premium_amount','sum_assured','rd_monthly'].forEach((k) => money(k, out));
    if (r.interest_rate) out.interest_rate = Number(r.interest_rate);
    if (r.rd_due_day) out.rd_due_day = Number(r.rd_due_day);
    if (r.auto_renew) out.auto_renew = truthy(r.auto_renew) ? 1 : 0;
    if (!r.code) errors.push('code ' + t('required'));
    if (!['savings','fd','lic','postoffice','rd'].includes(r.type)) errors.push('type: ' + (r.type || ''));
    if (accounts().some((a) => a.code && a.code === r.code)) errors.push(t('duplicate') + ': ' + r.code);
  } else if (kind === 'categories') {
    copy(['kind','name']);
    out.hidden = truthy(r.hidden) ? 1 : 0;
    if (!['income','expense'].includes(r.kind)) errors.push('kind: ' + (r.kind || ''));
    if (!r.name) errors.push('name ' + t('required'));
    if (categories().some((c) => c.kind === r.kind && c.name === r.name)) errors.push(t('duplicate') + ': ' + r.name);
  } else if (kind === 'entries') {
    copy(['date','type','narration','account_code','to_account_code','category_name']);
    money('amount', out);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date || '')) errors.push('date: ' + (r.date || ''));
    if (!['income','expense','transfer'].includes(r.type)) errors.push('type: ' + (r.type || ''));
    if (!(out.amount_paise > 0)) errors.push(t('amountPositive'));
    const acc = accounts().find((a) => a.code === r.account_code);
    if (acc) out.account_id = acc.id; else errors.push(t('unresolved') + ': account_code=' + (r.account_code || ''));
    if (r.type === 'transfer') {
      const to = accounts().find((a) => a.code === r.to_account_code);
      if (to) out.to_account_id = to.id; else errors.push(t('unresolved') + ': to_account_code=' + (r.to_account_code || ''));
      if (acc && to && String(acc.id) === String(to.id)) errors.push(t('sameAccount'));
    }
    if (r.category_name) {
      const cat = categories().find((c) => c.name === r.category_name && (r.type === 'transfer' || c.kind === r.type));
      if (cat) out.category_id = cat.id; else errors.push(t('unresolved') + ': category_name=' + r.category_name);
    }
    delete out.account_code; delete out.to_account_code; delete out.category_name;
    if (entries().some((e) => e.date === r.date && e.type === r.type && Number(e.amount_paise) === out.amount_paise &&
        acc && String(e.account_id) === String(acc.id) && (e.narration || '') === (r.narration || ''))) errors.push(t('duplicate'));
  } else if (kind === 'persons') {
    copy(['name','phone','direction','date','due_date','reason']);
    money('amount', out);
    if (!r.name) errors.push('name ' + t('required'));
    if (!['receivable','payable'].includes(r.direction)) errors.push('direction: ' + (r.direction || ''));
    if (!(out.amount_paise > 0)) errors.push(t('amountPositive'));
    if (persons().some((p) => p.name === r.name && Number(p.amount_paise) === out.amount_paise && p.date === r.date)) errors.push(t('duplicate'));
  }
  return {row: out, errors};
}
function buildImportPreview(kind, rawRows) {
  const seen = new Set();
  const converted = rawRows.map((r, i) => {
    const {row, errors} = convertImportRow(kind, r);
    const key = JSON.stringify(r);
    if (seen.has(key)) errors.push(t('duplicate') + ' (in file)');
    seen.add(key);
    return {index: i + 2, raw: r, row, errors}; /* +2: header is CSV line 1 */
  });
  return {kind, rows: converted, hasErrors: converted.some((x) => x.errors.length)};
}
function viewCsv() {
  const batches = (state.data && state.data.batches) || [];
  let preview = '';
  if (state.importPreview) {
    const p = state.importPreview;
    const headers = p.rows.length ? Object.keys(p.rows[0].raw) : [];
    preview = '<section class="card"><h2>' + esc(t('preview')) + ' — ' + esc(t(p.kind === 'entries' ? 'entries' : p.kind)) +
      ' (' + p.rows.length + ' ' + esc(t('rows')) + ')</h2>' +
      (p.hasErrors ? '<div class="error">' + esc(t('fixErrors')) + '</div>' : '') +
      '<div class="table-wrap"><table><tr><th>#</th>' + headers.map((h) => '<th>' + esc(h) + '</th>').join('') +
      '<th>' + esc(t('errors')) + '</th></tr>' +
      p.rows.slice(0, 100).map((x) => '<tr><td>' + x.index + '</td>' +
        headers.map((h) => '<td>' + esc(x.raw[h]) + '</td>').join('') +
        '<td class="bad">' + esc(x.errors.join('; ')) + '</td></tr>').join('') + '</table></div>' +
      '<button class="primary" data-action="confirm-import"' + (p.hasErrors || !p.rows.length ? ' disabled' : '') + '>' + esc(t('confirmImport')) + '</button></section>';
  }
  return '<section class="card"><h2>' + esc(t('templates')) + '</h2><p class="muted">' + esc(t('templatesNote')) + '</p>' +
    '<div class="row">' + CSV_KINDS.map((k) => '<button data-action="template" data-kind="' + k + '">' + esc(t(k)) + ' CSV</button>').join('') + '</div></section>' +
    '<section class="card"><h2>' + esc(t('importCsv')) + '</h2><label>' + esc(t('fileKind')) + '</label>' +
    '<select id="import-kind">' + CSV_KINDS.map((k) => '<option value="' + k + '"' + (state.importKind===k?' selected':'') + '>' + esc(t(k)) + '</option>').join('') + '</select>' +
    '<label>' + esc(t('chooseFile')) + '</label><input type="file" id="import-file" accept=".csv,text/csv"></section>' + preview +
    '<section class="card"><h2>' + esc(t('exportCsv')) + '</h2><div class="row">' +
    CSV_KINDS.map((k) => '<button data-action="export" data-kind="' + k + '">' + esc(t(k)) + ' CSV</button>').join('') + '</div></section>' +
    '<section class="card"><h2>' + esc(t('batches')) + '</h2>' +
    (batches.length ? '<ul class="list">' + batches.slice().reverse().map((b, i) =>
      '<li><div class="row between"><span>#' + esc(b.id) + ' · ' + esc(b.kind || '') + ' · ' + esc(b.created_at ? new Date(b.created_at).toLocaleString('en-IN') : '') +
      ((b.row_count != null || b.rows_count != null || b.count != null) ? ' · ' + esc(b.row_count != null ? b.row_count : (b.rows_count != null ? b.rows_count : b.count)) + ' ' + esc(t('rows')) : '') + (b.undone_at || b.undone ? ' · ' + esc(t('undone')) : '') + '</span>' +
      (!b.undone_at && !b.undone ? '<button class="small" data-action="undo-batch" data-id="' + esc(b.id) + '">' + esc(i === 0 ? t('undoLast') : t('undoBatch')) + '</button>' : '') +
      '</div></li>').join('') + '</ul>' : '<p class="muted">' + esc(t('nothing')) + '</p>') + '</section>';
}

/* ---------- Log & Settings ---------- */
function summaryOf(v) {
  if (v == null || v === '') return '';
  let obj = v;
  if (typeof v === 'string') { try { obj = JSON.parse(v); } catch (e) { return v; } }
  if (typeof obj !== 'object') return String(obj);
  return Object.keys(obj).filter((k) => obj[k] != null && obj[k] !== '')
    .map((k) => k + '=' + (k.endsWith('_paise') ? fmtPaise(obj[k]) : obj[k])).join(', ');
}
function normalizeEntity(e) {
  const s = String(e || '').toLowerCase();
  if (s.endsWith('ies')) return s.slice(0, -3) + 'y';
  return s.endsWith('s') ? s.slice(0, -1) : s;
}
function viewLog() {
  const audit = (state.data && state.data.audit) || [];
  const deleted = [];
  const del = state.data.deleted || {};
  [['account', del.accounts], ['category', del.categories], ['entry', del.entries], ['person', del.persons], ['settlement', del.settlements]]
    .forEach(([entity, arr]) => (arr || [])
      .forEach((x) => deleted.push({entity, id: x.id, label: x.name || x.code || x.narration || ('#' + x.id)})));
  return (isAdmin() && deleted.length ? '<section class="card"><h2>' + esc(t('deletedItems')) + '</h2><ul class="list">' +
      deleted.map((d) => '<li><div class="row between"><span>' + esc(t(d.entity) || d.entity) + ': ' + esc(d.label) + '</span>' +
        '<button class="small" data-action="restore" data-entity="' + d.entity + '" data-id="' + esc(d.id) + '">' + esc(t('restore')) + '</button></div></li>').join('') +
      '</ul></section>' : '') +
    '<section class="card"><h2>' + esc(t('log')) + '</h2>' +
    (audit.length ? '<ul class="list">' + audit.map((a) => {
      const actionKey = {create:'create',created:'create',update:'update',updated:'update',delete:'delete',deleted:'delete',
        restore:'restoreAction',restored:'restoreAction',import:'importAction',imported:'importAction',undo:'undoAction'}[String(a.action || '').toLowerCase()];
      const entity = normalizeEntity(a.entity || a.entity_type);
      const entityId = a.entity_id != null ? a.entity_id : a.item_id;
      const canRestore = isAdmin() && ['delete','deleted'].includes(String(a.action || '').toLowerCase()) && entity && entityId != null;
      return '<li><div><strong>' + esc(a.created_at ? new Date(a.created_at).toLocaleString(state.lang === 'te' ? 'te-IN' : 'en-IN') : '') + '</strong> · ' +
        esc(a.actor || a.actor_role || '') + ' · ' + esc(actionKey ? t(actionKey) : (a.action || '')) + ' · ' +
        esc(t(entity) || entity) + (entityId != null ? ' #' + esc(entityId) : '') + '</div>' +
        ((a.before != null || a.before_json != null) && summaryOf(a.before != null ? a.before : a.before_json) ? '<div class="muted">' + esc(t('before')) + ': ' + esc(summaryOf(a.before != null ? a.before : a.before_json)) + '</div>' : '') +
        ((a.after != null || a.after_json != null) && summaryOf(a.after != null ? a.after : a.after_json) ? '<div>' + esc(t('after')) + ': ' + esc(summaryOf(a.after != null ? a.after : a.after_json)) + '</div>' : '') +
        (canRestore ? '<button class="small" data-action="restore" data-entity="' + esc(entity) + '" data-id="' + esc(entityId) + '">' + esc(t('restore')) + '</button>' : '') +
        '</li>';
    }).join('') + '</ul>' : '<p class="muted">' + esc(t('nothing')) + '</p>') + '</section>';
}
function viewSettings() {
  return '<section class="card"><h2>' + esc(t('resetFatherPin')) + '</h2>' +
    '<form id="pin-form"><label>' + esc(t('newPin')) + '</label>' +
    '<input id="new-pin" type="tel" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required>' +
    '<p><button class="primary" type="submit">' + esc(t('save')) + '</button></p></form></section>' +
    '<section class="card"><h2>' + esc(t('language')) + '</h2>' + langToggleHtml() + '</section>';
}

/* ---------- Forms (modal) ---------- */
const ACCOUNT_TYPES = ['savings','fd','lic','postoffice','rd'];
function fieldHtml(f, value) {
  const v = value == null ? '' : value;
  if (f.type === 'checkbox') {
    return '<label class="check"><input type="checkbox" name="' + f.name + '"' + (v ? ' checked' : '') + '> ' + esc(t(f.label)) + '</label>';
  }
  let input;
  if (f.type === 'select') {
    input = '<select name="' + f.name + '"' + (f.required ? ' required' : '') + '>' +
      (f.placeholder ? '<option value="">' + esc(t(f.placeholder)) + '</option>' : '') +
      f.options.map((o) => '<option value="' + esc(o.value) + '"' + (String(v) === String(o.value) ? ' selected' : '') + '>' + esc(o.label) + '</option>').join('') + '</select>';
  } else if (f.type === 'textarea') {
    input = '<textarea name="' + f.name + '">' + esc(v) + '</textarea>';
  } else {
    input = '<input name="' + f.name + '" type="' + (f.type || 'text') + '" value="' + esc(v) + '"' +
      (f.step ? ' step="' + f.step + '"' : '') + (f.min != null ? ' min="' + f.min + '"' : '') +
      (f.max != null ? ' max="' + f.max + '"' : '') + (f.maxlength ? ' maxlength="' + f.maxlength + '"' : '') +
      (f.inputmode ? ' inputmode="' + f.inputmode + '"' : '') + (f.required ? ' required' : '') + '>';
  }
  return '<label>' + esc(t(f.label)) + input + '</label>';
}
function formFields(entity, item) {
  const opts = (vals) => vals.map((v) => ({value: v, label: v === 'maturity' ? t('atMaturity') : (t(v) || v)}));
  const accOpts = accounts().map((a) => ({value: a.id, label: accountName(a.id)}));
  const catOpts = categories().filter((c) => !c.hidden || (item && String(c.id) === String(item.category_id)))
    .map((c) => ({value: c.id, label: t(c.kind) + ' · ' + c.name}));
  if (entity === 'account') return [
    {name:'code', label:'code', required:true}, {name:'type', label:'type', type:'select', options:opts(ACCOUNT_TYPES), required:true},
    {name:'name', label:'name', required:true}, {name:'institution', label:'institution'}, {name:'branch', label:'branch'},
    {name:'last4', label:'last4', maxlength:4, inputmode:'numeric'}, {name:'nominee', label:'nominee'},
    {name:'opening_balance', label:'openingBalance', type:'number', step:'0.01', inputmode:'decimal', money:'opening_balance_paise'},
    {name:'start_date', label:'startDate', type:'date'}, {name:'maturity_date', label:'maturityDate', type:'date'},
    {name:'interest_rate', label:'interestRate', type:'number', step:'0.01', inputmode:'decimal'},
    {name:'interest_payout', label:'interestPayout', type:'select', placeholder:'none', options:opts(['monthly','quarterly','maturity'])},
    {name:'maturity_amount', label:'maturityAmount', type:'number', step:'0.01', inputmode:'decimal', money:'maturity_amount_paise'},
    {name:'auto_renew', label:'autoRenew', type:'checkbox'},
    {name:'premium_amount', label:'premiumAmount', type:'number', step:'0.01', inputmode:'decimal', money:'premium_amount_paise'},
    {name:'premium_due_date', label:'premiumDueDate', type:'date'},
    {name:'premium_frequency', label:'premiumFrequency', type:'select', placeholder:'none', options:opts(['monthly','quarterly','yearly'])},
    {name:'sum_assured', label:'sumAssured', type:'number', step:'0.01', inputmode:'decimal', money:'sum_assured_paise'},
    {name:'rd_monthly', label:'rdMonthly', type:'number', step:'0.01', inputmode:'decimal', money:'rd_monthly_paise'},
    {name:'rd_due_day', label:'rdDueDay', type:'number', min:1, max:31, inputmode:'numeric'},
    {name:'notes', label:'notes', type:'textarea'}
  ];
  if (entity === 'entry') return [
    {name:'date', label:'date', type:'date', required:true},
    {name:'type', label:'type', type:'select', options:opts(['income','expense','transfer']), required:true},
    {name:'amount', label:'amount', type:'number', step:'0.01', min:'0.01', inputmode:'decimal', money:'amount_paise', required:true},
    {name:'account_id', label:'account', type:'select', placeholder:'selectAccount', options:accOpts, required:true},
    {name:'to_account_id', label:'toAccount', type:'select', placeholder:'selectAccount', options:accOpts},
    {name:'category_id', label:'category', type:'select', placeholder:'selectCategory', options:catOpts},
    {name:'narration', label:'narration', type:'textarea'}
  ];
  if (entity === 'category') return [
    {name:'kind', label:'kind', type:'select', options:opts(['income','expense']), required:true},
    {name:'name', label:'name', required:true}, {name:'hidden', label:'hidden', type:'checkbox'}
  ];
  if (entity === 'person') return [
    {name:'name', label:'name', required:true}, {name:'phone', label:'phone', type:'tel'},
    {name:'direction', label:'direction', type:'select', options:[{value:'receivable',label:t('receivable')},{value:'payable',label:t('payable')}], required:true},
    {name:'amount', label:'amount', type:'number', step:'0.01', min:'0.01', inputmode:'decimal', money:'amount_paise', required:true},
    {name:'date', label:'date', type:'date', required:true}, {name:'due_date', label:'dueDate', type:'date'},
    {name:'reason', label:'reason', type:'textarea'}
  ];
  if (entity === 'settlement') return [
    {name:'date', label:'date', type:'date', required:true},
    {name:'amount', label:'amount', type:'number', step:'0.01', min:'0.01', inputmode:'decimal', money:'amount_paise', required:true},
    {name:'account_id', label:'account', type:'select', placeholder:'selectAccount', options:accOpts},
    {name:'narration', label:'narration', type:'textarea'}
  ];
  return [];
}
function openForm(entity, item, personId) {
  const fields = formFields(entity, item);
  const title = (item ? t('edit') : t('add')) + ' · ' + (t(entity) || entity);
  $modal.innerHTML = '<div class="modal-back"><div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
    '<h2>' + esc(title) + '</h2><div id="form-error"></div><form id="entity-form">' +
    fields.map((f) => {
      let v = item ? item[f.name] : '';
      if (f.money) v = item ? paiseToRupeeInput(item[f.money]) : '';
      if (!item && f.name === 'date') v = todayStr();
      if (!item && f.name === 'type' && entity === 'account') v = 'savings';
      if (!item && f.name === 'type' && entity === 'entry') v = 'expense';
      return fieldHtml(f, v);
    }).join('') +
    '<p class="row"><button class="primary" type="submit">' + esc(t('save')) + '</button>' +
    '<button type="button" data-action="close-modal">' + esc(t('cancel')) + '</button></p></form></div></div>';
  const form = document.getElementById('entity-form');
  if (entity === 'entry') {
    const typeSel = form.querySelector('[name="type"]');
    const catSel = form.querySelector('[name="category_id"]');
    const toSel = form.querySelector('[name="to_account_id"]');
    const syncEntry = () => {
      const kind = typeSel.value;
      const current = catSel.value;
      catSel.innerHTML = '<option value="">' + esc(t('selectCategory')) + '</option>' +
        categories().filter((c) => kind !== 'transfer' && c.kind === kind && (!c.hidden || String(c.id) === String(current)))
          .map((c) => '<option value="' + esc(c.id) + '"' + (String(c.id) === String(current) ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('');
      catSel.disabled = kind === 'transfer';
      toSel.disabled = kind !== 'transfer';
    };
    typeSel.addEventListener('change', syncEntry); syncEntry();
  }
  form.querySelector('[name]') && form.querySelector('[name]').focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = {book: state.book};
    let error = '';
    fields.forEach((f) => {
      if (f.type === 'checkbox') { body[f.name] = fd.get(f.name) ? 1 : 0; return; }
      const raw = String(fd.get(f.name) == null ? '' : fd.get(f.name)).trim();
      if (f.required && !raw) error = t('required');
      if (f.money) {
        if (raw === '') body[f.money] = null;
        else { const p = rupeesToPaise(raw); if (isNaN(p)) error = t('required'); else body[f.money] = p; }
      } else if (f.name === 'interest_rate' || f.name === 'rd_due_day') {
        body[f.name] = raw === '' ? null : Number(raw);
      } else if (f.name.endsWith('_id')) {
        body[f.name] = raw === '' ? null : (isNaN(Number(raw)) ? raw : Number(raw));
      } else body[f.name] = raw === '' ? null : raw;
    });
    if (entity === 'entry') {
      if (!(body.amount_paise > 0)) error = t('amountPositive');
      if (body.type === 'transfer') {
        if (!body.to_account_id) error = t('required');
        else if (String(body.account_id) === String(body.to_account_id)) error = t('sameAccount');
        body.category_id = null;
      } else body.to_account_id = null;
    }
    if ((entity === 'person' || entity === 'settlement') && !(body.amount_paise > 0)) error = t('amountPositive');
    if (error) { document.getElementById('form-error').innerHTML = '<div class="error">' + esc(error) + '</div>'; return; }
    try {
      if (entity === 'settlement') await post('/api/persons/' + encodeURIComponent(personId) + '/settlements', body);
      else if (item) await put('/api/' + plural(entity) + '/' + encodeURIComponent(item.id), body);
      else await post('/api/' + plural(entity), body);
      closeModal(); toast(t('saved')); await loadState();
    } catch (err) {
      document.getElementById('form-error').innerHTML = '<div class="error">' + esc(err.message) + '</div>';
    }
  });
}
const plural = (e) => ({account:'accounts',category:'categories',entry:'entries',person:'persons',settlement:'settlements'}[e] || e + 's');
function closeModal() { $modal.innerHTML = ''; }
function findItem(entity, id) {
  const arr = {account: accounts(), category: categories(), entry: entries(), person: persons()}[entity] || [];
  return byId(arr, id);
}

/* ---------- Events ---------- */
function bindView() {
  const search = document.getElementById('entry-search');
  if (search) search.addEventListener('input', () => {
    state.entrySearch = search.value;
    const pos = search.selectionStart;
    render();
    const again = document.getElementById('entry-search');
    if (again) { again.focus(); again.setSelectionRange(pos, pos); }
  });
  const typeSel = document.getElementById('entry-type');
  if (typeSel) typeSel.addEventListener('change', () => { state.entryType = typeSel.value; render(); });
  const pinForm = document.getElementById('pin-form');
  if (pinForm) pinForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pin = document.getElementById('new-pin').value.trim();
    if (!/^\d{4}$/.test(pin)) { toast(t('pinMust4')); return; }
    try { await post('/api/settings/father-pin', {pin}); toast(t('pinReset')); pinForm.reset(); }
    catch (err) { toast(err.message); }
  });
  const kindSel = document.getElementById('import-kind');
  if (kindSel) kindSel.addEventListener('change', () => { state.importKind = kindSel.value; state.importPreview = null; render(); });
  const fileInput = document.getElementById('import-file');
  if (fileInput) fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    const text = await file.text();
    state.importPreview = buildImportPreview(state.importKind, parseCsv(text));
    render();
  });
}
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  try {
    if (action === 'lang') setLang(state.lang === 'te' ? 'en' : 'te');
    else if (action === 'login-role') { state.loginRole = btn.dataset.role; renderLogin(); }
    else if (action === 'logout') {
      try { await post('/api/logout'); } catch (err) { /* still clear locally */ }
      state.me = null; state.data = null; state.loginRole = 'father'; renderLogin();
    }
    else if (action === 'tab') { state.tab = btn.dataset.tab; render(); if (state.tab === 'report' && !state.report) runReport(); }
    else if (action === 'book') { state.book = btn.dataset.book; await loadState(); }
    else if (action === 'retry') await loadState();
    else if (action === 'add') openForm(btn.dataset.entity, null);
    else if (action === 'edit') openForm(btn.dataset.entity, findItem(btn.dataset.entity, btn.dataset.id));
    else if (action === 'add-settlement') openForm('settlement', null, btn.dataset.id);
    else if (action === 'close-modal') closeModal();
    else if (action === 'delete') {
      if (!confirm(t('confirmDelete'))) return;
      await del('/api/' + plural(btn.dataset.entity) + '/' + encodeURIComponent(btn.dataset.id));
      toast(t('deleted')); await loadState();
    }
    else if (action === 'delete-settlement') {
      if (!confirm(t('confirmDelete'))) return;
      await del('/api/settlements/' + encodeURIComponent(btn.dataset.id));
      toast(t('deleted')); await loadState();
    }
    else if (action === 'restore') {
      const plural = {account:'accounts',category:'categories',entry:'entries',person:'persons',settlement:'settlements'}[btn.dataset.entity] || btn.dataset.entity;
      await post('/api/restore', {entity: plural, id: btn.dataset.id});
      toast(t('restored')); await loadState();
    }
    else if (action === 'run-report') await runReport();
    else if (action === 'report-quick') {
      const q = btn.dataset.quick;
      if (q === 'year') { const y = new Date().getFullYear(); state.reportFrom = y + '-01-01'; state.reportTo = y + '-12-31'; }
      else { const r = monthRange(q === 'last' ? -1 : 0); state.reportFrom = r[0]; state.reportTo = r[1]; }
      render(); await runReport();
    }
    else if (action === 'template') {
      downloadBlob(new Blob([CSV_TEMPLATES[btn.dataset.kind]], {type: 'text/csv;charset=utf-8'}),
        'e-samsara-' + btn.dataset.kind + '-template.csv');
    }
    else if (action === 'export') {
      const res = await fetch('/api/export?book=' + encodeURIComponent(state.book) + '&kind=' + encodeURIComponent(btn.dataset.kind),
        {credentials: 'same-origin'});
      if (!res.ok) throw new Error('HTTP ' + res.status);
      downloadBlob(await res.blob(), 'e-samsara-' + state.book + '-' + btn.dataset.kind + '.csv');
    }
    else if (action === 'confirm-import') {
      const p = state.importPreview;
      if (!p || p.hasErrors) return;
      await post('/api/import', {book: state.book, kind: p.kind, rows: p.rows.map((x) => x.row)});
      toast(t('imported')); await loadState();
    }
    else if (action === 'undo-batch') {
      if (!confirm(t('undoBatch') + '?')) return;
      await post('/api/import/' + encodeURIComponent(btn.dataset.id) + '/undo');
      toast(t('undone')); await loadState();
    }
  } catch (err) { toast(err.message || String(err)); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

/* ---------- Init ---------- */
(async function init() {
  document.documentElement.lang = state.lang;
  if ('serviceWorker' in navigator) {
    try { await navigator.serviceWorker.register('/sw.js'); } catch (e) { /* app still works online */ }
  }
  try {
    state.me = await api('/api/me');
    state.book = state.me.role === 'father' ? 'father' : (state.me.book || 'father');
    await loadState();
  } catch (e) {
    state.me = null;
    renderLogin();
  }
})();
