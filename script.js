


// ============================================================
//  SECCIÓN 1: PARTÍCULAS DE FONDO
//  Crea partículas flotantes doradas y blancas en el fondo
//  usando un elemento <canvas> que cubre toda la pantalla.
// ============================================================

const bgC = document.getElementById('bg-canvas'); // Canvas de fondo
const bgX = bgC.getContext('2d');                  // Contexto 2D para dibujar
let pts = [], BW, BH;                              // Array de partículas y dimensiones

// Ajusta el tamaño del canvas cuando cambia la ventana
function bResize() { BW = bgC.width = innerWidth; BH = bgC.height = innerHeight; }
bResize();
addEventListener('resize', bResize);

// Crea 90 partículas con posición, velocidad y opacidad aleatoria
for (let i = 0; i < 90; i++) pts.push({
  x: Math.random() * innerWidth,    // Posición X aleatoria
  y: Math.random() * innerHeight,   // Posición Y aleatoria
  r: Math.random() * 1.4 + .3,      // Radio (tamaño) de la partícula
  vx: (Math.random() - .5) * .13,   // Velocidad horizontal
  vy: -(Math.random() * .25 + .04), // Velocidad vertical (hacia arriba)
  a: Math.random() * .4 + .08,      // Opacidad
  gold: Math.random() > .55,        // true = dorada, false = blanca
  life: null                         // null = partícula permanente
});

// Crea una explosión de partículas en la posición (x,y)
// Se usa cuando el usuario presiona "Lanzar Hechizo"
function burst(x, y, n = 35) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2; // Ángulo aleatorio
    const s = Math.random() * 3.5 + 1;    // Velocidad aleatoria
    pts.push({
      x, y,
      r: Math.random() * 2 + .5,
      vx: Math.cos(a) * s,        // Velocidad X según ángulo
      vy: Math.sin(a) * s - 2.5,  // Velocidad Y (hacia arriba)
      a: .9, gold: true,
      life: 1  // life = 1 significa que desaparece gradualmente
    });
  }
}

// Animación continua: mueve y dibuja cada partícula en cada frame
function animBg() {
  bgX.clearRect(0, 0, BW, BH); // Limpia el canvas en cada frame
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    p.x += p.vx; p.y += p.vy; // Mueve la partícula
    if (p.life != null) {
      // Partícula temporal (explosión): se desvanece gradualmente
      p.life -= .025; p.a = p.life;
      if (p.life <= 0) { pts.splice(i, 1); continue; } // Elimina si ya no se ve
    } else if (p.y < -5) {
      // Partícula permanente: si sale por arriba, reaparece abajo
      p.y = BH + 5; p.x = Math.random() * BW;
    }
    // Dibuja la partícula como un círculo
    bgX.beginPath(); bgX.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    bgX.fillStyle = p.gold ? `rgba(201,168,76,${p.a})` : `rgba(255,255,255,${p.a * .45})`;
    bgX.fill();
  }
  requestAnimationFrame(animBg); // Llama al siguiente frame
}
animBg(); // Inicia la animación


// ============================================================
//  SECCIÓN 2: ANALIZADOR LÉXICO
//
//  La función lex() lee el código fuente carácter por carácter
//  y lo convierte en una lista de TOKENS.
//
//  Un TOKEN es la unidad mínima con significado. Ejemplos:
//    "grimorio" → RESERVADA
//    "x"        → IDENTIFICADOR
//    "10"       → NUMERO
//    ":="       → ASIGNACION
//
//  Si encuentra algo inválido lo agrega a la lista de errores.
// ============================================================

// Todas las palabras reservadas de SpellScript
const RESERVED = new Set([
  'grimorio','finis','caldero','pergamino','oraculo',
  'patronus','nox','conjuro','salvo','aguarda',
  'alohomora','hechizo','reparo','lumos','expulso','lanza'
]);

// Iconos para cada tipo de token (se muestran en la interfaz)
const TICONS = {
  RESERVADA:'🔮', IDENTIFICADOR:'📛', NUMERO:'🔢',
  TEXTO:'💬', OPERADOR:'⚡', ASIGNACION:'➡️',
  COMPARADOR:'⚖️', DELIMITADOR:'🔲', BOOLEANO:'✨'
};

function lex(code) {
  const tokens = []; // Lista de tokens encontrados
  const errors = []; // Lista de errores léxicos
  let i = 0;         // Posición actual en el código
  let line = 1;      // Línea actual
  let col = 1;       // Columna actual

  while (i < code.length) {
    const ch = code[i];

    // Salto de línea → incrementa contador de línea
    if (ch === '\n') { line++; col = 1; i++; continue; }

    // Espacios en blanco → los ignora
    if (/\s/.test(ch)) { col++; i++; continue; }

    // Comentarios // → ignora todo hasta el final de la línea
    if (ch === '/' && code[i+1] === '/') {
      while (i < code.length && code[i] !== '\n') i++;
      continue;
    }

    // Cadenas de texto → busca desde " hasta el siguiente "
    if (ch === '"') {
      let v = '"', c0 = col; i++; col++;
      while (i < code.length && code[i] !== '"' && code[i] !== '\n') { v += code[i]; i++; col++; }
      if (code[i] === '"') {
        v += '"'; i++; col++;
        tokens.push({ tipo: 'TEXTO', valor: v, line, col: c0 }); // Token válido
      } else {
        errors.push({ tipo: 'Léxico', desc: 'Cadena no cerrada', line, col: c0 }); // Error léxico
      }
      continue;
    }

    // Números → agrupa todos los dígitos consecutivos
    if (/[0-9]/.test(ch)) {
      let v = '', c0 = col;
      while (i < code.length && /[0-9.]/.test(code[i])) { v += code[i]; i++; col++; }
      tokens.push({ tipo: 'NUMERO', valor: v, line, col: c0 });
      continue;
    }

    // Palabras → identifica si es reservada, booleano o identificador
    if (/[a-zA-Z_]/.test(ch)) {
      let v = '', c0 = col;
      while (i < code.length && /[a-zA-Z0-9_]/.test(code[i])) { v += code[i]; i++; col++; }
      if (v === 'patronus' || v === 'nox') {
        tokens.push({ tipo: 'BOOLEANO', valor: v, line, col: c0 }); // Valor booleano
      } else if (RESERVED.has(v)) {
        tokens.push({ tipo: 'RESERVADA', valor: v, line, col: c0 }); // Palabra reservada válida
      } else if (RESERVED.has(v.toLowerCase())) {
        errors.push({ tipo: 'Léxico', desc: `Palabra reservada mal escrita: '${v}' — debe ser '${v.toLowerCase()}'`, line, col: c0 }); // Error: mayúsculas
      } else {
        tokens.push({ tipo: 'IDENTIFICADOR', valor: v, line, col: c0 }); // Nombre de variable
      }
      continue;
    }

    // Operador de asignación :=
    if (ch === ':' && code[i+1] === '=') {
      tokens.push({ tipo: 'ASIGNACION', valor: ':=', line, col });
      i += 2; col += 2; continue;
    }

    // Comparadores de dos caracteres: == != <= >=
    if ((ch==='='&&code[i+1]==='=') || (ch==='!'&&code[i+1]==='=') ||
        (ch==='<'&&code[i+1]==='=') || (ch==='>'&&code[i+1]==='=')) {
      tokens.push({ tipo: 'COMPARADOR', valor: ch+code[i+1], line, col });
      i += 2; col += 2; continue;
    }

    // Comparadores de un carácter: < >
    if (ch === '<' || ch === '>') {
      tokens.push({ tipo: 'COMPARADOR', valor: ch, line, col });
      i++; col++; continue;
    }

    // Operadores aritméticos: + - * /
    if (['+','-','*','/'].includes(ch)) {
      tokens.push({ tipo: 'OPERADOR', valor: ch, line, col });
      i++; col++; continue;
    }

    // Delimitadores: ( ) { } , ;
    if (['(',')','{','}',',',';'].includes(ch)) {
      tokens.push({ tipo: 'DELIMITADOR', valor: ch, line, col });
      i++; col++; continue;
    }

    // Cualquier otro carácter → ERROR LÉXICO
    errors.push({ tipo: 'Léxico', desc: `Carácter no permitido: '${ch}'`, line, col });
    i++; col++;
  }

  return { tokens, errors };
}


// ============================================================
//  SECCIÓN 3: ANALIZADOR SINTÁCTICO
//
//  La función parse() recibe los tokens del léxico y verifica
//  que el ORDEN sea correcto según las reglas BNF.
//
//  Método: Descendente Recursivo (cada regla BNF = una función)
//
//  Funciones auxiliares:
//    cur()  → mira el token actual sin consumirlo
//    peek() → verifica tipo/valor del token actual
//    eat()  → consume el token si coincide, si no → error
// ============================================================

function parse(tokens) {
  let pos = 0;       // Posición actual en la lista de tokens
  const errors = []; // Errores sintácticos encontrados
  const syms = [];   // Tabla de símbolos (variables declaradas)

  const cur = () => tokens[pos] || null; // Token actual

  // Verifica si el token actual coincide con tipo y/o valor
  const peek = (t, v) => {
    const tk = cur();
    if (!tk) return false;
    if (t && tk.tipo !== t) return false;
    if (v && tk.valor !== v) return false;
    return true;
  };

  // Consume el token actual si coincide, sino genera error sintáctico
  const eat = (t, v) => {
    const tk = cur();
    if (!tk) { errors.push({ tipo: 'Sintáctico', desc: `Se esperaba '${v||t}' pero llegó al final`, line: '?', col: '?' }); return null; }
    if (t && tk.tipo !== t) { errors.push({ tipo: 'Sintáctico', desc: `Se esperaba ${t} pero encontró '${tk.valor}'`, line: tk.line, col: tk.col }); return null; }
    if (v && tk.valor !== v) { errors.push({ tipo: 'Sintáctico', desc: `Se esperaba '${v}' pero encontró '${tk.valor}'`, line: tk.line, col: tk.col }); return null; }
    pos++; return tk;
  };

  // REGLA: <programa> ::= grimorio <id> <bloque> finis
  function programa() {
    const n = { tipo: 'Programa' };
    if (!eat('RESERVADA', 'grimorio')) return null;
    const nm = eat('IDENTIFICADOR');
    n.nombre = nm ? nm.valor : '?';
    n.hijos = bloque();
    eat('RESERVADA', 'finis');
    return n;
  }

  // REGLA: <bloque> ::= <instruccion> | <instruccion> <bloque>
  // Procesa instrucciones hasta encontrar finis, salvo o }
  function bloque() {
    const inst = [];
    while (pos < tokens.length) {
      const t = cur(); if (!t) break;
      if (t.tipo === 'RESERVADA' && (t.valor === 'finis' || t.valor === 'salvo')) break;
      if (t.tipo === 'DELIMITADOR' && t.valor === '}') break;
      const i = instruccion();
      if (i) inst.push(i); else pos++;
    }
    return inst;
  }

  // REGLA: detecta qué tipo de instrucción viene y llama su función
  function instruccion() {
    const t = cur(); if (!t) return null;
    if (t.tipo === 'RESERVADA' && ['caldero','pergamino','oraculo'].includes(t.valor)) return declaracion();
    if (t.tipo === 'RESERVADA' && t.valor === 'lumos')     return lumos();
    if (t.tipo === 'RESERVADA' && t.valor === 'conjuro')   return conjuro();
    if (t.tipo === 'RESERVADA' && t.valor === 'aguarda')   return mientras();
    if (t.tipo === 'RESERVADA' && t.valor === 'alohomora') return para();
    if (t.tipo === 'RESERVADA' && t.valor === 'hechizo')   return hechizo();
    if (t.tipo === 'RESERVADA' && t.valor === 'reparo')    return reparo();
    if (t.tipo === 'RESERVADA' && t.valor === 'expulso')   { pos++; return { tipo: 'expulso', hijos: [] }; }
    if (t.tipo === 'IDENTIFICADOR') return asignacion();
    errors.push({ tipo: 'Sintáctico', desc: `Instrucción inesperada: '${t.valor}'`, line: t.line, col: t.col });
    return null;
  }

  // REGLA: <tipo> <id> := <expresion> → también agrega a tabla de símbolos
  function declaracion() {
    const tp = eat('RESERVADA');
    const id = eat('IDENTIFICADOR');
    eat('ASIGNACION', ':=');
    const ex = expresion();
    if (id) syms.push({ nombre: id.valor, tipo: tp ? tp.valor : '?', line: id.line });
    return { tipo: 'Declaracion', label: (tp?tp.valor:'?')+' '+(id?id.valor:'?'), hijos: ex?[ex]:[] };
  }

  // REGLA: <id> := <expresion>
  function asignacion() {
    const id = eat('IDENTIFICADOR'); eat('ASIGNACION', ':='); const ex = expresion();
    return { tipo: 'Asignacion', label: (id?id.valor:'?')+' :=', hijos: ex?[ex]:[] };
  }

  // REGLA: lumos ( <expresion> )
  function lumos() {
    eat('RESERVADA', 'lumos'); eat('DELIMITADOR', '('); const ex = expresion(); eat('DELIMITADOR', ')');
    return { tipo: 'lumos', hijos: ex?[ex]:[] };
  }

  // REGLA: conjuro ( <condicion> ) { <bloque> } [salvo { <bloque> }]
  function conjuro() {
    eat('RESERVADA', 'conjuro'); eat('DELIMITADOR', '(');
    const c = condicion(); eat('DELIMITADOR', ')'); eat('DELIMITADOR', '{');
    const th = bloque(); eat('DELIMITADOR', '}');
    let sn = [];
    if (peek('RESERVADA', 'salvo')) { eat('RESERVADA', 'salvo'); eat('DELIMITADOR', '{'); sn = bloque(); eat('DELIMITADOR', '}'); }
    const hijos = [];
    if (c) hijos.push(c);
    if (th.length) hijos.push({ tipo: 'then', hijos: th });
    if (sn.length) hijos.push({ tipo: 'sinon', hijos: sn });
    return { tipo: 'conjuro', hijos };
  }

  // REGLA: aguarda ( <condicion> ) { <bloque> }
  function mientras() {
    eat('RESERVADA', 'aguarda'); eat('DELIMITADOR', '(');
    const c = condicion(); eat('DELIMITADOR', ')'); eat('DELIMITADOR', '{');
    const b = bloque(); eat('DELIMITADOR', '}');
    const hijos = []; if (c) hijos.push(c); if (b.length) hijos.push({ tipo: 'bloque', hijos: b });
    return { tipo: 'aguarda', hijos };
  }

  // REGLA: alohomora ( <decl> ; <cond> ; <asig> ) { <bloque> }
  function para() {
    eat('RESERVADA', 'alohomora'); eat('DELIMITADOR', '(');
    const ini = declaracion(); eat('DELIMITADOR', ';'); // Inicialización
    const c = condicion();     eat('DELIMITADOR', ';'); // Condición
    const up = asignacion();   eat('DELIMITADOR', ')'); // Actualización
    eat('DELIMITADOR', '{'); const b = bloque(); eat('DELIMITADOR', '}');
    const hijos = []; if (ini) hijos.push(ini); if (c) hijos.push(c); if (up) hijos.push(up); if (b.length) hijos.push({ tipo: 'bloque', hijos: b });
    return { tipo: 'alohomora', hijos };
  }

  // REGLA: hechizo <id> ( <params> ) { <bloque> }
  function hechizo() {
    eat('RESERVADA', 'hechizo'); const nm = eat('IDENTIFICADOR'); eat('DELIMITADOR', '(');
    const params = [];
    while (!peek('DELIMITADOR', ')') && pos < tokens.length) {
      const pt = eat('RESERVADA'), pn = eat('IDENTIFICADOR');
      if (pt && pn) params.push({ tipo: 'param', label: pt.valor+' '+pn.valor, hijos: [] });
      if (peek('DELIMITADOR', ',')) eat('DELIMITADOR', ','); else break;
    }
    eat('DELIMITADOR', ')'); eat('DELIMITADOR', '{'); const b = bloque(); eat('DELIMITADOR', '}');
    return { tipo: 'hechizo', label: 'hechizo '+(nm?nm.valor:'?'), hijos: [...params, ...(b.length?[{tipo:'bloque',hijos:b}]:[])] };
  }

  // REGLA: reparo <expresion>
  function reparo() {
    eat('RESERVADA', 'reparo'); const ex = expresion();
    return { tipo: 'reparo', hijos: ex?[ex]:[] };
  }

  // REGLA: <expresion> → maneja operaciones aritméticas: x + y, a * b
  function expresion() {
    let l = primario();
    while (peek('OPERADOR')) {
      const op = eat('OPERADOR'); const r = primario();
      l = { tipo: 'op', label: op?op.valor:'?', hijos: [l,r].filter(Boolean) };
    }
    return l;
  }

  // REGLA: <condicion> → maneja comparaciones: x > 5, i < 10
  function condicion() {
    const l = expresion();
    if (peek('COMPARADOR')) {
      const op = eat('COMPARADOR'); const r = expresion();
      return { tipo: 'condicion', label: op?op.valor:'?', hijos: [l,r].filter(Boolean) };
    }
    return l;
  }

  // REGLA: <primario> → elemento más básico: número, texto, booleano, identificador
  function primario() {
    const t = cur(); if (!t) return null;
    if (t.tipo === 'NUMERO')      { pos++; return { tipo: 'num',  label: t.valor, hijos: [] }; }
    if (t.tipo === 'TEXTO')       { pos++; return { tipo: 'txt',  label: t.valor, hijos: [] }; }
    if (t.tipo === 'BOOLEANO')    { pos++; return { tipo: 'bool', label: t.valor, hijos: [] }; }
    if (t.tipo === 'IDENTIFICADOR') { pos++; return { tipo: 'id', label: t.valor, hijos: [] }; }
    if (t.tipo === 'DELIMITADOR' && t.valor === '(') {
      eat('DELIMITADOR', '('); const ex = expresion(); eat('DELIMITADOR', ')'); return ex;
    }
    return null;
  }

  return { arbol: programa(), errors, syms };
}


// ============================================================
//  SECCIÓN 4: RENDERIZADOR DEL ÁRBOL DE DERIVACIÓN
//
//  Dibuja el árbol sintáctico visualmente en un <canvas>.
//  Pasos:
//    1. measureTree()  → calcula el ancho de cada nodo
//    2. positionTree() → asigna coordenadas X,Y a cada nodo
//    3. drawTree()     → dibuja líneas bezier y cajas de colores
// ============================================================

const NODE_COLORS = {
  Programa:'#c9a84c', Declaracion:'#b87fd4', Asignacion:'#6aabdc',
  lumos:'#50c878',    conjuro:'#50c8b4',      aguarda:'#e8924a',
  alohomora:'#e8924a',hechizo:'#e05060',      reparo:'#c9a84c',
  then:'#50c8b4',     sinon:'#e05060',        bloque:'#7a7080',
  condicion:'#50c8b4',op:'#c9a84c',           num:'#50c878',
  txt:'#e8924a',      id:'#6aabdc',           bool:'#70d890',
  param:'#b87fd4',    expulso:'#e05060',      default:'#7a7080'
};
const PAD_X = 18, PAD_Y = 60, NODE_H = 28, FONT = '13px JetBrains Mono';

// PASO 1: Calcula el ancho que necesita cada nodo y sus hijos
function measureTree(node, ctx2) {
  ctx2.font = FONT;
  const label = node.label || node.tipo || '?';
  const tw = ctx2.measureText(label).width;
  node._w = tw + PAD_X * 2; node._h = NODE_H;
  if (!node.hijos || !node.hijos.length) { node._tw = node._w; return; }
  let childW = 0;
  node.hijos.forEach(c => { measureTree(c, ctx2); childW += c._tw; });
  childW += Math.max(0, (node.hijos.length - 1) * 12);
  node._tw = Math.max(node._w, childW);
}

// PASO 2: Asigna coordenadas X,Y a cada nodo
function positionTree(node, x, y) {
  node._x = x + node._tw / 2; node._y = y;
  if (!node.hijos || !node.hijos.length) return;
  let cx = x;
  node.hijos.forEach(c => { positionTree(c, cx, y + NODE_H + PAD_Y); cx += c._tw + 12; });
}

// PASO 3: Dibuja el árbol con líneas bezier y nodos de colores
function drawTree(node, ctx2, px, py) {
  const x = node._x, y = node._y;
  const label = node.label || node.tipo || '?';
  const color = NODE_COLORS[node.tipo] || NODE_COLORS.default;

  // Línea curva bezier desde el padre hasta este nodo
  if (px !== null) {
    ctx2.beginPath(); ctx2.moveTo(px, py + NODE_H / 2);
    const my = (py + NODE_H / 2 + y - NODE_H / 2) / 2;
    ctx2.bezierCurveTo(px, my, x, my, x, y - NODE_H / 2);
    ctx2.strokeStyle = 'rgba(201,168,76,0.35)'; ctx2.lineWidth = 1.5; ctx2.stroke();
  }

  // Caja del nodo con sombra y relleno
  ctx2.font = FONT;
  const tw = ctx2.measureText(label).width;
  const bx = x - tw/2 - PAD_X, by = y - NODE_H/2, bw = tw + PAD_X*2, bh = NODE_H;
  ctx2.shadowColor = color; ctx2.shadowBlur = 8;
  ctx2.fillStyle = color + '22'; ctx2.beginPath(); roundRect(ctx2, bx, by, bw, bh, 6); ctx2.fill();
  ctx2.shadowBlur = 0;
  ctx2.strokeStyle = color + '88'; ctx2.lineWidth = 1.5; ctx2.beginPath(); roundRect(ctx2, bx, by, bw, bh, 6); ctx2.stroke();

  // Texto del nodo
  ctx2.fillStyle = color; ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle';
  ctx2.fillText(label, x, y);

  // Dibuja recursivamente los hijos
  if (node.hijos) node.hijos.forEach(c => drawTree(c, ctx2, x, y));
}

// Dibuja rectángulo con esquinas redondeadas
function roundRect(ctx2, x, y, w, h, r) {
  ctx2.moveTo(x+r, y); ctx2.lineTo(x+w-r, y); ctx2.quadraticCurveTo(x+w, y, x+w, y+r);
  ctx2.lineTo(x+w, y+h-r); ctx2.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
  ctx2.lineTo(x+r, y+h); ctx2.quadraticCurveTo(x, y+h, x, y+h-r);
  ctx2.lineTo(x, y+r); ctx2.quadraticCurveTo(x, y, x+r, y); ctx2.closePath();
}

// Calcula el tamaño total del árbol para dimensionar el canvas
function getTreeSize(node) {
  let maxX = 0, maxY = 0;
  function walk(n) { if (!n) return; maxX = Math.max(maxX, n._x+n._w/2+20); maxY = Math.max(maxY, n._y+NODE_H/2+20); if (n.hijos) n.hijos.forEach(walk); }
  walk(node); return { w: maxX, h: maxY };
}

// Inicializa y dibuja el árbol completo en el canvas
function renderCanvasTree(arbol) {
  const wrap = document.getElementById('tree-wrap');
  const ph = document.getElementById('tree-placeholder');
  const canvas2 = document.getElementById('tree-canvas');
  if (!arbol) { ph.style.display = 'block'; canvas2.style.display = 'none'; return; }
  ph.style.display = 'none'; canvas2.style.display = 'block';
  const ctx2 = canvas2.getContext('2d');
  measureTree(arbol, ctx2);       // Paso 1
  positionTree(arbol, 20, 40);    // Paso 2
  const { w, h } = getTreeSize(arbol);
  canvas2.width = Math.max(w, wrap.clientWidth);
  canvas2.height = Math.max(h, 200);
  ctx2.clearRect(0, 0, canvas2.width, canvas2.height);
  ctx2.fillStyle = '#06040e'; ctx2.fillRect(0, 0, canvas2.width, canvas2.height);
  // Puntos de cuadrícula decorativos
  ctx2.fillStyle = 'rgba(42,34,80,0.5)';
  for (let gx = 0; gx < canvas2.width; gx += 30)
    for (let gy = 0; gy < canvas2.height; gy += 30) {
      ctx2.beginPath(); ctx2.arc(gx, gy, 1, 0, Math.PI*2); ctx2.fill();
    }
  drawTree(arbol, ctx2, null, null); // Paso 3
  // Permite arrastrar el árbol para explorar árboles grandes
  let drag = false, sx = 0, sy = 0, sl = 0, st = 0;
  canvas2.onmousedown = e => { drag=true; sx=e.clientX; sy=e.clientY; sl=wrap.scrollLeft; st=wrap.scrollTop; };
  window.onmouseup = () => drag = false;
  window.onmousemove = e => { if (!drag) return; wrap.scrollLeft=sl-(e.clientX-sx); wrap.scrollTop=st-(e.clientY-sy); };
}


// ============================================================
//  SECCIÓN 5: FUNCIONES DE RENDER DE LA INTERFAZ
//  Toman los resultados del léxico y parser y los muestran
//  en los paneles visuales de la interfaz.
// ============================================================

// Escapa caracteres especiales HTML
function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

// Renderiza la tabla de tokens en el panel izquierdo
function renderTokens(tokens) {
  const out = document.getElementById('tokens-output');
  const cnt = document.getElementById('token-count');
  if (!tokens.length) { out.innerHTML='<div class="placeholder">No se encontraron tokens</div>'; cnt.textContent='0'; return; }
  cnt.textContent = tokens.length + ' tokens'; out.innerHTML = '';
  tokens.forEach((t, i) => {
    const d = document.createElement('div');
    d.className = 'token-card'; d.style.animationDelay = (i*16)+'ms';
    d.innerHTML = `<span class="token-icon">${TICONS[t.tipo]||'•'}</span><span class="token-badge t-${t.tipo}">${t.tipo}</span><span class="token-val">${esc(t.valor)}</span><span class="token-pos">L${t.line}:C${t.col}</span>`;
    out.appendChild(d);
  });
}

// Renderiza la tabla de errores (léxicos en rojo, sintácticos en amarillo)
function renderErrors(le, se) {
  const out = document.getElementById('errors-output');
  const cnt = document.getElementById('error-count');
  const all = [...le, ...se]; // Combina ambos tipos de error
  if (!all.length) { out.innerHTML='<div class="placeholder" style="color:var(--green)">✨ Sin errores — ¡Hechizo perfecto!</div>'; cnt.textContent='0'; return; }
  cnt.textContent = all.length + ' error(es)'; out.innerHTML = '';
  all.forEach((e, i) => {
    const d = document.createElement('div');
    const cls = e.tipo === 'Léxico' ? 'lexico' : 'sintactico';
    d.className = 'error-card error-'+cls; d.style.animationDelay = (i*28)+'ms';
    d.innerHTML = `<span class="error-icon">${e.tipo==='Léxico'?'🔴':'🟡'}</span><div class="error-body"><div class="error-title">${e.tipo.toUpperCase()}</div><div class="error-desc">${esc(e.desc||'')}</div></div><div class="error-pos">L${e.line}:C${e.col}</div>`;
    out.appendChild(d);
  });
}

// Renderiza la tabla de símbolos (variables declaradas)
function renderSyms(syms) {
  const out = document.getElementById('symtable-output');
  if (!syms.length) { out.innerHTML='<div class="placeholder">Sin variables declaradas</div>'; return; }
  out.innerHTML = `<table class="sym-table"><thead><tr><th>#</th><th>IDENTIFICADOR</th><th>TIPO</th><th>LÍNEA</th></tr></thead><tbody>${syms.map((s,i)=>`<tr><td>${i+1}</td><td>${esc(s.nombre)}</td><td class="sym-tipo">${esc(s.tipo)}</td><td>${s.line}</td></tr>`).join('')}</tbody></table>`;
}

// Actualiza los indicadores de estado del análisis
function setStatus(lok, sok) {
  document.getElementById('lex-dot').className = 'status-dot '+(lok?'s-ok':'s-err');
  document.getElementById('lex-status').textContent = lok ? '✓ Análisis léxico exitoso' : '✗ Errores léxicos encontrados';
  document.getElementById('syn-dot').className = 'status-dot '+(sok?'s-ok':'s-err');
  document.getElementById('syn-status').textContent = sok ? '✓ Análisis sintáctico exitoso' : '✗ Errores sintácticos encontrados';
}


// ============================================================
//  SECCIÓN 6: CHISPAS MÁGICAS
//  Efecto visual de emojis animados al presionar "Lanzar Hechizo"
// ============================================================

const SPARKLE_EMOJIS = ['✨','⭐','🌟','💫','🔮','⚡','🌙','🪄','💛','🌠'];

function launchSparkles(originX, originY) {
  // Destello de luz desde el botón
  const beam = document.createElement('div');
  beam.className = 'wand-beam';
  beam.style.setProperty('--bx', originX+'px');
  beam.style.setProperty('--by', originY+'px');
  document.body.appendChild(beam);
  setTimeout(() => beam.remove(), 900);

  // Lanza 38 chispas en direcciones y velocidades aleatorias
  for (let i = 0; i < 38; i++) {
    setTimeout(() => {
      const sp = document.createElement('div');
      sp.className = 'sparkle';
      sp.textContent = SPARKLE_EMOJIS[Math.floor(Math.random() * SPARKLE_EMOJIS.length)];
      const angle = Math.random() * Math.PI * 2;
      const dist = 120 + Math.random() * 320;
      sp.style.left = originX+'px'; sp.style.top = originY+'px';
      sp.style.setProperty('--dx', Math.cos(angle)*dist+'px');
      sp.style.setProperty('--dy', Math.sin(angle)*dist - Math.random()*200+'px');
      sp.style.setProperty('--rot', (Math.random()-0.5)*720+'deg');
      sp.style.animationDuration = (0.8+Math.random()*0.8)+'s';
      sp.style.fontSize = (0.8+Math.random()*1.4)+'rem';
      document.body.appendChild(sp);
      setTimeout(() => sp.remove(), 1700);
    }, i * 28);
  }
}


// ============================================================
//  SECCIÓN 7: CARTA DE HOGWARTS
//  Muestra carta de aceptación (sin errores) o rechazo (con errores)
// ============================================================

let lastLexErrors = 1; // Último conteo de errores léxicos
let lastSynErrors = 1; // Último conteo de errores sintácticos

function abrirCarta() {
  const title=document.getElementById('hw-carta-title');
  const body=document.getElementById('hw-carta-body');
  const firma=document.getElementById('hw-carta-firma');
  const carta=document.getElementById('hw-carta');
  const overlay=document.getElementById('hw-overlay');
  const allOk = lastLexErrors===0 && lastSynErrors===0;
  carta.classList.remove('hw-accepted','hw-rejected');
  if (allOk) {
    // Carta de ACEPTACIÓN → código sin errores
    carta.classList.add('hw-accepted'); title.textContent='';
    body.innerHTML=`Estimado/a mago/a,<br><br>Nos complace informarle que su hechizo ha sido ejecutado con <strong>perfecta precisión mágica</strong>.<br><br>Su código no contiene errores léxicos ni sintácticos. El Árbol de Derivación ha sido aprobado por el Ministerio de Magia.<br><br><strong style="font-family:'IM Fell English',serif;font-size:1rem;color:#2a1a05;letter-spacing:0.02em;display:block;text-align:center;">¡Felicidades! Ha sido aceptado/a en el<br>Colegio de Magia y Hechicería de Hogwarts</strong><br><br>El semestre comienza el 1 de septiembre. Por favor traiga su varita y su grimorio.`;
    firma.innerHTML=`Atentamente,<br><em>Albus Dumbledore</em><br>Director de Hogwarts`;
  } else {
    // Carta de RECHAZO → código con errores
    carta.classList.add('hw-rejected'); title.textContent='';
    const lexMsg=lastLexErrors>0?`<br>• <strong>${lastLexErrors}</strong> error(es) léxico(s) detectado(s).`:'';
    const synMsg=lastSynErrors>0?`<br>• <strong>${lastSynErrors}</strong> error(es) sintáctico(s) detectado(s).`:'';
    body.innerHTML=`Estimado/a aprendiz,<br><br>Lamentamos informarle que su solicitud de ingreso a Hogwarts ha sido <strong>rechazada</strong>.<br><br>Su hechizo contiene los siguientes errores mágicos:${lexMsg}${synMsg}<br><br>Le recomendamos revisar su grimorio, corregir los errores y volver a intentarlo.<br><br><em>"El fracaso es solo el comienzo del aprendizaje."</em>`;
    firma.innerHTML=`Atentamente,<br><em>Minerva McGonagall</em><br>Subdirectora de Hogwarts`;
  }
  overlay.classList.add('active');
}

// Cierra la carta si se hace clic fuera del modal
function cerrarCarta(e) {
  if (!e || e.target===document.getElementById('hw-overlay'))
    document.getElementById('hw-overlay').classList.remove('active');
}


// ============================================================
//  SECCIÓN 8: FUNCIÓN PRINCIPAL compilar()
//
//  Se ejecuta al presionar "🔮 Lanzar Hechizo". Coordina:
//    1. Efectos visuales
//    2. Análisis léxico → lex()
//    3. Análisis sintáctico → parse()
//    4. Renderizado de resultados
// ============================================================

function compilar() {
  // Efecto de destello en la pantalla
  const fl=document.getElementById('cast-flash');
  fl.classList.add('active');
  setTimeout(()=>{fl.style.opacity='0';fl.style.transition='opacity .6s';},50);
  setTimeout(()=>{fl.classList.remove('active');fl.style.opacity='';fl.style.transition='';},700);

  // Explosión de partículas y chispas desde el botón
  burst(innerWidth/2, 110, 40);
  const btn=document.querySelector('.btn-primary');
  const rect=btn?btn.getBoundingClientRect():{left:innerWidth/2,top:innerHeight/2,width:0,height:0};
  launchSparkles(rect.left+rect.width/2, rect.top+rect.height/2);

  // Obtiene el código escrito en el editor
  const code=document.getElementById('code-editor').value;

  // PASO 1: Análisis Léxico → genera tokens y errores léxicos
  const{tokens,errors:le}=lex(code);

  // PASO 2: Análisis Sintáctico → genera árbol, errores sintácticos y tabla de símbolos
  const{arbol,errors:se,syms}=parse(tokens);

  // PASO 3: Renderiza todos los resultados en pantalla
  renderTokens(tokens);
  renderErrors(le,se);
  renderSyms(syms);
  renderCanvasTree(arbol);

  // Guarda conteo de errores para la carta de Hogwarts
  lastLexErrors=le.length; lastSynErrors=se.length;
  setStatus(le.length===0, se.length===0);
}


// ============================================================
//  SECCIÓN 9: FUNCIÓN limpiar()
//  Resetea todos los paneles al estado inicial
// ============================================================

function limpiar() {
  document.getElementById('code-editor').value='';
  document.getElementById('tokens-output').innerHTML='<div class="placeholder">✨ Los tokens aparecerán aquí...</div>';
  document.getElementById('errors-output').innerHTML='<div class="placeholder">Sin errores detectados</div>';
  document.getElementById('symtable-output').innerHTML='<div class="placeholder">Las variables declaradas aparecerán aquí...</div>';
  const canvas2=document.getElementById('tree-canvas');
  canvas2.style.display='none';
  document.getElementById('tree-placeholder').style.display='block';
  ['lex-dot','syn-dot'].forEach(id=>document.getElementById(id).className='status-dot s-idle');
  document.getElementById('lex-status').textContent='Esperando análisis léxico...';
  document.getElementById('syn-status').textContent='Esperando análisis sintáctico...';
  document.getElementById('token-count').textContent='—';
  document.getElementById('error-count').textContent='—';
  document.querySelector('.example-select').value='';
}


// ============================================================
//  SECCIÓN 10: EJEMPLOS DE CÓDIGO
//  Programas precargados en el menú desplegable "Ejemplos"
// ============================================================

const EJEMPLOS = {
  // Programas VÁLIDOS
  v1:`grimorio HolaMago\n\n  caldero x := 10\n  caldero y := 5\n  caldero z := x + y\n  lumos(z)\n\nfinis`,
  v2:`grimorio NivelMago\n\n  caldero nivel := 8\n  conjuro (nivel > 5) {\n    lumos("Mago avanzado")\n  } salvo {\n    lumos("Aprendiz")\n  }\n\nfinis`,
  v3:`grimorio ContadorMagico\n\n  caldero i := 0\n  aguarda (i < 5) {\n    lumos(i)\n    i := i + 1\n  }\n\nfinis`,
  v4:`grimorio TablaDeHechizos\n\n  alohomora (caldero i := 1 ; i < 6 ; i := i + 1) {\n    lumos(i)\n  }\n\nfinis`,
  v5:`grimorio HechizosAvanzados\n\n  hechizo sumar (caldero a , caldero b) {\n    reparo a + b\n  }\n\n  caldero resultado := 4 + 6\n  lumos(resultado)\n\nfinis`,
  // Programas con ERRORES
  e1:`grimorio ErrorUno\n\n  caldero x@ := 10\n  lumos(x)\n\nfinis`,
  e2:`grimorio ErrorDos\n\n  pergamino nombre := "Harry Potter\n  lumos(nombre)\n\nfinis`,
  e3:`grimorio ErrorTres\n\n  Caldero x := 10\n  Lumos(x)\n\nfinis`,
  e4:`grimorio ErrorCuatro\n\n  caldero x := 3\n  conjuro (x > 1) {\n    lumos("mayor")\n\nfinis`,
  e5:`grimorio ErrorCinco\n\n  caldero x := 7\n  lumos(x)`,
};

// Carga el ejemplo seleccionado en el editor y lo compila automáticamente
function cargarEjemplo(k) {
  if (!k) return;
  document.getElementById('code-editor').value = EJEMPLOS[k] || '';
  compilar();
}
