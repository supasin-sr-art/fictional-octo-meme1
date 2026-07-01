(function(){
'use strict';
const SESSION_KEY='blackwolf.v354.authenticated';
const ALLOWED_USERNAME='OUS9662';
const ALLOWED_PASSWORD='art0204#';
const $=selector=>document.querySelector(selector);

function setAuthenticated(value){
  document.body.classList.toggle('authenticated',value);
  document.body.classList.toggle('auth-locked',!value);
  const shell=$('#applicationShell');
  if(shell)shell.setAttribute('aria-hidden',value?'false':'true');
  try{
    if(value)sessionStorage.setItem(SESSION_KEY,'1');
    else sessionStorage.removeItem(SESSION_KEY);
  }catch{}
  if(!value){
    setTimeout(()=>$('#authUsername')?.focus(),50);
  }
}

function clearError(){
  const error=$('#authError');
  if(error)error.textContent='';
  document.querySelectorAll('.auth-field').forEach(field=>field.classList.remove('has-error'));
}

function showError(message){
  const error=$('#authError');
  if(error)error.textContent=message;
  document.querySelectorAll('.auth-field').forEach(field=>field.classList.add('has-error'));
  $('#authPassword')?.select();
}

function initAuth(){
  let alreadyAuthenticated=false;
  try{alreadyAuthenticated=sessionStorage.getItem(SESSION_KEY)==='1';}catch{}
  setAuthenticated(alreadyAuthenticated);

  $('#authForm')?.addEventListener('submit',event=>{
    event.preventDefault();
    clearError();
    const username=$('#authUsername')?.value.trim()||'';
    const password=$('#authPassword')?.value||'';
    if(username===ALLOWED_USERNAME&&password===ALLOWED_PASSWORD){
      setAuthenticated(true);
      $('#authPassword').value='';
      return;
    }
    showError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบแล้วลองอีกครั้ง');
  });

  $('#togglePasswordBtn')?.addEventListener('click',()=>{
    const input=$('#authPassword');
    if(!input)return;
    const showing=input.type==='text';
    input.type=showing?'password':'text';
    $('#togglePasswordBtn').textContent=showing?'◉':'◌';
    $('#togglePasswordBtn').setAttribute('aria-label',showing?'แสดงรหัสผ่าน':'ซ่อนรหัสผ่าน');
    input.focus();
  });

  $('#authUsername')?.addEventListener('input',clearError);
  $('#authPassword')?.addEventListener('input',clearError);
  $('#logoutBtn')?.addEventListener('click',()=>{
    setAuthenticated(false);
    const username=$('#authUsername');
    const password=$('#authPassword');
    if(username)username.value='';
    if(password){password.value='';password.type='password';}
    clearError();
  });
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initAuth,{once:true});
else initAuth();
})();
