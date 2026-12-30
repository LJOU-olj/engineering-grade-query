(function(){
  'use strict';
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const point=score=>score?.display==null?'尚未登錄':esc(score.display);
  const date=value=>new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(value));
  const defaultAppeal='https://docs.google.com/forms/d/e/1FAIpQLSclkgvIwyzhQH69rkF1JFxNFoDOvncNJ-QoL5hq1Iovfvnztg/viewform';
  function appealUrl(value){
    try{const url=new URL(value);if(url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&((url.hostname==='docs.google.com'&&/^\/forms\/d\/(?:e\/)?[A-Za-z0-9_-]+\/viewform$/.test(url.pathname))||(url.hostname==='forms.gle'&&/^\/[A-Za-z0-9_-]+$/.test(url.pathname))))return url.origin+url.pathname;}catch{}
    return defaultAppeal;
  }
  const subjects=[['quiz1','第一次小考'],['quiz2','第二次小考'],['quiz3','第三次小考'],['midterm','期中考']];
  const hasScore=item=>Number.isFinite(item?.value);
  function semesterRow(item,hideScore=false){
    return `<div class="exam-weight"><span>折合學期分數</span><strong>${hideScore?'—':point(item)}${!hideScore&&hasScore(item)?' <small>分</small>':''}</strong></div>`;
  }
  function examCard(key,label,exam,released){
    const pending=key==='quiz3'&&!released;
    const recorded=hasScore(exam?.raw);
    const absent=!pending && key!=='final' && exam?.raw?.value==null;
    const status=pending?'尚未開放':recorded?'已登錄':'未登錄';
    const value=pending?'—':absent?'缺考':
      point(exam?.raw)+(recorded?'<span>分</span>':'');
    return `<article class="exam-card${pending?' is-pending':''}" data-subject="${key}">
      <div class="exam-heading"><span class="exam-label">${label}</span>${absent?'':`<span class="small-tag">${status}</span>`}</div>
      <div class="exam-score${pending||!recorded?' unrecorded':''}">${value}</div>
      ${semesterRow(exam?.weighted,pending||absent)}
    </article>`;
  }
  function reportCard(report){
    return examCard('final','期末報告分數',{
      raw:report?.individual_score,
      weighted:hasScore(report?.individual_score)?report.weighted:null,
    });
  }
  function render(data){
    const a=data.attendance,s=data.student;
    const sourceValues=data.snapshot.attendance_basis==='source';
    const rate=a.rate==null?'—':(sourceValues?a.main_score.display:Number(a.rate).toLocaleString('zh-TW',{maximumFractionDigits:2}))+'%';
    const total=data.semester_total?.value;
    const released=data.quiz3_released===true;
    const exams=subjects.map(([key,label])=>examCard(key,label,data.exams.find(e=>e.key===key),released)).join('');
    const records=a.records.map(record=>{
      const state=record.status==='已到'?'present':record.status?'unmarked':'empty';
      return `<tr><th scope="row"><time datetime="${esc(record.date)}">${esc(record.date.replaceAll('-',' / '))}</time></th><td><span class="attendance-status ${state}">${esc(record.status||'尚未登錄')}</span></td></tr>`;
    }).join('');
    const extra=data.extra_points?.value;
    return `<div class="results-heading"><div><p class="eyebrow">YOUR GRADE REPORT</p><h1 id="result-title">${esc(s.name)}，這是你的目前紀錄</h1><p class="student-meta">${esc(s.class_label)}<span>·</span>${esc(s.student_id)}</p></div></div>
      <div class="summary-grid"><article class="semester-card"><p>目前學期累計分數</p><div class="semester-score ${total==null?'unrecorded':''}">${point(data.semester_total)}${total==null?'':'<span>分</span>'}</div>${extra!=null&&extra!==0?`<div class="extra-points"><span>含其他已登錄加分</span><strong>${point(data.extra_points)} 分</strong></div>`:''}</article>
      <article class="attendance-summary"><div class="attendance-summary-top"><span class="exam-label">實際出席率</span></div><div class="attendance-rate">${esc(rate)}</div><p class="attendance-count">已到 <strong>${a.numerator}</strong> 次／共 <strong>${a.denominator}</strong> 次點名</p><progress max="100" value="${a.rate==null?0:a.rate}" aria-label="出席率">${esc(rate)}</progress><div class="attendance-registered"><div><span>出席成績</span><strong>${point(a.main_score)}${a.main_score.value==null?'':' 分'}</strong></div><div><span>折合學期分數</span><strong>${point(a.weighted)}${a.weighted.value==null?'':' 分'}</strong></div></div></article></div>
      <section class="exams-section" aria-labelledby="exams-title"><div class="section-heading"><h2 id="exams-title">各項成績</h2></div><div class="exam-grid">${exams}${reportCard(data.final_report)}</div></section>
      <section class="attendance-panel" aria-labelledby="attendance-title"><div class="section-heading"><div><h2 id="attendance-title">每次點名紀錄</h2><p>僅呈現資料更新日以前的點名日期</p></div><span class="small-tag">共 ${a.records.length} 次</span></div><div class="attendance-table-wrap"><table class="attendance-table"><thead><tr><th scope="col">點名日期</th><th scope="col">登錄情形</th></tr></thead><tbody>${records||'<tr><td colspan="2">目前沒有點名紀錄。</td></tr>'}</tbody></table></div></section>
      <aside class="result-note"><strong>關於這份初步成績</strong>
        <p>出席率、出席成績、各次換算分數與學期累計分數，均為初步統計，實際值以教師為準。</p>
        <p>本學期最終學期成績將不另行公布，請各位同學於學校正式開放學期成績查詢或收到成績單後，自行確認。請勿另外透過私訊或 Email 詢問最終學期成績、額外加分明細或要求提前查詢成績，此類詢問將一律不予回覆。</p>
      </aside>`;
  }
  window.GRADE_PORTAL_VIEW=Object.freeze({render,date,appealUrl});
})();
