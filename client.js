// filename: public/client.js
const socket = io(); // connect to same origin
const chatEl = document.getElementById('chat');
const msgInput = document.getElementById('msgInput');
const sendBtn = document.getElementById('sendBtn');
const anonToggle = document.getElementById('anonToggle');
const appearAs = document.getElementById('appearAs');

let anonymous = true;
let myName = 'Mythri';
appearAs.textContent = anonymous ? 'Anonymous' : myName;

anonToggle.addEventListener('click', () => {
  anonymous = !anonymous;
  appearAs.textContent = anonymous ? 'Anonymous' : myName;
  anonToggle.style.opacity = anonymous ? '1' : '.6';
});

// helper to format time
function fmtTime(ts){
  const d = new Date(ts);
  const hh = d.getHours();
  const mm = String(d.getMinutes()).padStart(2,'0');
  const am = hh>=12 ? 'PM':'AM';
  const hh12 = ((hh+11)%12+1);
  return `${hh12}:${mm} ${am}`;
}

function makeMsgEl(msg){
  const container = document.createElement('div');
  const isMe = (!msg.anonymous && msg.name === myName);
  container.className = 'msg' + (isMe ? ' me' : '');
  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  if(msg.avatar){
    avatar.style.backgroundImage = `url(${msg.avatar})`;
    avatar.style.backgroundSize = 'cover';
  } else {
    avatar.textContent = msg.anonymous ? '' : (msg.name ? msg.name.split(' ').map(n=>n[0]).slice(0,2).join('') : 'A');
  }

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  const meta = document.createElement('div');
  meta.className = 'meta';
  meta.textContent = msg.anonymous ? 'Anonymous' : msg.name;
  const content = document.createElement('div');
  content.className = 'text';
  content.innerHTML = msg.content.replace(/\n/g,'<br/>');
  const time = document.createElement('div');
  time.className = 'time';
  time.textContent = fmtTime(msg.ts || msg.ts);

  bubble.appendChild(meta);
  bubble.appendChild(content);
  bubble.appendChild(time);

  container.appendChild(avatar);
  container.appendChild(bubble);
  return container;
}

function scrollToBottom(){
  chatEl.scrollTop = chatEl.scrollHeight;
}

socket.on('initMessages', (msgs) => {
  chatEl.innerHTML = '';
  msgs.forEach(m => chatEl.appendChild(makeMsgEl(m)));
  scrollToBottom();
});

socket.on('newMessage', (msg) => {
  chatEl.appendChild(makeMsgEl(msg));
  scrollToBottom();
});

sendBtn.addEventListener('click', sendMessage);
msgInput.addEventListener('keydown', (e) => {
  if(e.key === 'Enter' && !e.shiftKey){
    e.preventDefault();
    sendMessage();
  }
});

function sendMessage(){
  const txt = msgInput.value.trim();
  if(!txt) return;
  const payload = {
    name: myName,
    avatar: null,
    anonymous: anonymous ? 1 : 0,
    content: txt
  };
  socket.emit('sendMessage', payload);
  msgInput.value = '';
}
