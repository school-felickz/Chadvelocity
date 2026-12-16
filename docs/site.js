import { products } from './catalog.js';

const sections = new Map([
  ['packages', 'Packages'], ['destinations', 'Destinations'], ['flights', 'Flights'],
  ['hotels', 'Hotels'], ['cars', 'Cars'], ['cruises', 'Cruises'], ['gnomeshop', 'Gnome Shop']
]);
const main = document.querySelector('main');
const nav = document.querySelector('nav');
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const key = 'chadvelocity:demo:v1';
let state = {};
try { state = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
const cart = new Map();
for (const {id} of products) {
  const n = state.cart?.[id];
  if (Number.isInteger(n) && n > 0 && n <= 99) cart.set(id, n);
}
let profile = typeof state.profile === 'string' ? state.profile.slice(0, 32) : '';
let signedIn = Boolean(profile && state.signedIn);
let receipt;
let lastGroup = 'packages';
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({cart: Object.fromEntries(cart), profile, signedIn}));
  } catch { /* Keep the demo working in memory when storage is blocked. */ }
  header();
}
function header() {
  document.querySelector('#count').textContent = [...cart.values()].reduce((a,b) => a+b, 0);
  const member = document.querySelector('#member');
  if (signedIn) {
    member.innerHTML = '<a href="#profile"></a> &nbsp;|&nbsp; <button class="link" id="out">Sign out</button>';
    member.querySelector('a').textContent = profile;
  } else {
    member.innerHTML = '<a href="#profile">Join now</a> &nbsp;|&nbsp; <a href="#signin">Sign in</a>';
  }
}

nav.innerHTML = '<a href="#home">Home</a>' + [...sections].map(([slug, label]) => `
  <div><a href="#${slug}">${label}</a>
    <div class="dropdown"><a href="#${slug}">All ${label}</a>
    <a href="#${slug}/deals">Deals</a></div>
  </div>`).join('');

function catalog(group, deals) {
  lastGroup = group;
  const items = products.filter(p => p.group === group);
  if (deals) items.sort((a,b) => a.price-b.price);
  const title = group === 'cars' ? 'Car Rentals' : sections.get(group);
  main.innerHTML = `<h1>${title}${deals ? ' · Lowest prices first' : ''}</h1>` +
    items.map(p => `<article>
      <button data-info="${p.id}" aria-label="Details for ${p.name}" class="photo">
        <img src="${p.image}" alt=""></button>
      <div><button class="link" data-info="${p.id}" aria-expanded="false" aria-controls="d${p.id}">${p.name}</button>
        <div class="details" id="d${p.id}" hidden>${p.details.join('<br>')}</div></div>
      <span>${group === 'packages' ? 'Starting from ' : ''}$${p.price}</span>
      <button data-add="${p.id}">Add To Cart</button>
    </article>`).join('');
}

function summary(items, editable) {
  const total = items.reduce((sum, p) => sum+p.price*p.qty, 0);
  return `<table><thead><tr><th>Product</th><th>Cost</th><th>Qty</th><th>Total</th></tr></thead>
    <tbody>${items.map(p => `<tr><td>${p.name}
        ${editable ? `<br><button class="link" data-remove="${p.id}">Remove</button>` : ''}</td>
        <td>${money.format(p.price)}</td>
        <td>${editable ? `<input type="number" aria-label="Quantity for ${p.name}" data-qty="${p.id}" min="1" max="99" value="${p.qty}" required>` : p.qty}</td>
        <td>${money.format(p.price*p.qty)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th colspan="3">Total</th><td>${money.format(total)}</td></tr></tfoot></table>`;
}
function shopping(page) {
  const items = products.filter(p => cart.has(p.id)).map(p => ({...p, qty:cart.get(p.id)}));
  const back = `<a href="#${lastGroup}">Continue shopping</a>`;
  if (page === 'thanks' && receipt) {
    main.innerHTML = `<h1>Thank you!</h1><p class="center">Demo complete. No bookings or charges were made.</p>
      ${summary(receipt, false)}<p class="center">${back}</p>`;
  } else if (!items.length) {
    main.innerHTML = `<h1>My Cart</h1><p class="center">Your cart is empty.</p><p class="center">${back}</p>`;
  } else if (page === 'checkout') {
    main.innerHTML = `<h1>Review your order</h1><p class="center" id="traveler"></p>
      ${summary(items, false)}<p>This is a simulation. No payment or personal information is needed.</p>
      <div class="actions"><a href="#cart">Edit cart</a><button id="confirm">Place demo order</button></div>`;
    document.querySelector('#traveler').textContent = signedIn ? 'Traveler: '+profile : 'Guest checkout';
    document.querySelector('#confirm').onclick = () => {
      receipt = items;
      cart.clear();
      save();
      location.hash = 'thanks';
    };
  } else {
    main.innerHTML = `<h1>My Cart</h1>${summary(items, true)}
      <div class="actions">${back}<button id="checkout">Checkout</button></div>`;
    document.querySelector('#checkout').onclick = () => { location.hash = 'checkout'; };
  }
}
function account(login) {
  if (login && profile) {
    main.innerHTML = '<h1>Sign in</h1><p class="center">Use the demo profile saved on this device.</p><p class="center"><button id="login"></button></p>';
    const button = document.querySelector('#login');
    button.textContent = 'Continue as '+profile;
    button.onclick = () => { signedIn=true; save(); location.hash='home'; };
    return;
  }
  main.innerHTML = `<h1>${login ? 'Create a profile to sign in' : 'Travel profile'}</h1>
    <form class="center"><p>Try a fictional nickname. This demo saves it only in your browser.</p>
    <label>Nickname <input maxlength="32" required placeholder="Roaming Gnome" autocomplete="off"></label>
    <button>Save profile</button></form>`;
  const input = main.querySelector('input');
  input.value = profile;
  main.querySelector('form').onsubmit = e => {
    e.preventDefault();
    if (!input.value.trim()) { input.value=''; input.reportValidity(); return; }
    profile=input.value.trim();
    signedIn=true;
    save();
    location.hash='home';
  };
}

function render() {
  const [page,sort] = (location.hash.slice(1) || 'home').split('/');
  if (page === 'content') { main.focus(); return; }
  if (sections.has(page)) catalog(page,sort === 'deals');
  else if (['cart','checkout','thanks'].includes(page)) shopping(page);
  else if (['profile','signin'].includes(page)) account(page === 'signin');
  else {
    const template = [...document.querySelectorAll('template')].find(t => t.id === page) || document.querySelector('#home');
    main.replaceChildren(template.content.cloneNode(true));
  }
  for (const link of nav.querySelectorAll('a')) {
    const active = link.hash === '#'+(sections.has(page) ? page : 'home') && !link.closest('.dropdown');
    if (active) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  document.title = main.querySelector('h1').textContent+' | Chadvelocity';
  main.focus({preventScroll:true});
  window.scrollTo(0,0);
}
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const {add,remove,info} = b.dataset;
  if (info) {
    const detail = document.getElementById('d'+info);
    detail.hidden = !detail.hidden;
    for (const button of b.closest('article').querySelectorAll('[data-info]')) button.setAttribute('aria-expanded', !detail.hidden);
  } else if (add) {
    cart.set(+add,Math.min(99,(cart.get(+add)||0)+1));
    save();
    location.hash='cart';
  } else if (remove) {
    cart.delete(+remove);
    save();
    shopping('cart');
  } else if (b.id === 'out') {
    signedIn=false;
    save();
    render();
  } else if (b.id === 'reset') {
    cart.clear();
    receipt=null;
    signedIn=false;
    profile='';
    try { localStorage.removeItem(key); } catch {}
    header();
    location.hash='home';
  }
});
main.addEventListener('input', e => {
  const field = e.target;
  if (!field.dataset.qty) return;
  const checkout = document.querySelector('#checkout');
  checkout.disabled = !!main.querySelector('input:invalid');
  if (!field.validity.valid) return;
  const id=Number(field.dataset.qty);
  cart.set(id,field.valueAsNumber);
  save();
  field.closest('tr').lastElementChild.textContent = money.format(products.find(p=>p.id===id).price*cart.get(id));
  const total = products.reduce((s,p)=>s+p.price*(cart.get(p.id)||0),0);
  main.querySelector('tfoot td').textContent = money.format(total);
});
document.querySelector('#skip').onclick = e => {e.preventDefault(); main.focus();};
window.addEventListener('hashchange', render);
header();
render();
