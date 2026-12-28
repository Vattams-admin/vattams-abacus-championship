import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";

type DashboardData = {
  period_days:number; visitors:number; sessions:number; page_views:number;
  pages:Array<{page_path:string;views:number}>;
  verified_income_inr:number; refunded_inr:number; expenses_inr:number; net_profit_loss_inr:number;
  verified_payments:number; pending_payments:number; registrations:number; eligible:number; leads:number; converted_leads:number;
  recent_expenses:Array<{id:string;category:string;description:string;amount_inr:number;expense_date:string}>;
  approved_questions:Array<{id:string;question_code:string;sequence_no:number;question_payload:Record<string,unknown>;marks:number;age_group_id:string;content_version:string}>;
};
const money=(v:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(v);
export function AdminInsights(){
 const [data,setData]=useState<DashboardData|null>(null);
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const [category,setCategory]=useState("Operations"),[description,setDescription]=useState(""),[amount,setAmount]=useState(""),[date,setDate]=useState(new Date().toISOString().slice(0,10));
 const [questionSearch,setQuestionSearch]=useState("");
 const load=useCallback(async()=>{
  if(!supabase){setError("Supabase connection unavailable.");setLoading(false);return;}
  setLoading(true);setError("");
  const {data:result,error:callError}=await supabase.functions.invoke("abacus-admin-insights",{body:{action:"get_dashboard"}});
  if(callError||result?.error){setError(result?.error||callError?.message||"Unable to load analytics.");setLoading(false);return;}
  setData(result as DashboardData);setLoading(false);
 },[]);
 useEffect(()=>{void load();},[load]);
 const questions=useMemo(()=>data?.approved_questions.filter(q=>{
  const payload=q.question_payload||{};
  const text=[q.question_code,payload.question,payload.language,payload.age_band].join(" ").toLowerCase();
  return text.includes(questionSearch.toLowerCase());
 })??[],[data,questionSearch]);
 async function saveExpense(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(!supabase)return;
  setSaving(true);setError("");setMessage("");
  const {data:result,error:callError}=await supabase.functions.invoke("abacus-admin-insights",{body:{action:"add_expense",category,description,amount_inr:Number(amount),expense_date:date}});
  if(callError||result?.error){setError(result?.error||callError?.message||"Expense could not be saved.");}
  else{setMessage("Expense saved. Profit & Loss updated.");setDescription("");setAmount("");await load();}
  setSaving(false);
 }
 return <section className="admin-insights auth-form">
  <div className="admin-insights-head"><div><p className="eyebrow">MANAGEMENT INTELLIGENCE</p><h3>Visitor & Business Analytics</h3><p className="form-note">Visitors: last 30 days · Finance: all recorded transactions</p></div><button type="button" className="secondary" onClick={()=>void load()} disabled={loading}>Refresh</button></div>
  {loading&&!data?<p>Loading secure analytics…</p>:null}
  {error&&<p role="alert" className="form-error">{error}</p>}
  {data&&<>
   <div className="insight-grid">
    <article><small>Unique visitors</small><strong>{data.visitors.toLocaleString("en-IN")}</strong></article>
    <article><small>Sessions</small><strong>{data.sessions.toLocaleString("en-IN")}</strong></article>
    <article><small>Page views</small><strong>{data.page_views.toLocaleString("en-IN")}</strong></article>
    <article><small>Registrations</small><strong>{data.registrations}</strong></article>
    <article><small>Eligible students</small><strong>{data.eligible}</strong></article>
    <article><small>Support leads</small><strong>{data.leads} · {data.converted_leads} converted</strong></article>
   </div>
   <div className="insight-columns">
    <div className="insight-box"><h4>Business performance</h4>
     <p>Verified collections <strong>{money(data.verified_income_inr)}</strong></p>
     <p>Refunds <strong>{money(data.refunded_inr)}</strong></p>
     <p>Pending payments <strong>{data.pending_payments}</strong></p>
     <p>Verified payments <strong>{data.verified_payments}</strong></p>
     <p>Expenses <strong>{money(data.expenses_inr)}</strong></p>
     <p className="insight-profit">Net {data.net_profit_loss_inr>=0?"profit":"loss"} <strong>{money(Math.abs(data.net_profit_loss_inr))}</strong></p>
     <small>Calculated from verified payments minus refunds and recorded expenses. Unverified UPI references are excluded.</small>
    </div>
    <div className="insight-box"><h4>Top visited pages</h4>
     {data.pages.length?data.pages.map(p=><p className="insight-page" key={p.page_path}><span>{p.page_path}</span><strong>{p.views}</strong></p>):<p>No visits recorded yet.</p>}
    </div>
   </div>
   <div className="insight-box"><h4>Add business expense</h4>
    <form className="insight-expense-form" onSubmit={saveExpense}>
     <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option>Operations</option><option>Marketing</option><option>Platform / Hosting</option><option>Payment charges</option><option>Staff / Support</option><option>Event / Venue</option><option>Other</option></select></label>
     <label>Description<input required minLength={2} maxLength={500} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Expense details"/></label>
     <label>Amount (₹)<input required type="number" min="0.01" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0.00"/></label>
     <label>Date<input required type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
     <button className="primary" type="submit" disabled={saving}>{saving?"Saving…":"Save expense"}</button>
    </form>
    {message&&<p role="status" className="form-success">{message}</p>}
    <h4>Recent expenses</h4>
    {data.recent_expenses.length?data.recent_expenses.slice(0,10).map(x=><p className="insight-page" key={x.id}><span>{x.expense_date} · {x.category} — {x.description}</span><strong>{money(Number(x.amount_inr))}</strong></p>):<p>No expenses entered yet.</p>}
   </div>
   <div className="insight-box"><h4>Official Question Bank · Real question content</h4>
    <p className="form-note">All question records are displayed as readable questions and choices. Official answer keys are never returned to this screen.</p>
    <input aria-label="Search approved questions" value={questionSearch} onChange={e=>setQuestionSearch(e.target.value)} placeholder="Search question / code / age band"/>
    <p><strong>{questions.length}</strong> real questions available in this view</p>
    <div className="question-bank-list">{questions.slice(0,80).map(q=>{
      const payload=q.question_payload||{};
      const options=Array.isArray(payload.options)?payload.options:[];
      return <article className="question-bank-item" key={q.id}>
       <div><strong>{q.sequence_no}. {String(payload.question??"Question text unavailable")}</strong><small>{q.question_code} · {String(payload.age_band??"Age group")} · {q.marks} mark(s) · {q.review_status.replaceAll("_", " ")}</small></div>
       {options.length>0&&<ol type="A">{options.map((option,i)=><li key={i}>{String(option)}</li>)}</ol>}
      </article>;
    })}</div>
    {questions.length>80&&<small>Showing first 80 matching questions. Refine search to locate a specific question.</small>}
   </div>
  </>}
 </section>;
}
