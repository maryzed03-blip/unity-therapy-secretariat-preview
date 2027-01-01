// Responsive navigation uses the existing menu, never a duplicate.
document.addEventListener('click',event=>{
 const toggle=event.target.closest('.mobile-menu-toggle');
 if(toggle){const side=toggle.closest('aside');const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));side.classList.toggle('mobile-nav-open',open);return;}
 const nav=event.target.closest('.layout>aside nav');
 if(nav&&event.target.closest('button,a')){const side=nav.closest('aside');side.classList.remove('mobile-nav-open');side.querySelector('.mobile-menu-toggle')?.setAttribute('aria-expanded','false');}
},true);
document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;const side=document.querySelector('.layout>aside.mobile-nav-open');if(!side)return;side.classList.remove('mobile-nav-open');const toggle=side.querySelector('.mobile-menu-toggle');toggle?.setAttribute('aria-expanded','false');toggle?.focus();});
