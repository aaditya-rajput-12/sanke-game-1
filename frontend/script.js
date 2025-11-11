// Simple, smooth snake implementation using requestAnimationFrame
const API_BASE = '/api'; // nginx proxies /api to backend

let canvas = document.getElementById('gameCanvas');
let ctx = canvas.getContext('2d');
let width = canvas.width, height = canvas.height;

// Game variables
let snake = [{x: 200, y: 200}, {x: 180, y:200}, {x:160,y:200}];
let dir = {x:20, y:0};
let food = {x: 400, y: 200};
let score = 0;
let speed = 120; // ms per move
let lastFrame = 0;
let running = false;

// Auth
let token = null;
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');

async function register(){
  const res = await fetch(API_BASE + '/auth/register', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({username: usernameInput.value, password: passwordInput.value})
  });
  const data = await res.json();
  alert(data.msg || 'Registered');
}

async function login(){
  const res = await fetch(API_BASE + '/auth/login', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({username: usernameInput.value, password: passwordInput.value})
  });
  if(res.ok){
    const data = await res.json();
    token = data.access_token;
    document.getElementById('logoutBtn').style.display='inline-block';
    document.getElementById('loginBtn').style.display='none';
    document.getElementById('registerBtn').style.display='none';
    alert('Logged in as ' + data.username);
  } else {
    const err = await res.json();
    alert(err.msg || 'Login failed');
  }
}

document.getElementById('registerBtn').addEventListener('click', register);
document.getElementById('loginBtn').addEventListener('click', login);
document.getElementById('logoutBtn').addEventListener('click', ()=>{ token=null; location.reload(); });

function drawSquare(x,y,size,angle=0, fillStyle='#7CE0FF'){
  ctx.save();
  ctx.translate(x+size/2, y+size/2);
  ctx.rotate(angle);
  ctx.fillStyle = fillStyle;
  ctx.fillRect(-size/2, -size/2, size, size);
  ctx.restore();
}

function placeFood(){
  const grid = 20;
  food.x = Math.floor(Math.random() * (width/grid)) * grid;
  food.y = Math.floor(Math.random() * (height/grid)) * grid;
}

function resetGame(){
  snake = [{x: 200, y: 200}, {x: 180, y:200}, {x:160,y:200}];
  dir = {x:20,y:0};
  score = 0;
  placeFood();
}

function updateLogic(){
  // Move snake
  const head = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};
  snake.unshift(head);
  // Eat food
  if(head.x === food.x && head.y === food.y){
    score += 10;
    placeFood();
    // speed up slightly
    if(score % 50 === 0 && speed > 40) speed -= 8;
  } else {
    snake.pop();
  }
  // Collisions: walls
  if(head.x < 0 || head.x >= width || head.y < 0 || head.y >= height){
    endGame();
  }
  // self collision
  for(let i=1;i<snake.length;i++){
    if(snake[i].x===head.x && snake[i].y===head.y){ endGame(); }
  }
}

function render(){
  ctx.clearRect(0,0,width,height);
  // draw food with glow
  ctx.save();
  ctx.fillStyle = '#FF6B6B';
  ctx.fillRect(food.x, food.y, 20, 20);
  ctx.restore();

  // draw snake with gradient for "realistic" feel
  for(let i=0;i<snake.length;i++){
    const s = snake[i];
    let shade = Math.max(0, 1 - i / snake.length);
    let size = 20 - (i > 0 ? Math.min(8, i/2) : 0);
    drawSquare(s.x, s.y, size, 0, `rgba(${Math.floor(124*shade+60)},${Math.floor(224*shade+40)},255,1)`);
  }
  document.getElementById('score').innerText = 'Score: ' + score;
}

function gameLoop(timestamp){
  if(!running) return;
  if(timestamp - lastFrame > speed){
    updateLogic();
    render();
    lastFrame = timestamp;
  }
  requestAnimationFrame(gameLoop);
}

function startGame(){ running=true; resetGame(); requestAnimationFrame(gameLoop); }
function endGame(){ running=false; setTimeout(()=> alert('Game over! Score: '+score), 50); submitScore(); }

function changeDirection(e){
  const key = e.key;
  if(key === 'ArrowUp' && dir.y===0){ dir = {x:0,y:-20}; }
  if(key === 'ArrowDown' && dir.y===0){ dir = {x:0,y:20}; }
  if(key === 'ArrowLeft' && dir.x===0){ dir = {x:-20,y:0}; }
  if(key === 'ArrowRight' && dir.x===0){ dir = {x:20,y:0}; }
}

document.addEventListener('keydown', changeDirection);
document.getElementById('startBtn').addEventListener('click', startGame);

async function submitScore(){
  if(!token) return; // only submit for logged-in users
  try{
    await fetch(API_BASE + '/score', {
      method:'POST', headers:{'Content-Type':'application/json', 'Authorization':'Bearer '+token},
      body: JSON.stringify({score: score})
    });
    fetchLeaderboard();
  }catch(e){ console.error(e); }
}

async function fetchLeaderboard(){
  try{
    const res = await fetch(API_BASE + '/leaderboard?n=10');
    const data = await res.json();
    const lb = document.getElementById('leaderboard');
    lb.innerHTML = '<h3>Leaderboard</h3>' + data.map(d=>`<div>${d.username}: ${d.score}</div>`).join('');
  }catch(e){ console.error(e); }
}

// Initial setup
placeFood();
fetchLeaderboard();
